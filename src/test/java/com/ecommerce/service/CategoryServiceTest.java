package com.ecommerce.service;

import com.ecommerce.dto.CategoryDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void createCategoryMapsSavedCategoryToDto() {
        CategoryDTO request = new CategoryDTO();
        request.setName("Electronics");
        request.setDescription("Gadgets");

        Category saved = new Category();
        saved.setId(1L);
        saved.setName("Electronics");
        saved.setDescription("Gadgets");

        when(categoryRepository.existsByName("Electronics")).thenReturn(false);
        when(categoryRepository.save(any(Category.class))).thenReturn(saved);
        when(productRepository.countByCategoryId(1L)).thenReturn(0L);

        CategoryDTO result = categoryService.createCategory(request);

        assertEquals(1L, result.getId());
        assertEquals("Electronics", result.getName());
        assertEquals(0L, result.getProductsCount());
    }

    @Test
    void deleteCategoryThrowsWhenCategoryHasProducts() {
        Category existing = new Category();
        existing.setId(1L);
        existing.setName("Electronics");

        when(categoryRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(productRepository.countByCategoryId(1L)).thenReturn(3L);

        assertThrows(IllegalStateException.class, () -> categoryService.deleteCategory(1L));
        verify(categoryRepository, never()).delete(any(Category.class));
    }
}
