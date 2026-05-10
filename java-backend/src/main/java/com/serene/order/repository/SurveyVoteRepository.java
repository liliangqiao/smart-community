package com.serene.order.repository;

import com.serene.order.entity.SurveyVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

/**
 * Repository interface for SurveyVote entity.
 * Maps to the "survey_votes" table in the database.
 *
 * <p>Tracks user votes on surveys. Provides standard CRUD operations via JpaRepository
 * and custom query methods for checking vote status and counting total votes per survey.
 */
@Repository
public interface SurveyVoteRepository extends JpaRepository<SurveyVote, Long> {
    /**
     * Finds records by survey ID and user ID.
     *
     * @param surveyId the survey ID
     * @param userId the user ID
     * @return the matching record, if present
     */
    Optional<SurveyVote> findBySurveyIdAndUserId(Long surveyId, Long userId);

    /**
     * Counts records by survey ID.
     *
     * @param surveyId the survey ID
     * @return the resulting value
     */
    long countBySurveyId(Long surveyId);
}