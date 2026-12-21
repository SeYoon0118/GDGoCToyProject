package com.onway.onway.repository;
import com.onway.onway.domain.EmailVerification;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
public interface VerificationRepository extends JpaRepository<EmailVerification,Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select v from EmailVerification v where v.email=:email")
    Optional<EmailVerification> lockByEmail(@Param("email") String email);
}
