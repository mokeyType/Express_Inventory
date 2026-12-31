package com.example.practice.service;

import com.example.practice.Entity.Payment;
import com.example.practice.Entity.PaymentMethod;
import com.example.practice.Entity.PaymentSettings;
import com.example.practice.Entity.Product;
import com.example.practice.Entity.Sale;
import com.example.practice.Entity.SaleStatus;
import com.example.practice.Entity.SalesItem;
import com.example.practice.Entity.User;
import com.example.practice.Repo.PaymentRepo;
import com.example.practice.Repo.ProductRepo;
import com.example.practice.Repo.SaleItemRepo;
import com.example.practice.Repo.SaleRepo;
import com.example.practice.dto.ConfirmSaleRequest;
import com.example.practice.dto.InitiateSaleRequest;
import com.example.practice.dto.PendingSaleSummaryResponse;
import com.example.practice.dto.SaleItemRequest;
import com.example.practice.dto.SaleItemResponse;
import com.example.practice.dto.SaleResponse;
import com.example.practice.dto.StockConflictDetail;
import com.example.practice.dto.SwitchPaymentMethodRequest;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.InsufficientStockException;
import com.example.practice.exception.ResourceNotFoundException;
import com.example.practice.security.AuthUtil;
import com.example.practice.util.RequestHashUtil;
import com.example.practice.util.UpiUriBuilder;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.OptimisticLockException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
public class SalesService {

    private static final Logger log = LoggerFactory.getLogger(SalesService.class);
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("saleId", "saleDate", "createdAt", "completedAt");
    private static final int MAX_TX_ATTEMPTS = 3;
    private static final int MAX_IDEMPOTENCY_KEY_LENGTH = 100;
    private static final int OVERDUE_HOURS = 24;
    private static final Set<Integer> RETRYABLE_SQL_ERROR_CODES = Set.of(
            1205, // MySQL/TiDB lock wait timeout
            1213, // Deadlock
            9007, // TiDB write conflict
            8028  // TiDB schema changed during transaction
    );

    @Autowired
    private SaleRepo saleRepository;

    @Autowired
    private ProductRepo productRepository;

    @Autowired
    private SaleItemRepo itemRepo;

    @Autowired
    private PaymentRepo paymentRepo;

    @Autowired
    private PaymentSettingsService paymentSettingsService;

    @Autowired
    private AuthUtil authUtil;

    @Autowired
    private PlatformTransactionManager transactionManager;

    public SaleResponse initiateSale(InitiateSaleRequest request, String idempotencyKey) {
        String normalizedKey = requireIdempotencyKey(idempotencyKey);
        User user = authUtil.getCurrentUser();
        Map<Integer, Long> aggregatedQuantities = aggregateQuantities(request.getItems());
        String requestHash = RequestHashUtil.hashInitiateRequest(
                request.getPaymentMethod(), aggregatedQuantities);

        return executeWithRetry(() -> {
            try {
                return runInNewWriteTx(() ->
                        initiateInTransaction(user, request, normalizedKey, aggregatedQuantities, requestHash));
            } catch (DataIntegrityViolationException ex) {
                Optional<SaleResponse> existing = findExistingSaleByKey(user, normalizedKey, requestHash);
                if (existing.isPresent()) {
                    return existing.get();
                }
                throw ex;
            }
        });
    }

    private SaleResponse initiateInTransaction(
            User user,
            InitiateSaleRequest request,
            String normalizedKey,
            Map<Integer, Long> aggregatedQuantities,
            String requestHash
    ) {
        Optional<Sale> existingOpt = saleRepository.findByOwnerAndIdempotencyKey(user, normalizedKey);
        if (existingOpt.isPresent()) {
            Sale existing = existingOpt.get();
            verifyRequestHashMatches(existing, requestHash);
            log.info("Idempotent replay returned sale {} (status={}) for user {}",
                    existing.getSaleId(), existing.getStatus(), user.getId());
            return toDetailResponse(existing);
        }

        String payeeUpiId = null;
        String payeeName = null;
        if (request.getPaymentMethod() == PaymentMethod.UPI) {
            PaymentSettings settings = paymentSettingsService.requireEnabledUpiSettings(user);
            payeeUpiId = settings.getUpiId();
            payeeName = settings.getPayeeName();
        }

        // Lock all required products in ascending productId order to prevent deadlocks.
        Map<Product, Integer> lockedProducts = new LinkedHashMap<>();
        List<StockConflictDetail> conflicts = new ArrayList<>();

        for (Map.Entry<Integer, Long> entry : aggregatedQuantities.entrySet()) {
            int productId = entry.getKey();
            long requestedLong = entry.getValue();
            if (requestedLong <= 0 || requestedLong > Integer.MAX_VALUE) {
                throw new BadRequestException("Invalid total quantity for product id " + productId);
            }
            int requestedQty = (int) requestedLong;

            Product product = productRepository
                    .findWithLockByProductIdAndOwnerAndIsDeleteTrue(productId, user)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Product with id " + productId + " not found"));

            int available = product.getAvailableStock() == null ? 0 : product.getAvailableStock();
            if (available < requestedQty) {
                conflicts.add(new StockConflictDetail(
                        product.getProductId(),
                        product.getName(),
                        requestedQty,
                        available
                ));
            } else {
                lockedProducts.put(product, requestedQty);
            }
        }

        if (!conflicts.isEmpty()) {
            String summary = conflicts.stream()
                    .map(c -> c.getProductName() + " (available: " + c.getAvailableQuantity()
                            + ", requested: " + c.getRequestedQuantity() + ")")
                    .collect(Collectors.joining(", "));
            throw new InsufficientStockException(
                    "Insufficient available stock for: " + summary,
                    conflicts
            );
        }

        LocalDateTime now = LocalDateTime.now();
        Sale sale = new Sale();
        sale.setOwner(user);
        sale.setStatus(SaleStatus.PENDING);
        sale.setPaymentMethod(request.getPaymentMethod());
        sale.setPayeeUpiId(payeeUpiId);
        sale.setPayeeName(payeeName);
        sale.setIdempotencyKey(normalizedKey);
        sale.setRequestHash(requestHash);
        sale.setCreatedAt(now);
        sale.setSaleDate(now.toLocalDate());
        sale.setSaleTime(now.toLocalTime());

        List<SalesItem> itemEntities = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Map.Entry<Product, Integer> entry : lockedProducts.entrySet()) {
            Product product = entry.getKey();
            int qty = entry.getValue();

            int available = product.getAvailableStock() == null ? 0 : product.getAvailableStock();
            int reserved = product.getReservedStock() == null ? 0 : product.getReservedStock();
            product.setAvailableStock(available - qty);
            product.setReservedStock(reserved + qty);

            BigDecimal unitPrice = product.getPrice();
            BigDecimal amount = calculateAmount(unitPrice, qty);
            total = total.add(amount);

            SalesItem item = new SalesItem();
            item.setSale(sale);
            item.setProduct(product);
            item.setQuantity(qty);
            item.setUnitPrice(unitPrice);
            item.setAmount(amount);
            itemEntities.add(item);
        }

        sale.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP));
        sale.setItems(itemEntities);

        Sale saved = saleRepository.saveAndFlush(sale);
        log.info("Initiated PENDING sale {} ({}) for user {}, total={}",
                saved.getSaleId(), saved.getPaymentMethod(), user.getId(), saved.getTotalAmount());

        return toDetailResponse(saved);
    }

    public SaleResponse confirmSale(int saleId, ConfirmSaleRequest request) {
        if (!Boolean.TRUE.equals(request.getPaymentReceived())) {
            throw new BadRequestException("You must confirm that the full payment has been received.");
        }
        User user = authUtil.getCurrentUser();
        return executeWithRetry(() ->
                runInNewWriteTx(() -> confirmInTransaction(user, saleId, request)));
    }

    private SaleResponse confirmInTransaction(User user, int saleId, ConfirmSaleRequest request) {
        Sale sale = saleRepository.findWithLockBySaleIdAndOwner(saleId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Sale with id " + saleId + " not found"));

        if (sale.getStatus() == SaleStatus.COMPLETED) {
            log.info("Idempotent confirm returned already COMPLETED sale {}", saleId);
            return toDetailResponse(sale);
        }
        if (sale.getStatus() == SaleStatus.CANCELLED) {
            throw new ConflictException(
                    "Sale #" + saleId + " has already been cancelled and cannot be confirmed. "
                            + "If payment was received externally, reconcile it manually.");
        }

        String normalizedRef = normalizeTransactionReference(sale.getPaymentMethod(), request.getTransactionReference());
        if (normalizedRef != null) {
            Optional<Payment> duplicateRef = paymentRepo.findByOwnerAndTransactionReference(user, normalizedRef);
            if (duplicateRef.isPresent()) {
                throw new ConflictException(
                        "Transaction reference '" + normalizedRef
                                + "' has already been used for sale #" + duplicateRef.get().getSale().getSaleId() + ".");
            }
        }

        // Lock products in ascending productId order after Sale lock.
        Map<Integer, Integer> quantitiesByProduct = aggregatePersistedItems(sale.getItems());
        for (Map.Entry<Integer, Integer> entry : quantitiesByProduct.entrySet()) {
            int productId = entry.getKey();
            int qty = entry.getValue();

            Product product = productRepository
                    .findWithLockByProductIdAndOwnerAndIsDeleteTrue(productId, user)
                    .orElseThrow(() -> new ConflictException(
                            "Product #" + productId + " associated with this reservation is unavailable."));

            int reserved = product.getReservedStock() == null ? 0 : product.getReservedStock();
            if (reserved < qty) {
                throw new ConflictException(
                        "Reserved stock inconsistency detected for '" + product.getName()
                                + "'. Reserved: " + reserved + ", Required: " + qty);
            }

            // Consume reserved stock ONLY; availableStock was already deducted during initiation.
            product.setReservedStock(reserved - qty);
        }

        LocalDateTime now = LocalDateTime.now();
        sale.setStatus(SaleStatus.COMPLETED);
        sale.setCompletedAt(now);
        sale.setSaleDate(now.toLocalDate());
        sale.setSaleTime(now.toLocalTime());

        Payment payment = new Payment();
        payment.setSale(sale);
        payment.setOwner(user);
        payment.setAmount(sale.getTotalAmount().setScale(2, RoundingMode.HALF_UP));
        payment.setPaymentMethod(sale.getPaymentMethod());
        payment.setTransactionReference(normalizedRef);
        payment.setPayeeUpiId(sale.getPaymentMethod() == PaymentMethod.UPI ? sale.getPayeeUpiId() : null);
        payment.setConfirmedBy(user);
        payment.setConfirmedAt(now);

        try {
            paymentRepo.saveAndFlush(payment);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "Unable to record payment: this sale may already have a payment or the transaction reference is already in use.");
        }

        sale.setPayment(payment);
        Sale saved = saleRepository.saveAndFlush(sale);
        log.info("Confirmed COMPLETED sale {} ({}) for user {}, paymentId={}",
                saved.getSaleId(), saved.getPaymentMethod(), user.getId(), payment.getPaymentId());

        return toDetailResponse(saved);
    }

    public SaleResponse cancelSale(int saleId) {
        User user = authUtil.getCurrentUser();
        return executeWithRetry(() ->
                runInNewWriteTx(() -> cancelInTransaction(user, saleId)));
    }

    private SaleResponse cancelInTransaction(User user, int saleId) {
        Sale sale = saleRepository.findWithLockBySaleIdAndOwner(saleId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Sale with id " + saleId + " not found"));

        if (sale.getStatus() == SaleStatus.CANCELLED) {
            log.info("Idempotent cancel returned already CANCELLED sale {}", saleId);
            return toDetailResponse(sale);
        }
        if (sale.getStatus() == SaleStatus.COMPLETED) {
            throw new ConflictException(
                    "Sale #" + saleId + " is already completed and cannot be cancelled.");
        }

        // Lock products in ascending productId order after Sale lock.
        Map<Integer, Integer> quantitiesByProduct = aggregatePersistedItems(sale.getItems());
        for (Map.Entry<Integer, Integer> entry : quantitiesByProduct.entrySet()) {
            int productId = entry.getKey();
            int qty = entry.getValue();

            Product product = productRepository
                    .findWithLockByProductIdAndOwnerAndIsDeleteTrue(productId, user)
                    .orElseThrow(() -> new ConflictException(
                            "Product #" + productId + " associated with this reservation is unavailable."));

            int reserved = product.getReservedStock() == null ? 0 : product.getReservedStock();
            if (reserved < qty) {
                throw new ConflictException(
                        "Reserved stock inconsistency detected for '" + product.getName()
                                + "'. Reserved: " + reserved + ", Required: " + qty);
            }

            int available = product.getAvailableStock() == null ? 0 : product.getAvailableStock();
            product.setReservedStock(reserved - qty);
            product.setAvailableStock(available + qty);
        }

        sale.setStatus(SaleStatus.CANCELLED);
        sale.setCancelledAt(LocalDateTime.now());
        Sale saved = saleRepository.saveAndFlush(sale);
        log.info("Cancelled sale {} for user {} and released reserved stock", saved.getSaleId(), user.getId());

        return toDetailResponse(saved);
    }

    public SaleResponse switchPaymentMethod(int saleId, SwitchPaymentMethodRequest request) {
        User user = authUtil.getCurrentUser();
        return executeWithRetry(() ->
                runInNewWriteTx(() -> switchPaymentMethodInTransaction(user, saleId, request)));
    }

    private SaleResponse switchPaymentMethodInTransaction(
            User user, int saleId, SwitchPaymentMethodRequest request) {
        Sale sale = saleRepository.findWithLockBySaleIdAndOwner(saleId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Sale with id " + saleId + " not found"));

        if (sale.getStatus() != SaleStatus.PENDING) {
            throw new ConflictException(
                    "Payment method can only be changed while a sale is pending.");
        }

        PaymentMethod current = sale.getPaymentMethod();
        PaymentMethod target = request.getPaymentMethod();
        if (current == target) {
            return toDetailResponse(sale);
        }

        if (current == PaymentMethod.UPI && target == PaymentMethod.CASH) {
            if (!Boolean.TRUE.equals(request.getConfirmNoPaymentReceived())) {
                throw new BadRequestException(
                        "Please confirm that no UPI payment has been received before switching to Cash.");
            }
            // Preserve original payeeUpiId / payeeName snapshot for historical traceability.
            sale.setPaymentMethod(PaymentMethod.CASH);
        } else if (target == PaymentMethod.UPI) {
            // Preserve previously issued UPI snapshot if one already exists on this sale.
            if (sale.getPayeeUpiId() == null || sale.getPayeeUpiId().isBlank()) {
                PaymentSettings settings = paymentSettingsService.requireEnabledUpiSettings(user);
                sale.setPayeeUpiId(settings.getUpiId());
                sale.setPayeeName(settings.getPayeeName());
            }
            sale.setPaymentMethod(PaymentMethod.UPI);
        }

        Sale saved = saleRepository.saveAndFlush(sale);
        log.info("Switched sale {} payment method from {} to {} for user {}",
                saved.getSaleId(), current, target, user.getId());
        return toDetailResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> getSalesByStatus(SaleStatus status, int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        SaleStatus effectiveStatus = status == null ? SaleStatus.COMPLETED : status;
        Pageable pageable = buildPageable(page, size, sortBy);
        return saleRepository.findByOwnerAndStatus(user, effectiveStatus, pageable)
                .map(this::toSummaryResponse);
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> getPendingSales(int page, int size) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").ascending());
        return saleRepository.findByOwnerAndStatus(user, SaleStatus.PENDING, pageable)
                .map(this::toDetailResponse);
    }

    @Transactional(readOnly = true)
    public PendingSaleSummaryResponse getPendingSummary() {
        User user = authUtil.getCurrentUser();
        List<Object[]> rows = saleRepository.summarizeByOwnerAndStatus(user, SaleStatus.PENDING);
        long pendingCount = 0L;
        BigDecimal pendingAmount = BigDecimal.ZERO;
        LocalDateTime oldestCreatedAt = null;

        if (!rows.isEmpty()) {
            Object[] row = rows.get(0);
            pendingCount = row[0] instanceof Number n ? n.longValue() : 0L;
            pendingAmount = row[1] instanceof BigDecimal bd
                    ? bd.setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            oldestCreatedAt = row[2] instanceof LocalDateTime ldt ? ldt : null;
        }

        LocalDateTime overdueCutoff = LocalDateTime.now().minusHours(OVERDUE_HOURS);
        long overdueCount = pendingCount > 0
                ? saleRepository.countOlderThanByOwnerAndStatus(user, SaleStatus.PENDING, overdueCutoff)
                : 0L;

        return new PendingSaleSummaryResponse(pendingCount, pendingAmount, overdueCount, oldestCreatedAt);
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> fetchsales(int page, int size, String sortBy) {
        return getSalesByStatus(SaleStatus.COMPLETED, page, size, sortBy);
    }

    @Transactional(readOnly = true)
    public SaleResponse byId(int id) {
        User user = authUtil.getCurrentUser();
        Sale sale = saleRepository.findBySaleIdAndOwner(id, user)
                .orElseThrow(() -> new ResourceNotFoundException("Sale with id " + id + " not found"));
        return toDetailResponse(sale);
    }

    @Transactional(readOnly = true)
    public List<SaleResponse> salesOfParticularDate(LocalDate date) {
        User user = authUtil.getCurrentUser();
        return saleRepository.findBySaleDateAndOwnerAndStatus(date, user, SaleStatus.COMPLETED)
                .stream()
                .map(this::toSummaryResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> SalesBetweenDate(
            LocalDate d1, LocalDate d2, int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        if (d1.isAfter(d2)) {
            throw new BadRequestException("Start date cannot be after end date");
        }
        Pageable pageable = buildPageable(page, size, sortBy);
        return saleRepository
                .findBySaleDateBetweenAndOwnerAndStatus(d1, d2, user, SaleStatus.COMPLETED, pageable)
                .map(this::toSummaryResponse);
    }

    @Transactional(readOnly = true)
    public List<SaleItemResponse> salesOfParticularProduct(int productId) {
        User user = authUtil.getCurrentUser();
        Product product = productRepository.findByProductIdAndOwner(productId, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product with id " + productId + " not found"));

        return itemRepo.findByProduct_ProductIdAndSale_Status(product.getProductId(), SaleStatus.COMPLETED)
                .stream()
                .map(this::toSaleItemResponse)
                .collect(Collectors.toList());
    }

    private Optional<SaleResponse> findExistingSaleByKey(
            User user, String normalizedKey, String requestHash) {
        TransactionTemplate readTx = new TransactionTemplate(transactionManager);
        readTx.setReadOnly(true);
        readTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return readTx.execute(status ->
                saleRepository.findByOwnerAndIdempotencyKey(user, normalizedKey)
                        .map(existing -> {
                            verifyRequestHashMatches(existing, requestHash);
                            return toDetailResponse(existing);
                        }));
    }

    private void verifyRequestHashMatches(Sale existing, String requestHash) {
        if (existing.getRequestHash() != null
                && !Objects.equals(existing.getRequestHash(), requestHash)) {
            throw new ConflictException(
                    "Idempotency-Key was already used for a different checkout request. "
                            + "Generate a new key for the modified cart.");
        }
    }

    private String normalizeTransactionReference(PaymentMethod method, String rawRef) {
        String trimmed = rawRef == null ? "" : rawRef.trim();
        if (method == PaymentMethod.CASH) {
            if (!trimmed.isEmpty()) {
                throw new BadRequestException("Transaction reference must be omitted for cash payments.");
            }
            return null;
        }
        return trimmed.isEmpty() ? null : trimmed.toUpperCase();
    }

    private Map<Integer, Long> aggregateQuantities(List<SaleItemRequest> items) {
        Map<Integer, Long> sorted = new TreeMap<>();
        for (SaleItemRequest item : items) {
            int productId = item.getProductId();
            long qty = item.getQuantity();
            sorted.merge(productId, qty, (existing, added) -> {
                long sum;
                try {
                    sum = Math.addExact(existing, added);
                } catch (ArithmeticException ex) {
                    throw new BadRequestException(
                            "Total quantity for product id " + productId + " is too large");
                }
                if (sum > Integer.MAX_VALUE) {
                    throw new BadRequestException(
                            "Total quantity for product id " + productId + " is too large");
                }
                return sum;
            });
        }
        return sorted;
    }

    private Map<Integer, Integer> aggregatePersistedItems(List<SalesItem> items) {
        Map<Integer, Integer> sorted = new TreeMap<>();
        for (SalesItem item : items) {
            sorted.merge(item.getProduct().getProductId(), item.getQuantity(), Integer::sum);
        }
        return sorted;
    }

    private Pageable buildPageable(int page, int size, String sortBy) {
        String normalizedSort = sortBy == null ? "" : sortBy.trim();
        if (!ALLOWED_SORT_FIELDS.contains(normalizedSort)) {
            throw new BadRequestException(
                    "Invalid sortBy value. Allowed values: " + String.join(", ", ALLOWED_SORT_FIELDS));
        }
        return PageRequest.of(page, size, Sort.by(normalizedSort).descending());
    }

    private String requireIdempotencyKey(String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) {
            throw new BadRequestException("Idempotency-Key header is required.");
        }
        String trimmed = idempotencyKey.trim();
        if (trimmed.length() > MAX_IDEMPOTENCY_KEY_LENGTH) {
            throw new BadRequestException(
                    "Idempotency-Key must be at most " + MAX_IDEMPOTENCY_KEY_LENGTH + " characters.");
        }
        return trimmed;
    }

    private SaleResponse runInNewWriteTx(Supplier<SaleResponse> action) {
        TransactionTemplate writeTx = new TransactionTemplate(transactionManager);
        writeTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        writeTx.setTimeout(15);
        return writeTx.execute(status -> action.get());
    }

    private SaleResponse executeWithRetry(Supplier<SaleResponse> action) {
        for (int attempt = 1; attempt <= MAX_TX_ATTEMPTS; attempt++) {
            try {
                return action.get();
            } catch (RuntimeException ex) {
                if (attempt < MAX_TX_ATTEMPTS && isRetryableConcurrencyException(ex)) {
                    long backoffMs = (attempt * 60L) + ThreadLocalRandom.current().nextLong(20L, 60L);
                    log.warn("Transient DB concurrency conflict (attempt {}/{}), retrying in {}ms: {}",
                            attempt, MAX_TX_ATTEMPTS, backoffMs, ex.getMessage());
                    sleepBeforeRetry(backoffMs, ex);
                    continue;
                }
                throw ex;
            }
        }
        throw new IllegalStateException("Transaction exceeded maximum retry attempts");
    }

    private boolean isRetryableConcurrencyException(Throwable error) {
        Throwable current = error;
        int depth = 0;
        while (current != null && depth < 12) {
            if (current instanceof CannotAcquireLockException
                    || current instanceof PessimisticLockingFailureException
                    || current instanceof ObjectOptimisticLockingFailureException
                    || current instanceof OptimisticLockException
                    || current instanceof LockTimeoutException) {
                return true;
            }
            if (current instanceof SQLException sqlEx
                    && RETRYABLE_SQL_ERROR_CODES.contains(sqlEx.getErrorCode())) {
                return true;
            }
            current = current.getCause();
            depth++;
        }
        return false;
    }

    private void sleepBeforeRetry(long backoffMs, RuntimeException original) {
        try {
            Thread.sleep(backoffMs);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw original;
        }
    }

    private SaleResponse toDetailResponse(Sale sale) {
        SaleResponse response = new SaleResponse();
        response.setSaleId(sale.getSaleId());
        response.setStatus(sale.getStatus());
        response.setPaymentMethod(sale.getPaymentMethod());
        response.setSaleDate(sale.getSaleDate());
        response.setSaleTime(sale.getSaleTime());
        response.setCreatedAt(sale.getCreatedAt());
        response.setCompletedAt(sale.getCompletedAt());
        response.setCancelledAt(sale.getCancelledAt());
        response.setPayeeUpiId(sale.getPayeeUpiId());
        response.setPayeeName(sale.getPayeeName());
        response.setSaleReference(UpiUriBuilder.buildSaleReference(sale.getSaleId()));

        List<SaleItemResponse> itemResponses = new ArrayList<>();
        BigDecimal computedTotal = BigDecimal.ZERO;

        if (sale.getItems() != null) {
            for (SalesItem item : sale.getItems()) {
                SaleItemResponse itemResponse = new SaleItemResponse();
                itemResponse.setId(item.getId());
                itemResponse.setSaleId(sale.getSaleId());
                itemResponse.setSaleDate(sale.getSaleDate());
                itemResponse.setSaleTime(sale.getSaleTime());
                itemResponse.setProductId(item.getProduct().getProductId());
                itemResponse.setProductName(item.getProduct().getName());
                itemResponse.setCategory(item.getProduct().getCategory());
                itemResponse.setBrand(item.getProduct().getBrand());
                itemResponse.setPrice(resolveHistoricalUnitPrice(item));
                itemResponse.setQuantity(item.getQuantity());
                itemResponse.setAmount(item.getAmount());
                computedTotal = computedTotal.add(item.getAmount());
                itemResponses.add(itemResponse);
            }
        }

        BigDecimal totalAmount = sale.getTotalAmount() != null && sale.getTotalAmount().compareTo(BigDecimal.ZERO) > 0
                ? sale.getTotalAmount()
                : computedTotal;
        totalAmount = totalAmount.setScale(2, RoundingMode.HALF_UP);

        response.setItems(itemResponses);
        response.setItemCount(itemResponses.size());
        response.setTotalAmount(totalAmount);

        if (sale.getStatus() == SaleStatus.PENDING
                && sale.getPaymentMethod() == PaymentMethod.UPI
                && sale.getPayeeUpiId() != null
                && !sale.getPayeeUpiId().isBlank()
                && sale.getPayeeName() != null
                && !sale.getPayeeName().isBlank()
                && totalAmount.compareTo(BigDecimal.ZERO) > 0) {
            response.setUpiUri(UpiUriBuilder.buildUpiUri(
                    sale.getPayeeUpiId(),
                    sale.getPayeeName(),
                    totalAmount,
                    sale.getSaleId()
            ));
        }

        if (sale.getStatus() == SaleStatus.COMPLETED) {
            Payment payment = sale.getPayment() != null
                    ? sale.getPayment()
                    : paymentRepo.findBySale_SaleIdAndOwner(sale.getSaleId(), sale.getOwner()).orElse(null);
            response.setPayment(PaymentService.toResponse(payment));
        }

        return response;
    }

    private SaleResponse toSummaryResponse(Sale sale) {
        SaleResponse response = new SaleResponse();
        response.setSaleId(sale.getSaleId());
        response.setStatus(sale.getStatus());
        response.setPaymentMethod(sale.getPaymentMethod());
        response.setSaleDate(sale.getSaleDate());
        response.setSaleTime(sale.getSaleTime());
        response.setCreatedAt(sale.getCreatedAt());
        response.setCompletedAt(sale.getCompletedAt());
        response.setCancelledAt(sale.getCancelledAt());
        response.setSaleReference(UpiUriBuilder.buildSaleReference(sale.getSaleId()));
        response.setItems(List.of());
        response.setItemCount(itemRepo.countBySale_SaleId(sale.getSaleId()));
        BigDecimal total = sale.getTotalAmount() != null && sale.getTotalAmount().compareTo(BigDecimal.ZERO) > 0
                ? sale.getTotalAmount()
                : itemRepo.sumAmountBySaleId(sale.getSaleId());
        response.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP));
        return response;
    }

    private SaleItemResponse toSaleItemResponse(SalesItem salesItem) {
        SaleItemResponse response = new SaleItemResponse();
        response.setId(salesItem.getId());
        response.setSaleId(salesItem.getSale().getSaleId());
        response.setSaleDate(salesItem.getSale().getSaleDate());
        response.setSaleTime(salesItem.getSale().getSaleTime());
        response.setProductId(salesItem.getProduct().getProductId());
        response.setProductName(salesItem.getProduct().getName());
        response.setCategory(salesItem.getProduct().getCategory());
        response.setBrand(salesItem.getProduct().getBrand());
        response.setPrice(resolveHistoricalUnitPrice(salesItem));
        response.setAmount(salesItem.getAmount());
        response.setQuantity(salesItem.getQuantity());
        return response;
    }

    private BigDecimal resolveHistoricalUnitPrice(SalesItem item) {
        return item.getUnitPrice() != null
                ? item.getUnitPrice()
                : item.getProduct().getPrice();
    }

    private BigDecimal calculateAmount(BigDecimal price, int quantity) {
        return price.multiply(BigDecimal.valueOf(quantity))
                .setScale(2, RoundingMode.HALF_UP);
    }
}
