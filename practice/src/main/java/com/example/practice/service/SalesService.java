package com.example.practice.service;

import com.example.practice.Entity.Product;
import com.example.practice.Entity.Sale;
import com.example.practice.Entity.SalesItem;
import com.example.practice.Entity.User;
import com.example.practice.Repo.ProductRepo;
import com.example.practice.Repo.SaleItemRepo;
import com.example.practice.Repo.SaleRepo;
import com.example.practice.dto.SaleItemRequest;
import com.example.practice.dto.SaleItemResponse;
import com.example.practice.dto.SaleRequest;
import com.example.practice.dto.SaleResponse;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ResourceNotFoundException;
import com.example.practice.security.AuthUtil;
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
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
public class SalesService {

    private static final Logger log = LoggerFactory.getLogger(SalesService.class);
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("saleId", "saleDate");
    private static final int MAX_SALE_TX_ATTEMPTS = 3;
    private static final int MAX_IDEMPOTENCY_KEY_LENGTH = 100;
    private static final Set<Integer> RETRYABLE_SQL_ERROR_CODES = Set.of(
            1205, // MySQL/TiDB lock wait timeout
            1213, // Deadlock found when trying to get lock
            9007, // TiDB write conflict
            8028  // TiDB information schema changed during transaction
    );

    @Autowired
    private SaleRepo saleRepository;

    @Autowired
    private ProductRepo productRepository;

    @Autowired
    private SaleItemRepo itemRepo;

    @Autowired
    private AuthUtil authUtil;

    @Autowired
    private PlatformTransactionManager transactionManager;

    public SaleResponse createSale(SaleRequest request) {
        return createSale(request, null);
    }

    public SaleResponse createSale(SaleRequest request, String idempotencyKey) {
        String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
        User user = authUtil.getCurrentUser();

        TransactionTemplate writeTx = new TransactionTemplate(transactionManager);
        writeTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        writeTx.setTimeout(15);

        for (int attempt = 1; attempt <= MAX_SALE_TX_ATTEMPTS; attempt++) {
            try {
                return writeTx.execute(status ->
                        createSaleInTransaction(user, request, normalizedKey));
            } catch (DataIntegrityViolationException ex) {
                if (normalizedKey != null) {
                    Optional<SaleResponse> existing = findExistingSaleByKey(user, normalizedKey);
                    if (existing.isPresent()) {
                        log.info("Idempotent replay returned existing sale for user {}", user.getId());
                        return existing.get();
                    }
                }
                throw ex;
            } catch (RuntimeException ex) {
                if (attempt < MAX_SALE_TX_ATTEMPTS && isRetryableConcurrencyException(ex)) {
                    long backoffMs = (attempt * 60L) + ThreadLocalRandom.current().nextLong(20L, 60L);
                    log.warn("Transient concurrency conflict creating sale (attempt {}/{}), retrying in {}ms: {}",
                            attempt, MAX_SALE_TX_ATTEMPTS, backoffMs, ex.getMessage());
                    sleepBeforeRetry(backoffMs, ex);
                    continue;
                }
                throw ex;
            }
        }

        throw new IllegalStateException("Sale creation exceeded retry attempts");
    }

    private SaleResponse createSaleInTransaction(
            User user, SaleRequest request, String normalizedKey) {
        if (normalizedKey != null) {
            Optional<Sale> existing = saleRepository.findByOwnerAndIdempotencyKey(user, normalizedKey);
            if (existing.isPresent()) {
                log.info("Returning existing sale {} for idempotency key (user {})",
                        existing.get().getSaleId(), user.getId());
                return toResponse(existing.get());
            }
        }

        Map<Product, Integer> requestedProducts = lockAndAggregateProducts(user, request.getItems());

        log.info("Creating sale with {} items for user: {}",
                request.getItems().size(), user.getEmail());

        Sale sale = new Sale();
        sale.setSaleDate(request.getSaleDate());
        sale.setSaleTime(request.getSaleTime() != null ? request.getSaleTime() : LocalTime.now());
        sale.setOwner(user);
        sale.setIdempotencyKey(normalizedKey);

        List<SalesItem> itemEntities = new ArrayList<>();
        requestedProducts.forEach((product, quantity) -> {
            product.setStock(product.getStock() - quantity);

            BigDecimal unitPrice = product.getPrice();
            SalesItem item = new SalesItem();
            item.setSale(sale);
            item.setProduct(product);
            item.setQuantity(quantity);
            item.setUnitPrice(unitPrice);
            item.setAmount(calculateAmount(unitPrice, quantity));
            itemEntities.add(item);

            log.info("Stock updated for: {}. Remaining: {}",
                    product.getName(), product.getStock());
        });

        sale.setItems(itemEntities);
        Sale savedSale = saleRepository.saveAndFlush(sale);
        log.info("Sale {} created by user {}", savedSale.getSaleId(), user.getEmail());

        return toResponse(savedSale);
    }

    private Optional<SaleResponse> findExistingSaleByKey(User user, String normalizedKey) {
        TransactionTemplate readTx = new TransactionTemplate(transactionManager);
        readTx.setReadOnly(true);
        readTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return readTx.execute(status ->
                saleRepository.findByOwnerAndIdempotencyKey(user, normalizedKey)
                        .map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> fetchsales(int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        log.info("Fetching sales for user: {}", user.getId());
        Pageable pageable = buildPageable(page, size, sortBy);

        return saleRepository.findByOwner(user, pageable)
                .map(this::toSummaryResponse);
    }

    @Transactional(readOnly = true)
    public SaleResponse byId(int id) {
        User user = authUtil.getCurrentUser();

        Sale sale = saleRepository.findBySaleIdAndOwner(id, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sale with id " + id + " not found"
                ));
        return toResponse(sale);
    }

    @Transactional(readOnly = true)
    public List<SaleResponse> salesOfParticularDate(LocalDate date) {
        User user = authUtil.getCurrentUser();

        return saleRepository.findBySaleDateAndOwner(date, user)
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

        return saleRepository.findBySaleDateBetweenAndOwner(d1, d2, user, pageable)
                .map(this::toSummaryResponse);
    }

    @Transactional(readOnly = true)
    public List<SaleItemResponse> salesOfParticularProduct(int productId) {
        User user = authUtil.getCurrentUser();

        Product product = productRepository.findByProductIdAndOwner(productId, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product with id " + productId + " not found"
                ));

        return itemRepo.findByProduct_ProductId(product.getProductId())
                .stream()
                .map(this::toSaleItemResponse)
                .collect(Collectors.toList());
    }


    private Pageable buildPageable(int page, int size, String sortBy) {
        String normalizedSort = sortBy == null ? "" : sortBy.trim();
        if (!ALLOWED_SORT_FIELDS.contains(normalizedSort)) {
            throw new BadRequestException(
                    "Invalid sortBy value. Allowed values: " + String.join(", ", ALLOWED_SORT_FIELDS)
            );
        }
        return PageRequest.of(page, size, Sort.by(normalizedSort).descending());
    }

    private Map<Product, Integer> lockAndAggregateProducts(
            User user, List<SaleItemRequest> items) {
        Map<Integer, Long> requestedQuantitiesByProductId = new TreeMap<>();
        for (SaleItemRequest itemRequest : items) {
            int productId = itemRequest.getProductId();
            long quantity = itemRequest.getQuantity();
            requestedQuantitiesByProductId.merge(productId, quantity, (existing, added) -> {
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

        Map<Product, Integer> requestedProducts = new LinkedHashMap<>();

        for (Map.Entry<Integer, Long> entry : requestedQuantitiesByProductId.entrySet()) {
            int productId = entry.getKey();
            long requestedQuantityLong = entry.getValue();
            if (requestedQuantityLong <= 0 || requestedQuantityLong > Integer.MAX_VALUE) {
                throw new BadRequestException(
                        "Invalid total quantity for product id " + productId);
            }
            int requestedQuantity = (int) requestedQuantityLong;

            Product product = productRepository
                    .findWithLockByProductIdAndOwnerAndIsDeleteTrue(productId, user)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Product with id " + productId + " not found"
                    ));

            if (product.getStock() < requestedQuantity) {
                log.warn("Insufficient stock for: {}. Available: {}, Requested: {}",
                        product.getName(), product.getStock(), requestedQuantity);
                throw new BadRequestException(
                        "Not enough stock for: " + product.getName()
                                + " | Available: " + product.getStock()
                                + " | Requested: " + requestedQuantity
                );
            }

            requestedProducts.put(product, requestedQuantity);
        }

        return requestedProducts;
    }

    private String normalizeIdempotencyKey(String idempotencyKey) {
        if (idempotencyKey == null) {
            return null;
        }
        String trimmed = idempotencyKey.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > MAX_IDEMPOTENCY_KEY_LENGTH) {
            throw new BadRequestException(
                    "Idempotency-Key must be at most " + MAX_IDEMPOTENCY_KEY_LENGTH + " characters");
        }
        return trimmed;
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

    private SaleResponse toResponse(Sale sale) {
        SaleResponse response = new SaleResponse();
        response.setSaleId(sale.getSaleId());
        response.setSaleDate(sale.getSaleDate());
        response.setSaleTime(sale.getSaleTime());

        List<SaleItemResponse> itemResponses = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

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
            total = total.add(item.getAmount());
            itemResponses.add(itemResponse);
        }

        response.setItems(itemResponses);
        response.setItemCount(itemResponses.size());
        response.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP));
        return response;
    }

    private SaleResponse toSummaryResponse(Sale sale) {
        SaleResponse response = new SaleResponse();
        response.setSaleId(sale.getSaleId());
        response.setSaleDate(sale.getSaleDate());
        response.setSaleTime(sale.getSaleTime());
        response.setItems(List.of());
        response.setItemCount(itemRepo.countBySale_SaleId(sale.getSaleId()));
        response.setTotalAmount(
                itemRepo.sumAmountBySaleId(sale.getSaleId())
                        .setScale(2, RoundingMode.HALF_UP)
        );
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
