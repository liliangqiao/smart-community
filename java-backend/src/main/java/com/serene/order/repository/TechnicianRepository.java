package com.serene.order.repository;

import com.serene.order.entity.Technician;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Repository interface for Technician entity.
 * Maps to the "technicians" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding technicians by phone, name, and phone digits (with hyphens stripped).
 */
public interface TechnicianRepository extends JpaRepository<Technician, Long> {
    /**
     * Finds records by phone.
     *
     * @param phone the phone number
     * @return the matching record, if present
     */
    Optional<Technician> findByPhone(String phone);

    /**
     * Finds records by name.
     *
     * @param name the name
     * @return the matching record, if present
     */
    Optional<Technician> findByName(String name);

    /**
     * Finds records by phone digits.
     *
     * @param phone the phone number
     * @return the matching record, if present
     */
    @Query("SELECT t FROM Technician t WHERE REPLACE(t.phone, '-', '') = :phone")
    Optional<Technician> findByPhoneDigits(@Param("phone") String phone);
}
