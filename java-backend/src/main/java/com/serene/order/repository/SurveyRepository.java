package com.serene.order.repository;

import com.serene.order.entity.Survey;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

/**
 * Repository interface for Survey entity.
 * Maps to the "surveys" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding surveys ordered by creation date and filtering by status with pagination.
 */
@Repository
public interface SurveyRepository extends JpaRepository<Survey, Long> {
    /**
     * Finds all records ordered by created at desc.
     * @return the matching records
     */
    List<Survey> findAllByOrderByCreatedAtDesc();

    /**
     * Finds records by status.
     *
     * @param status the status
     * @param pageable the pageable
     * @return the operation result
     */
    Page<Survey> findByStatus(String status, Pageable pageable);
}