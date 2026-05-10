package com.serene.order.repository;

import com.serene.order.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

/**
 * Repository interface for User entity.
 * Maps to the "users" table in the database.
 *
 * <p>Provides standard CRUD operations via JpaRepository and custom query methods
 * for finding users by username, phone, and role.
 */
public interface UserRepository extends JpaRepository<User, Long> {
    /**
     * Finds records by username.
     *
     * @param username the username
     * @return the matching record, if present
     */
    Optional<User> findByUsername(String username);

    /**
     * Finds records by phone.
     *
     * @param phone the phone number
     * @return the matching record, if present
     */
    Optional<User> findByPhone(String phone);

    /**
     * Finds records by role.
     *
     * @param role the role
     * @return the matching records
     */
    List<User> findByRole(String role);
}
