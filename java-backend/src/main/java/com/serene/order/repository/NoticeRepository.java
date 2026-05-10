package com.serene.order.repository;

import com.serene.order.entity.Notice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

/**
 * Repository interface for Notice entity.
 * Maps to the "notices" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding notices ordered by pinned status and publish date.
 */
@Repository
public interface NoticeRepository extends JpaRepository<Notice, Long> {
    /**
     * Finds all records ordered by is pinned desc publish date desc.
     * @return the matching records
     */
    List<Notice> findAllByOrderByIsPinnedDescPublishDateDesc();

    /**
     * Finds all records ordered by is pinned desc publish date desc.
     *
     * @param pageable the pageable
     * @return the operation result
     */
    Page<Notice> findAllByOrderByIsPinnedDescPublishDateDesc(Pageable pageable);
}