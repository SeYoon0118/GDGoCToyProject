package com.onway.onway.domain;
import com.onway.onway.common.Types.PointType;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="point_transactions",indexes=@Index(name="idx_points_user",columnList="user_id,created_at"),
uniqueConstraints=@UniqueConstraint(columnNames={"user_id","request_id","type"}))
public class PointTransaction {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(name="user_id",nullable=false) public Long userId;
    @Column(name="request_id") public Long requestId;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="user_id",insertable=false,updatable=false) private User user;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="request_id",insertable=false,updatable=false) private DeliveryRequest request;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) public PointType type;
    @Column(nullable=false) public int amount;
    @Column(nullable=false,name="created_at") public Instant createdAt;
}
