package com.ecommerce.service;

import com.ecommerce.dto.ProductDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Product;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.ProductReviewRepository;
import com.ecommerce.repository.StockMovementRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductReviewRepository productReviewRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @InjectMocks
    private ProductService productService;

    @Test
    void getProductByIdMapsCategoryAndStock() {
        Category category = new Category();
        category.setId(2L);
        category.setName("Books");

        Product product = new Product();
        product.setId(3L);
        product.setName("The Great Gatsby");
        product.setDescription("Classic");
        product.setPrice(new BigDecimal("15.99"));
        product.setStockQuantity(100);
        product.setCategory(category);
        product.setImageUrl("https://example.test/book.jpg");
        product.setAvailable(true);

        when(productRepository.findById(3L)).thenReturn(Optional.of(product));
        when(productReviewRepository.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(3L)).thenReturn(List.of());

        ProductDTO result = productService.getProductById(3L);

        assertEquals("The Great Gatsby", result.getName());
        assertEquals("Books", result.getCategoryName());
        assertEquals(100, result.getStockQuantity());
    }

    @Test
    void searchProductsReturnsMatchingPage() {
        Category category = new Category();
        category.setId(1L);
        category.setName("Electronics");

        Product product = new Product();
        product.setId(2L);
        product.setName("Laptop Pro");
        product.setPrice(new BigDecimal("1499.99"));
        product.setStockQuantity(30);
        product.setCategory(category);
        product.setAvailable(true);

        Page<Product> page = new PageImpl<>(List.of(product), PageRequest.of(0, 10), 1);
        when(productRepository.findByFilters(null, null, null, "Laptop", PageRequest.of(0, 10)))
                .thenReturn(page);
        when(productReviewRepository.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(2L)).thenReturn(List.of());

        Page<ProductDTO> result = productService.searchProducts(
                "Laptop", null, null, null, PageRequest.of(0, 10));

        assertEquals(1, result.getTotalElements());
        assertEquals("Laptop Pro", result.getContent().get(0).getName());
    }
}
