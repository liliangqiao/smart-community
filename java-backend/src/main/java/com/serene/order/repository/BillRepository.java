package com.serene.order.repository;

import com.serene.order.entity.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for Bill entity.
 * Maps to the "bills" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding bills by ID, owner phone, and ordering results by creation date.
 */
@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {
    /**
     * Finds all records ordered by created at desc.
     * @return the matching records
     */
    List<Bill> findAllByOrderByCreatedAtDesc();

    /**
     * Finds records by bill ID.
     *
     * @param billId the bill ID
     * @return the matching record, if present
     */
    Optional<Bill> findByBillId(String billId);

    /**
     * Finds records by owner phone.
     *
     * @param ownerPhone the owner phone number
     * @return the matching records
     */
    List<Bill> findByOwnerPhone(String ownerPhone);

    /**
     * Finds records by owner phone order by created at desc.
     *
     * @param ownerPhone the owner phone number
     * @return the matching records
     */
    List<Bill> findByOwnerPhoneOrderByCreatedAtDesc(String ownerPhone);
}
