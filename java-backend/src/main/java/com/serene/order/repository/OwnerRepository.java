package com.serene.order.repository;

import com.serene.order.entity.Owner;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

/**
 * Repository interface for Owner entity.
 * Maps to the "owners" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding owners by phone, active status, property address, and name.
 */
public interface OwnerRepository extends JpaRepository<Owner, Long> {
    /**
     * Finds records by phone.
     *
     * @param phone the phone number
     * @return the matching record, if present
     */
    Optional<Owner> findByPhone(String phone);

    /**
     * Finds records by is active.
     *
     * @param isActive the is active
     * @return the matching records
     */
    List<Owner> findByIsActive(Boolean isActive);

    /**
     * Finds records by property address containing.
     *
     * @param address the address
     * @return the matching records
     */
    List<Owner> findByPropertyAddressContaining(String address);

    /**
     * Finds records by name containing.
     *
     * @param name the name
     * @return the matching records
     */
    List<Owner> findByNameContaining(String name);
}
