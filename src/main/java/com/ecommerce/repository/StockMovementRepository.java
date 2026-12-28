package com.ecommerce.repository;

import com.ecommerce.entity.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    List<StockMovement> findByProductIdOrderByCreatedAtDesc(Long productId);

    @Query("SELECT m FROM StockMovement m JOIN FETCH m.product p WHERE " +
            "(:type IS NULL OR m.movementType = :type) " +
            "AND (:productId IS NULL OR p.id = :productId) " +
            "AND (CAST(:search AS string) IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
            "OR LOWER(COALESCE(m.reason, '')) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
            "OR LOWER(COALESCE(m.performedBy, '')) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
            "AND (:startDate IS NULL OR m.createdAt >= :startDate) " +
            "AND (:endDate IS NULL OR m.createdAt <= :endDate)")
    Page<StockMovement> findByFilters(
            @Param("type") StockMovement.MovementType type,
            @Param("productId") Long productId,
            @Param("search") String search,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable);

    List<StockMovement> findTop10ByOrderByCreatedAtDesc();
}
