package com.serene.order.repository;

import com.serene.order.entity.NoticeVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

/**
 * Repository interface for NoticeVote entity.
 * Maps to the "notice_votes" table in the database.
 *
 * <p>Tracks user votes on notices (e.g., approve/disapprove). Provides standard CRUD operations
 * via JpaRepository and custom query methods for checking vote status and counting votes by type.
 */
@Repository
public interface NoticeVoteRepository extends JpaRepository<NoticeVote, Long> {
    /**
     * Finds records by notice ID and user ID.
     *
     * @param noticeId the notice ID
     * @param userId the user ID
     * @return the matching record, if present
     */
    Optional<NoticeVote> findByNoticeIdAndUserId(Long noticeId, Long userId);

    /**
     * Counts records by notice ID and vote type.
     *
     * @param noticeId the notice ID
     * @param voteType the vote type
     * @return the resulting value
     */
    long countByNoticeIdAndVoteType(Long noticeId, String voteType);
}