package com.serene.order.repository;

import com.serene.order.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

/**
 * Repository interface for Notification entity.
 * Maps to the "notifications" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding notifications by user phone, with support for filtering by read status.
 */
@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    /**
     * Finds records by user phone order by created at desc.
     *
     * @param userPhone the user phone
     * @return the matching records
     */
    List<Notification> findByUserPhoneOrderByCreatedAtDesc(String userPhone);

    /**
     * Finds records by user phone and is read false order by created at desc.
     *
     * @param userPhone the user phone
     * @return the matching records
     */
    List<Notification> findByUserPhoneAndIsReadFalseOrderByCreatedAtDesc(String userPhone);
}
