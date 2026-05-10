package com.serene.order.repository;

import com.serene.order.entity.SurveyResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

/**
 * Repository interface for SurveyResponse entity.
 * Maps to the "survey_responses" table in the database.
 *
 * <p>Stores user responses to survey questions. Provides standard CRUD operations
 * via JpaRepository and custom query methods for retrieving responses by survey ID.
 */
@Repository
public interface SurveyResponseRepository extends JpaRepository<SurveyResponse, Long> {
    /**
     * Finds records by survey ID order by responded at desc.
     *
     * @param surveyId the survey ID
     * @return the matching records
     */
    List<SurveyResponse> findBySurveyIdOrderByRespondedAtDesc(Long surveyId);
}