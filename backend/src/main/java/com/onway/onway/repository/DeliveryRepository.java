package com.onway.onway.repository;
import com.onway.onway.domain.DeliveryRequest;
import com.onway.onway.common.Types.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import java.time.Instant;
import java.util.*;
public interface DeliveryRepository extends JpaRepository<DeliveryRequest,Long>, JpaSpecificationExecutor<DeliveryRequest> {
    @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select r from DeliveryRequest r where r.id=:id")
    Optional<DeliveryRequest> lockById(@Param("id") Long id);
    boolean existsByRequesterIdAndStatusAndPaymentStatus(
            Long requesterId,
            Status status,
            PaymentStatus paymentStatus);
    List<DeliveryRequest> findByDeliveryCampusAndStatusAndRequesterIdNotAndAcceptDeadlineAfterOrderByCreatedAtDescIdDesc(Campus campus, Status status, Long requester, Instant now);
    List<DeliveryRequest> findByDeliveryCampusAndDeliveryBuildingIdAndStatusAndRequesterIdNotAndAcceptDeadlineAfterOrderByCreatedAtDescIdDesc(Campus campus, Long building, Status status, Long requester, Instant now);
    @Query("select r.id from DeliveryRequest r where r.status=:status and r.acceptDeadline<=:now order by r.id")
    List<Long> expired(@Param("status") Status status,@Param("now") Instant now,Pageable page);
    @Query("select r.id from DeliveryRequest r where r.status=:status and r.deliveryRequestedAt<=:cutoff and not exists (select p.id from Report p where p.requestId=r.id and p.reporterId=r.requesterId and p.reason=:reason) order by r.id")
    List<Long> autoCompletable(@Param("status") Status status,@Param("cutoff") Instant cutoff,@Param("reason") ReportReason reason, Pageable page);
}
