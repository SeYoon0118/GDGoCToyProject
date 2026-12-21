package com.onway.onway.domain;
import com.onway.onway.common.Types.*;
import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="delivery_requests",indexes={
    @Index(name="idx_request_list",columnList="delivery_campus,status,accept_deadline"),
    @Index(name="idx_requester_payment",columnList="requester_id,payment_status"),
    @Index(name="idx_auto_completion",columnList="status,delivery_requested_at"),
    @Index(name="idx_courier",columnList="courier_id")
})
public class DeliveryRequest {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(name="requester_id",nullable=false) public Long requesterId;
    @Column(name="courier_id") public Long courierId;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="requester_id",insertable=false,updatable=false) private User requester;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="courier_id",insertable=false,updatable=false) private User courier;
    @Column(nullable=false,length=100) public String requestTitle;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) public MenuCategory menuCategory;
    @Column(nullable=false,length=200) public String menuName;
    @Column(nullable=false,length=100) public String storeName;
    @Column(length=1000) public String requestMemo;
    @Column(nullable=false) public int foodPrice;
    public Integer actualFoodPrice;
    @Column(length=200) public String courierAccountNumber;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20,name="delivery_campus") public Campus deliveryCampus;
    @Column(name="delivery_building_id") public Long deliveryBuildingId;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="delivery_building_id",insertable=false,updatable=false) private Building building;
    @Column(length=100) public String deliveryCustomPlace;
    @Column(length=200) public String deliveryDetail;
    @Column(nullable=false) public Instant desiredArrivalAt;
    @Column(nullable=false,name="accept_deadline") public Instant acceptDeadline;
    @Column(name="delivery_requested_at") public Instant deliveryRequestedAt;
    public Instant completedAt;
    public Instant canceledAt;
    @Column(nullable=false) public Instant createdAt;
    @Column(nullable=false) public Instant updatedAt;
    @Column(nullable=false) public int rewardPoints;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=30) public Status status=Status.REQUESTED;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20,name="payment_status") public PaymentStatus paymentStatus=PaymentStatus.NOT_STARTED;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) public CancellationStatus cancellationStatus=CancellationStatus.NONE;
    public Long cancelRequestedBy;
    public Instant cancelRequestedAt;
    @Column(length=500) public String cancellationReason;
}
