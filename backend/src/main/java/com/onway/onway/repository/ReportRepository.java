package com.onway.onway.repository;
import com.onway.onway.common.Types.ReportReason;
import com.onway.onway.domain.Report;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ReportRepository extends JpaRepository<Report,Long> {
    boolean existsByReporterIdAndRequestId(Long reporterId,Long requestId);
    boolean existsByRequestIdAndReporterIdAndReason(Long requestId,Long reporterId,ReportReason reason);
}
