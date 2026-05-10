package com.serene.order.repository;

import com.serene.order.entity.RepairOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository interface for RepairOrder entity.
 * Maps to the "repair_orders" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository for managing repair orders.
 */
@Repository
public interface RepairRepository extends JpaRepository<RepairOrder, Long> {
}
