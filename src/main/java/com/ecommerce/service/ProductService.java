package com.ecommerce.service;

import com.ecommerce.dto.ProductDTO;
import com.ecommerce.dto.ProductImportResultDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.ProductReview;
import com.ecommerce.entity.StockMovement;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.ProductReviewRepository;
import com.ecommerce.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private static final Logger logger = LoggerFactory.getLogger(ProductService.class);

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductReviewRepository productReviewRepository;
    private final StockMovementRepository stockMovementRepository;

    @Cacheable(value = "products", key = "#id")
    public ProductDTO getProductById(Long id) {
        logger.debug("Fetching product with id: {}", id);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));
        return mapToDTO(product);
    }

    public Page<ProductDTO> getAllProducts(Pageable pageable) {
        logger.debug("Fetching all products with pagination");
        return productRepository.findByAvailableTrue(pageable)
                .map(this::mapToDTO);
    }

    public Page<ProductDTO> getProductsByFilters(Long categoryId, BigDecimal minPrice,
            BigDecimal maxPrice, Pageable pageable) {
        logger.debug("Fetching products with filters - category: {}, minPrice: {}, maxPrice: {}",
                categoryId, minPrice, maxPrice);
        return productRepository.findByFilters(categoryId, minPrice, maxPrice, null, pageable)
                .map(this::mapToDTO);
    }

    public Page<ProductDTO> searchProducts(String search, Long categoryId, BigDecimal minPrice,
            BigDecimal maxPrice, Pageable pageable) {
        String normalizedSearch = search == null || search.isBlank() ? null : search.trim();
        return productRepository.findByFilters(categoryId, minPrice, maxPrice, normalizedSearch, pageable)
                .map(this::mapToDTO);
    }

    public Page<ProductDTO> searchAdminProducts(Boolean available, Long categoryId, BigDecimal minPrice,
            BigDecimal maxPrice, String search, Pageable pageable) {
        String normalizedSearch = search == null || search.isBlank() ? null : search.trim();
        return productRepository.findAdminByFilters(available, categoryId, minPrice, maxPrice, normalizedSearch, pageable)
                .map(this::mapToDTO);
    }

    public List<ProductDTO> getRelatedProducts(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));
        return productRepository.findTop4ByCategoryIdAndAvailableTrueAndIdNot(product.getCategory().getId(), productId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public ProductDTO createProduct(ProductDTO productDTO) {
        logger.info("Creating new product: {}", productDTO.getName());

        Category category = categoryRepository.findById(productDTO.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", productDTO.getCategoryId()));

        String sku = productDTO.getSku();
        if (sku != null && !sku.isBlank()) {
            sku = sku.trim().toUpperCase();
            if (productRepository.existsBySkuIgnoreCase(sku)) {
                throw new IllegalArgumentException("SKU '" + sku + "' already exists");
            }
        } else {
            sku = generateUniqueSku();
        }

        Product product = new Product();
        product.setName(productDTO.getName().trim());
        product.setDescription(productDTO.getDescription());
        product.setPrice(productDTO.getPrice());
        product.setStockQuantity(productDTO.getStockQuantity());
        product.setCategory(category);
        product.setImageUrl(productDTO.getImageUrl());
        product.setGalleryUrls(joinGallery(productDTO.getGalleryImages()));
        product.setSku(sku);
        product.setBarcode(productDTO.getBarcode());
        product.setLowStockThreshold(productDTO.getLowStockThreshold() != null ? productDTO.getLowStockThreshold() : 10);
        product.setFeatured(Boolean.TRUE.equals(productDTO.getFeatured()));
        product.setAvailable(productDTO.getAvailable() != null ? productDTO.getAvailable() : true);

        Product savedProduct = productRepository.save(product);
        if (savedProduct.getStockQuantity() != null && savedProduct.getStockQuantity() > 0) {
            recordInitialStockMovement(savedProduct);
        }

        logger.info("Product created successfully with id: {}", savedProduct.getId());
        return mapToDTO(savedProduct);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public ProductDTO updateProduct(Long id, ProductDTO productDTO) {
        logger.info("Updating product with id: {}", id);

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        if (productDTO.getCategoryId() != null && !productDTO.getCategoryId().equals(product.getCategory().getId())) {
            Category category = categoryRepository.findById(productDTO.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", "id", productDTO.getCategoryId()));
            product.setCategory(category);
        }

        if (productDTO.getName() != null) {
            product.setName(productDTO.getName().trim());
        }
        if (productDTO.getDescription() != null) {
            product.setDescription(productDTO.getDescription());
        }
        if (productDTO.getPrice() != null) {
            product.setPrice(productDTO.getPrice());
        }
        if (productDTO.getStockQuantity() != null && !productDTO.getStockQuantity().equals(product.getStockQuantity())) {
            int previousStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
            int newStock = productDTO.getStockQuantity();
            product.setStockQuantity(newStock);
            recordAdjustmentMovement(product, previousStock, newStock, "Product edit stock update");
        }
        if (productDTO.getImageUrl() != null) {
            product.setImageUrl(productDTO.getImageUrl());
        }
        if (productDTO.getGalleryImages() != null) {
            product.setGalleryUrls(joinGallery(productDTO.getGalleryImages()));
        }
        if (productDTO.getSku() != null && !productDTO.getSku().isBlank()) {
            String normalizedSku = productDTO.getSku().trim().toUpperCase();
            if (!normalizedSku.equalsIgnoreCase(product.getSku()) && productRepository.existsBySkuIgnoreCase(normalizedSku)) {
                throw new IllegalArgumentException("SKU '" + normalizedSku + "' already exists");
            }
            product.setSku(normalizedSku);
        }
        if (productDTO.getBarcode() != null) {
            product.setBarcode(productDTO.getBarcode());
        }
        if (productDTO.getLowStockThreshold() != null) {
            product.setLowStockThreshold(productDTO.getLowStockThreshold());
        }
        if (productDTO.getFeatured() != null) {
            product.setFeatured(productDTO.getFeatured());
        }
        if (productDTO.getAvailable() != null) {
            product.setAvailable(productDTO.getAvailable());
        }

        Product updatedProduct = productRepository.save(product);
        logger.info("Product updated successfully with id: {}", updatedProduct.getId());

        return mapToDTO(updatedProduct);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void deleteProduct(Long id) {
        logger.info("Deleting product with id: {}", id);

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        productRepository.delete(product);
        logger.info("Product deleted successfully with id: {}", id);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public ProductImportResultDTO importProducts(List<Map<String, String>> rows) {
        ProductImportResultDTO result = new ProductImportResultDTO();
        result.setTotalRows(rows.size());

        int imported = 0;
        for (int i = 0; i < rows.size(); i++) {
            int rowNumber = i + 1;
            Map<String, String> row = rows.get(i);
            try {
                String name = trimOrNull(row.get("name"));
                if (name == null) {
                    throw new IllegalArgumentException("Missing product name");
                }
                String priceStr = trimOrNull(row.get("price"));
                if (priceStr == null) {
                    throw new IllegalArgumentException("Missing price");
                }
                BigDecimal price = new BigDecimal(priceStr);
                if (price.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalArgumentException("Price must be greater than 0");
                }
                int stock = Integer.parseInt(row.getOrDefault("stockQuantity", "0").trim());
                if (stock < 0) {
                    throw new IllegalArgumentException("Stock cannot be negative");
                }

                Category category = resolveCategory(row.get("categoryId"), row.get("categoryName"));
                String sku = trimOrNull(row.get("sku"));
                if (sku != null && productRepository.existsBySkuIgnoreCase(sku)) {
                    throw new IllegalArgumentException("Duplicate SKU: " + sku);
                }

                ProductDTO dto = new ProductDTO();
                dto.setName(name);
                dto.setDescription(trimOrNull(row.get("description")));
                dto.setPrice(price);
                dto.setStockQuantity(stock);
                dto.setCategoryId(category.getId());
                dto.setSku(sku);
                dto.setBarcode(trimOrNull(row.get("barcode")));
                dto.setImageUrl(trimOrNull(row.get("imageUrl")));
                String thresholdStr = trimOrNull(row.get("lowStockThreshold"));
                if (thresholdStr != null) {
                    dto.setLowStockThreshold(Integer.parseInt(thresholdStr));
                }
                dto.setAvailable(true);
                createProduct(dto);
                imported++;
            } catch (Exception ex) {
                result.getErrors().add(new ProductImportResultDTO.ImportError(rowNumber, ex.getMessage()));
            }
        }

        result.setImportedCount(imported);
        result.setSkippedCount(rows.size() - imported);
        return result;
    }

    public List<ProductDTO> getAllProductsForExport() {
        return productRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    private Category resolveCategory(String categoryIdStr, String categoryName) {
        if (categoryIdStr != null && !categoryIdStr.isBlank()) {
            Long id = Long.parseLong(categoryIdStr.trim());
            return categoryRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Category ID " + id + " not found"));
        }
        if (categoryName != null && !categoryName.isBlank()) {
            return categoryRepository.findByName(categoryName.trim())
                    .orElseThrow(() -> new IllegalArgumentException("Category '" + categoryName + "' not found"));
        }
        throw new IllegalArgumentException("Missing categoryId or categoryName");
    }

    private String trimOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String generateUniqueSku() {
        return "PRD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private String joinGallery(List<String> galleryImages) {
        if (galleryImages == null || galleryImages.isEmpty()) {
            return null;
        }
        return galleryImages.stream()
                .filter(url -> url != null && !url.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(","));
    }

    private List<String> splitGallery(String galleryUrls) {
        if (galleryUrls == null || galleryUrls.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(galleryUrls.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
    }

    private void recordInitialStockMovement(Product product) {
        if (stockMovementRepository == null) return;
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setMovementType(StockMovement.MovementType.STOCK_IN);
        movement.setQuantity(product.getStockQuantity());
        movement.setPreviousStock(0);
        movement.setNewStock(product.getStockQuantity());
        movement.setReason("Initial product stock");
        movement.setPerformedBy(resolveCurrentUsername());
        stockMovementRepository.save(movement);
    }

    private void recordAdjustmentMovement(Product product, int previousStock, int newStock, String reason) {
        if (stockMovementRepository == null) return;
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setMovementType(StockMovement.MovementType.ADJUSTMENT);
        movement.setQuantity(Math.abs(newStock - previousStock));
        movement.setPreviousStock(previousStock);
        movement.setNewStock(newStock);
        movement.setReason(reason);
        movement.setPerformedBy(resolveCurrentUsername());
        stockMovementRepository.save(movement);
    }

    private String resolveCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "system";
    }

    public ProductDTO mapToDTO(Product product) {
        ProductDTO dto = new ProductDTO();
        dto.setId(product.getId());
        dto.setName(product.getName());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getPrice());
        dto.setStockQuantity(product.getStockQuantity());
        dto.setCategoryId(product.getCategory().getId());
        dto.setCategoryName(product.getCategory().getName());
        dto.setImageUrl(product.getImageUrl());
        dto.setGalleryImages(splitGallery(product.getGalleryUrls()));
        dto.setSku(product.getSku());
        dto.setBarcode(product.getBarcode());
        dto.setLowStockThreshold(product.getLowStockThreshold() != null ? product.getLowStockThreshold() : 10);
        dto.setFeatured(Boolean.TRUE.equals(product.getFeatured()));
        dto.setAvailable(product.getAvailable());
        dto.setCreatedAt(product.getCreatedAt());
        dto.setUpdatedAt(product.getUpdatedAt());

        if (productReviewRepository != null && product.getId() != null) {
            List<ProductReview> reviews = productReviewRepository.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(product.getId());
            dto.setReviewCount((long) reviews.size());
            dto.setAverageRating(reviews.isEmpty() ? 0.0
                    : reviews.stream().mapToInt(ProductReview::getRating).average().orElse(0.0));
        } else {
            dto.setReviewCount(0L);
            dto.setAverageRating(0.0);
        }
        return dto;
    }
}
