package com.ecommerce.repository;

import com.ecommerce.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

        Page<Product> findByAvailableTrue(Pageable pageable);

        Optional<Product> findByNameIgnoreCase(String name);

        Page<Product> findByCategoryId(Long categoryId, Pageable pageable);

        Page<Product> findByCategoryIdAndAvailableTrue(Long categoryId, Pageable pageable);

        long countByCategoryId(Long categoryId);

        boolean existsBySkuIgnoreCase(String sku);

        Optional<Product> findBySkuIgnoreCase(String sku);

        List<Product> findTop4ByCategoryIdAndAvailableTrueAndIdNot(Long categoryId, Long id);

        @Query("SELECT p FROM Product p WHERE p.available = true " +
                        "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
                        "AND (:minPrice IS NULL OR p.price >= :minPrice) " +
                        "AND (:maxPrice IS NULL OR p.price <= :maxPrice) " +
                        "AND (CAST(:search AS string) IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))")
        Page<Product> findByFilters(
                        @Param("categoryId") Long categoryId,
                        @Param("minPrice") BigDecimal minPrice,
                        @Param("maxPrice") BigDecimal maxPrice,
                        @Param("search") String search,
                        Pageable pageable);

        @Query("SELECT p FROM Product p WHERE " +
                        "(:available IS NULL OR p.available = :available) " +
                        "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
                        "AND (:minPrice IS NULL OR p.price >= :minPrice) " +
                        "AND (:maxPrice IS NULL OR p.price <= :maxPrice) " +
                        "AND (CAST(:search AS string) IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
                        "OR LOWER(COALESCE(p.sku, '')) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))")
        Page<Product> findAdminByFilters(
                        @Param("available") Boolean available,
                        @Param("categoryId") Long categoryId,
                        @Param("minPrice") BigDecimal minPrice,
                        @Param("maxPrice") BigDecimal maxPrice,
                        @Param("search") String search,
                        Pageable pageable);

        @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.stockQuantity <= COALESCE(p.lowStockThreshold, :threshold)")
        List<Product> findByStockQuantityLessThan(@Param("threshold") Integer threshold);
}
