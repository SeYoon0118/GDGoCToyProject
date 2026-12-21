package com.onway.onway.repository;
import com.onway.onway.common.Types.PointType;
import com.onway.onway.domain.PointTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import java.util.List;
public interface PointRepository extends JpaRepository<PointTransaction,Long> {
    List<PointTransaction> findByUserIdOrderByCreatedAtDescIdDesc(Long userId,Pageable page);
    List<PointTransaction> findByUserIdAndTypeOrderByCreatedAtDescIdDesc(Long userId,PointType type,Pageable page);
}
