package com.example.practice.service;

import com.example.practice.Entity.Product;
import com.example.practice.Entity.SaleStatus;
import com.example.practice.Entity.User;
import com.example.practice.Repo.ProductRepo;
import com.example.practice.Repo.SaleItemRepo;
import com.example.practice.dto.ProductRequest;
import com.example.practice.dto.ProductReservationResponse;
import com.example.practice.dto.ProductResponse;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.ResourceNotFoundException;
import com.example.practice.security.AuthUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductService.class);
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "productId", "category", "name", "brand", "price",
            "stock", "availableStock", "reservedStock"
    );

    @Autowired
    private ProductRepo productRepository;

    @Autowired
    private SaleItemRepo saleItemRepo;

    @Autowired
    private AuthUtil authUtil;

    @Transactional
    public ProductResponse addProduct(ProductRequest request) {
        User user = authUtil.getCurrentUser();
        Integer initialStock = request.getPhysicalStock() != null
                ? request.getPhysicalStock()
                : request.getStock();

        if (initialStock == null) {
            throw new BadRequestException("Stock quantity must not be null");
        }
        if (initialStock < 0) {
            throw new BadRequestException("Stock cannot be negative");
        }

        Product product = new Product();
        product.setCategory(normalizeText(request.getCategory()));
        product.setName(normalizeText(request.getName()));
        product.setBrand(normalizeText(request.getBrand()));
        product.setPrice(normalizePrice(request.getPrice()));
        product.setAvailableStock(initialStock);
        product.setReservedStock(0);
        product.setOwner(user);

        Product saved = productRepository.save(product);
        log.info("Product saved with id: {} for user: {}", saved.getProductId(), user.getId());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getAllProductsPaginated(int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = buildPageable(page, size, sortBy);

        return productRepository.findByOwnerAndIsDeleteTrue(user, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getAccCategory(
            String category, int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = buildPageable(page, size, sortBy);

        return productRepository.findByCategoryAndOwnerAndIsDeleteTrue(
                        normalizeText(category), user, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(int id) {
        User user = authUtil.getCurrentUser();

        Product product = productRepository
                .findByProductIdAndOwnerAndIsDeleteTrue(id, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product with id " + id + " not found"
                ));
        return toResponse(product);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getProductlessStock(
            int minStock, int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = buildPageable(page, size, sortBy);

        return productRepository.findByAvailableStockLessThanAndOwnerAndIsDeleteTrue(
                        minStock, user, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getOutOfStockProducts(int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = buildPageable(page, size, sortBy);

        return productRepository
                .findByAvailableStockEqualsAndReservedStockEqualsAndOwnerAndIsDeleteTrue(
                        0, 0, user, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getFullyReservedProducts(int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = buildPageable(page, size, sortBy);

        return productRepository
                .findByAvailableStockEqualsAndReservedStockGreaterThanAndOwnerAndIsDeleteTrue(
                        0, 0, user, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getInventorySummary(int lowStockThreshold) {
        User user = authUtil.getCurrentUser();
        long total = productRepository.countByOwnerAndIsDeleteTrue(user);
        long lowStock = productRepository
                .countByAvailableStockLessThanAndOwnerAndIsDeleteTrue(lowStockThreshold, user);
        long outOfStock = productRepository
                .countByAvailableStockEqualsAndReservedStockEqualsAndOwnerAndIsDeleteTrue(0, 0, user);
        long fullyReserved = productRepository
                .countByAvailableStockEqualsAndReservedStockGreaterThanAndOwnerAndIsDeleteTrue(0, 0, user);

        return Map.of(
                "total", total,
                "lowStock", lowStock,
                "outOfStock", outOfStock,
                "fullyReserved", fullyReserved
        );
    }

    @Transactional(readOnly = true)
    public List<ProductReservationResponse> getProductReservations(int productId) {
        User user = authUtil.getCurrentUser();
        Product product = productRepository
                .findByProductIdAndOwner(productId, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product with id " + productId + " not found"));

        return saleItemRepo
                .findWithSaleByProductIdAndStatus(product.getProductId(), SaleStatus.PENDING)
                .stream()
                .map(item -> new ProductReservationResponse(
                        item.getSale().getSaleId(),
                        item.getQuantity(),
                        item.getAmount(),
                        item.getSale().getPaymentMethod(),
                        item.getSale().getCreatedAt()
                ))
                .toList();
    }

    @Transactional(timeout = 15)
    public void deleteProduct(int id) {
        User user = authUtil.getCurrentUser();

        Product product = productRepository
                .findWithLockByProductIdAndOwnerAndIsDeleteTrue(id, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product with id " + id + " not found"
                ));

        int reserved = product.getReservedStock() == null ? 0 : product.getReservedStock();
        if (reserved > 0) {
            throw new ConflictException(
                    "Cannot delete '" + product.getName() + "' while " + reserved
                            + " unit(s) are reserved by pending sales. Resolve those pending sales first."
            );
        }

        // Soft-delete preserves historical completed/cancelled sales and payment references.
        product.setIsDelete(false);
        productRepository.save(product);
        log.info("Product {} soft-deleted by user {}", id, user.getId());
    }

    @Transactional(timeout = 15)
    public ProductResponse upsertProduct(int id, ProductRequest request) {
        User user = authUtil.getCurrentUser();

        Product product = productRepository
                .findWithLockByProductIdAndOwnerAndIsDeleteTrue(id, user)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product with id " + id + " not found"
                ));

        if (request.getVersion() != null
                && !Objects.equals(request.getVersion(), product.getVersion())) {
            throw new ConflictException(
                    "This product was updated by another action (such as a recent sale, reservation, or edit). "
                            + "Please refresh and try again."
            );
        }

        int reserved = product.getReservedStock() == null ? 0 : product.getReservedStock();
        Integer requestedPhysical = request.getPhysicalStock();
        Integer requestedAvailable = request.getStock();

        if (requestedPhysical != null) {
            if (requestedPhysical < reserved) {
                throw new ConflictException(
                        "Physical stock (" + requestedPhysical + ") cannot be less than currently reserved stock ("
                                + reserved + ")."
                );
            }
            product.setAvailableStock(requestedPhysical - reserved);
        } else if (requestedAvailable != null) {
            if (requestedAvailable < 0) {
                throw new BadRequestException("Available stock cannot be negative");
            }
            product.setAvailableStock(requestedAvailable);
        } else {
            throw new BadRequestException("Physical stock quantity must not be null");
        }

        product.setCategory(normalizeText(request.getCategory()));
        product.setName(normalizeText(request.getName()));
        product.setBrand(normalizeText(request.getBrand()));
        product.setPrice(normalizePrice(request.getPrice()));
        product.setOwner(user);

        return toResponse(productRepository.saveAndFlush(product));
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProductByName(
            String name, int page, int size, String sortBy) {
        User user = authUtil.getCurrentUser();
        Pageable pageable = buildPageable(page, size, sortBy);

        return productRepository.findByNameContainingIgnoreCaseAndOwnerAndIsDeleteTrue(
                normalizeText(name), user, pageable
        ).map(this::toResponse);
    }

    private Pageable buildPageable(int page, int size, String sortBy) {
        String normalizedSort = normalizeText(sortBy);
        if (!ALLOWED_SORT_FIELDS.contains(normalizedSort)) {
            throw new BadRequestException(
                    "Invalid sortBy value. Allowed values: " + String.join(", ", ALLOWED_SORT_FIELDS)
            );
        }
        String entityField = "stock".equals(normalizedSort) ? "availableStock" : normalizedSort;
        return PageRequest.of(page, size, Sort.by(entityField).ascending());
    }

    private ProductResponse toResponse(Product product) {
        ProductResponse response = new ProductResponse();
        response.setProductId(product.getProductId());
        response.setCategory(product.getCategory());
        response.setName(product.getName());
        response.setBrand(product.getBrand());
        response.setPrice(product.getPrice());
        response.setAvailableStock(product.getAvailableStock());
        response.setReservedStock(product.getReservedStock());
        response.setPhysicalStock(product.getPhysicalStock());
        response.setVersion(product.getVersion());
        return response;
    }

    private String normalizeText(String value) {
        return value == null ? null : value.trim();
    }

    private BigDecimal normalizePrice(BigDecimal price) {
        return price.setScale(2, RoundingMode.HALF_UP);
    }
}
