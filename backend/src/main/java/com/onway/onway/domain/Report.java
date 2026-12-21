package com.onway.onway.domain;
import com.onway.onway.common.Types.ReportReason;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="reports",uniqueConstraints=@UniqueConstraint(columnNames={"reporter_id","request_id"}))
public class Report {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(name="reporter_id",nullable=false) public Long reporterId;
    @Column(name="request_id",nullable=false) public Long requestId;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="reporter_id",insertable=false,updatable=false) private User reporter;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="request_id",insertable=false,updatable=false) private DeliveryRequest request;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=40) public ReportReason reason;
    @Column(length=1000) public String detail;
    @Column(nullable=false,length=20) public String status="RECEIVED";
    @Column(nullable=false) public Instant createdAt;
}
