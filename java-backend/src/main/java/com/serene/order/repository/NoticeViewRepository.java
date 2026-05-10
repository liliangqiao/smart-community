package com.serene.order.repository;

import com.serene.order.entity.NoticeView;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

/**
 * Repository interface for NoticeView entity.
 * Maps to the "notice_views" table in the database.
 *
 * <p>Tracks which users have viewed which notices. Provides standard CRUD operations
 * via JpaRepository and custom query methods for checking view status and counting views.
 */
@Repository
public interface NoticeViewRepository extends JpaRepository<NoticeView, Long> {
    /**
     * Finds records by notice ID and user ID.
     *
     * @param noticeId the notice ID
     * @param userId the user ID
     * @return the matching record, if present
     */
    Optional<NoticeView> findByNoticeIdAndUserId(Long noticeId, Long userId);

    /**
     * Counts records by notice ID.
     *
     * @param noticeId the notice ID
     * @return the resulting value
     */
    long countByNoticeId(Long noticeId);
}