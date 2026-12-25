package com.ecommerce.repository;

import com.ecommerce.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("SELECT n FROM Notification n WHERE " +
            "(:type IS NULL OR n.type = :type) " +
            "AND (:unreadOnly = false OR n.read = false) " +
            "ORDER BY n.createdAt DESC")
    List<Notification> findByFilters(
            @Param("type") Notification.NotificationType type,
            @Param("unreadOnly") boolean unreadOnly);

    long countByReadFalse();

    List<Notification> findByReadFalse();
}
