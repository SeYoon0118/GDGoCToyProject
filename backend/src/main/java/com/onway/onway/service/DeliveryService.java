package com.onway.onway.service;

import com.onway.onway.common.*;
import com.onway.onway.common.Types.*;
import com.onway.onway.controller.Requests.*;
import com.onway.onway.domain.*;
import com.onway.onway.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.util.*;
import static com.onway.onway.common.ApiResponse.data;
import static com.onway.onway.common.ApiException.require;
import static com.onway.onway.common.TimeConfig.kst;
import org.hibernate.Hibernate;

@Service
public class DeliveryService {
    private final DeliveryRepository requests;private final UserService users;private final CampusService campuses;
    private final BuildingRepository buildings;private final PointRepository points;private final ReportRepository reports;private final Clock clock;
    public DeliveryService(DeliveryRepository requests,UserService users,CampusService campuses,BuildingRepository buildings,
        PointRepository points,ReportRepository reports,Clock clock){
        this.requests=requests;this.users=users;this.campuses=campuses;this.buildings=buildings;this.points=points;this.reports=reports;this.clock=clock;
    }
    private DeliveryRequest get(Long id){return requests.findById(id).orElseThrow(()->ApiException.notFound("요청 정보를 찾을 수 없습니다."));}
    private DeliveryRequest lock(Long id){return requests.lockById(id).orElseThrow(()->ApiException.notFound("요청 정보를 찾을 수 없습니다."));}
    private boolean requester(DeliveryRequest r,Long user){return Objects.equals(r.requesterId,user);}
    private boolean courier(DeliveryRequest r,Long user){return Objects.equals(r.courierId,user);}
    private boolean party(DeliveryRequest r,Long user){return requester(r,user)||courier(r,user);}
    private Role role(DeliveryRequest r,Long user){return requester(r,user)?Role.REQUESTER:courier(r,user)?Role.COURIER:null;}
    private void ensureParty(DeliveryRequest r,Long user){if(!party(r,user))throw ApiException.forbidden("거래 당사자만 접근할 수 있습니다.");}
    private void ensureRequester(DeliveryRequest r,Long user){if(!requester(r,user))throw ApiException.forbidden("요청자만 수행할 수 있습니다.");}
    private void ensureCourier(DeliveryRequest r,Long user){if(!courier(r,user))throw ApiException.forbidden("배달원만 수행할 수 있습니다.");}
    private void state(DeliveryRequest r,Status expected){if(r.status!=expected)throw ApiException.conflict("현재 상태에서는 처리할 수 없습니다.");}
    private boolean terminal(DeliveryRequest r){return r.status==Status.COMPLETED||r.status==Status.CANCELED;}
    private String buildingName(DeliveryRequest r) {
        if (r.deliveryBuildingId == null) {
            return null;
        }

        return buildings.findById(r.deliveryBuildingId)
                .map(b -> Hibernate.unproxy(b, Building.class).buildingName)
                .orElse(null);
    }
    private Map<String,Object> summary(DeliveryRequest r){
        return data("requestId",r.id,"requestTitle",r.requestTitle,"menuCategory",r.menuCategory,"menuName",r.menuName,
            "storeName",r.storeName,"foodPrice",r.foodPrice,"deliveryCampus",r.deliveryCampus.label,"deliveryBuildingId",r.deliveryBuildingId,
            "deliveryBuilding",buildingName(r),"deliveryCustomPlace",r.deliveryCustomPlace,"deliveryDetail",r.deliveryDetail,
            "desiredArrivalAt",kst(r.desiredArrivalAt),"rewardPoints",r.rewardPoints,"status",r.status,
            "acceptDeadline",kst(r.acceptDeadline),"createdAt",kst(r.createdAt));
    }
    private Map<String,Object> stateData(DeliveryRequest r,Long user){
        return data("requestId",r.id,"status",r.status,"paymentStatus",r.paymentStatus,"cancellationStatus",r.cancellationStatus,
                "cancelRequestedBy",r.cancelRequestedBy==null?null:role(r,r.cancelRequestedBy),
                "cancellationRequestedBy",r.cancelRequestedBy==null?null:role(r,r.cancelRequestedBy),
            "cancelRequestedAt",kst(r.cancelRequestedAt),"cancellationReason",r.cancellationReason,
            "myRole",role(r,user),"deliveryRequestedAt",kst(r.deliveryRequestedAt),"autoCompleteAt",kst(r.deliveryRequestedAt==null?null:r.deliveryRequestedAt.plusSeconds(1800)),
            "completedAt",kst(r.completedAt),"canceledAt",kst(r.canceledAt),"serverTime",kst(clock.instant()),
            "autoCompletionBlocked",hasNoShow(r));
    }
    private boolean hasNoShow(DeliveryRequest r){return reports.existsByRequestIdAndReporterIdAndReason(r.id,r.requesterId,ReportReason.NO_SHOW);}
    @Transactional(readOnly=true)
    public Map<String,Object> list(Long user,String campusName,Long buildingId){
        Campus campus=Campus.parse(campusName);Instant now=clock.instant();
        List<DeliveryRequest> rows;
        if(buildingId==null)rows=requests.findByDeliveryCampusAndStatusAndRequesterIdNotAndAcceptDeadlineAfterOrderByCreatedAtDescIdDesc(campus,Status.REQUESTED,user,now);
        else{campuses.validate(campus,buildingId);rows=requests.findByDeliveryCampusAndDeliveryBuildingIdAndStatusAndRequesterIdNotAndAcceptDeadlineAfterOrderByCreatedAtDescIdDesc(campus,buildingId,Status.REQUESTED,user,now);}
        return data("requests",rows.stream().map(this::summary).toList());
    }
    @Transactional(readOnly=true)
    public Map<String,Object> detail(Long user,Long requestId){
        var r=get(requestId);
        if(!party(r,user)&&(r.status!=Status.REQUESTED||!r.acceptDeadline.isAfter(clock.instant())))throw ApiException.forbidden("조회할 권한이 없습니다.");
        var result=summary(r);result.put("requesterNickname",users.get(r.requesterId).nickname);
        result.put("requestMemo",r.requestMemo);
        result.put("actualFoodPrice",party(r,user)?r.actualFoodPrice:null);
        result.put("myRole",role(r,user));
        result.put("courierNickname",r.courierId==null?null:users.get(r.courierId).nickname);
        if(party(r,user)) result.putAll(stateData(r,user));else result.put("paymentStatus",PaymentStatus.NOT_STARTED);
        if (requester(r, user)
                && r.status != Status.REQUESTED
                && r.status != Status.CANCELED
                && (r.status != Status.COMPLETED
                || r.paymentStatus != PaymentStatus.COMPLETED)) {

            result.put("courierAccountNumber", r.courierAccountNumber);
        }
        return result;
    }
    private void record(Long user,Long request,PointType type,int amount,Instant now){
        var p=new PointTransaction();p.userId=user;p.requestId=request;p.type=type;p.amount=amount;p.createdAt=now;points.save(p);
    }
    @Transactional
    public Map<String,Object> create(Long user,CreateDelivery in){
        User u=users.lock(user);Instant now=clock.instant();
        if (requests.existsByRequesterIdAndStatusAndPaymentStatus(
                user, Status.COMPLETED, PaymentStatus.PENDING)) {

            throw ApiException.conflict(
                    "완료된 거래에 미정산 음식값이 있어 새 요청을 등록할 수 없습니다.");
        }
        Campus campus=Campus.parse(in.deliveryCampus());
        String custom=blankToNull(in.deliveryCustomPlace());
        require((in.deliveryBuildingId()!=null) != (custom!=null),"전달 장소를 정확히 하나 선택해주세요.");
        if(in.deliveryBuildingId()!=null)campuses.validate(campus,in.deliveryBuildingId());
        Instant arrival=in.desiredArrivalAt().toInstant();
        require(arrival.isAfter(now.plusSeconds(900)),"도착 희망 시간은 현재 시각보다 15분 초과하여 설정해주세요.");
        require(in.foodPrice()>=1&&in.foodPrice()<=20000,"예상 음식값은 1~20,000원입니다.");
        int reward=in.rewardPoints();
        require(reward>=300&&reward%100==0&&u.availablePoints>=reward,"보상 포인트를 확인해주세요.");
        var r=new DeliveryRequest();r.requesterId=user;r.requestTitle=in.requestTitle();r.menuCategory=in.menuCategory();r.menuName=in.menuName();
        r.storeName=in.storeName();r.requestMemo=blankToNull(in.requestMemo());r.foodPrice=in.foodPrice();r.deliveryCampus=campus;
        r.deliveryBuildingId=in.deliveryBuildingId();r.deliveryCustomPlace=custom;r.deliveryDetail=blankToNull(in.deliveryDetail());
        r.desiredArrivalAt=arrival;r.acceptDeadline=arrival.minusSeconds(900);r.createdAt=now;r.updatedAt=now;r.rewardPoints=reward;
        requests.saveAndFlush(r);
        u.availablePoints-=reward;u.reservedPoints=Math.addExact(u.reservedPoints,reward);record(user,r.id,PointType.HOLD,-reward,now);
        return data("requestId",r.id,"status",r.status,"rewardPoints",reward,"acceptDeadline",kst(r.acceptDeadline),"availablePoints",u.availablePoints,"reservedPoints",u.reservedPoints);
    }
    private static String blankToNull(String s){return s==null||s.isBlank()?null:s.trim();}
    @Transactional
    public Map<String,Object> accept(Long user,Long id,Accept in){
        var r=lock(id);state(r,Status.REQUESTED);
        Instant now=clock.instant();
        if(!now.isBefore(r.acceptDeadline))throw ApiException.conflict("수락 가능 시간이 지났습니다.");
        require(!requester(r,user),"본인이 등록한 요청은 수락할 수 없습니다.");
        // 학교 소속 캠퍼스 정보가 없으므로 사용자의 마지막 선택 캠퍼스를 확인하는 임시 정책.
        require(users.lock(user).defaultCampus==r.deliveryCampus,"같은 캠퍼스의 요청만 수락할 수 있습니다.");
        r.courierId=user;r.courierAccountNumber=in.courierAccountNumber().trim();r.status=Status.ACCEPTED;r.updatedAt=now;
        return data("requestId",r.id,"status",r.status);
    }
    @Transactional
    public Map<String,Object> pickup(Long user,Long id,Pickup in){
        var r=lock(id);ensureCourier(r,user);state(r,Status.ACCEPTED);
        if(r.cancellationStatus==CancellationStatus.REQUESTED)throw ApiException.conflict("대기 중인 취소 요청을 먼저 처리해주세요.");
        require(in.actualFoodPrice()>=0,"실제 음식값을 확인해주세요.");
        // 요청 생성과 미정산 상태 변경을 동일 사용자 행으로 직렬화한다.
        users.lock(r.requesterId);
        r.actualFoodPrice=in.actualFoodPrice();r.status=Status.PICKED_UP;r.paymentStatus=PaymentStatus.PENDING;r.updatedAt=clock.instant();
        return data("requestId",r.id,"actualFoodPrice",r.actualFoodPrice,"status",r.status,"paymentStatus",r.paymentStatus);
    }
    @Transactional
    public Map<String,Object> arrival(Long user,Long id){
        var r=lock(id);ensureCourier(r,user);state(r,Status.PICKED_UP);
        r.deliveryRequestedAt=clock.instant();r.status=Status.DELIVERY_REQUESTED;r.updatedAt=r.deliveryRequestedAt;
        return data("requestId",r.id,"status",r.status,"deliveryRequestedAt",kst(r.deliveryRequestedAt),"autoCompleteAt",kst(r.deliveryRequestedAt.plusSeconds(1800)));
    }
    @Transactional(readOnly=true)
    public Map<String,Object> status(Long user,Long id){
        var r=get(id);ensureParty(r,user);return stateData(r,user);
    }
    // 사용자 잠금은 ID 오름차순으로 획득하여 양방향 보상 처리의 교착 가능성을 줄인다.
    private void complete(DeliveryRequest r,Instant now){
        Long first=Math.min(r.requesterId,r.courierId), second=Math.max(r.requesterId,r.courierId);
        User a=users.lock(first), b=users.lock(second);
        User payer=r.requesterId.equals(first)?a:b, receiver=r.requesterId.equals(first)?b:a;
        if(payer.reservedPoints<r.rewardPoints)throw new IllegalStateException("예약 포인트 불일치");
        payer.reservedPoints-=r.rewardPoints;receiver.availablePoints=Math.addExact(receiver.availablePoints,r.rewardPoints);
        record(receiver.id,r.id,PointType.REWARD,r.rewardPoints,now);
        r.status=Status.COMPLETED;r.completedAt=now;r.updatedAt=now;
    }
    @Transactional
    public Map<String,Object> receipt(Long user,Long id){
        var r=lock(id);ensureRequester(r,user);state(r,Status.DELIVERY_REQUESTED);
        complete(r,clock.instant());
        return data("requestId",r.id,"status",r.status,"completedAt",kst(r.completedAt),"rewardPointsPaid",r.rewardPoints);
    }
    @Transactional
    public Map<String,Object> confirmFoodPayment(Long user,Long id){
        var r=lock(id);ensureCourier(r,user);
        if(r.actualFoodPrice==null||r.paymentStatus!=PaymentStatus.PENDING)throw ApiException.conflict("입금 확인 가능한 상태가 아닙니다.");
        users.lock(r.requesterId);
        r.paymentStatus=PaymentStatus.COMPLETED;r.updatedAt=clock.instant();
        return data("requestId",r.id,"paymentStatus",r.paymentStatus);
    }
    private void refund(DeliveryRequest r,Instant now){
        User u=users.lock(r.requesterId);
        if(u.reservedPoints<r.rewardPoints)throw new IllegalStateException("예약 포인트 불일치");
        u.reservedPoints-=r.rewardPoints;u.availablePoints=Math.addExact(u.availablePoints,r.rewardPoints);
        record(u.id,r.id,PointType.REFUND,r.rewardPoints,now);
        r.status=Status.CANCELED;r.canceledAt=now;r.updatedAt=now;r.courierAccountNumber=null;
    }
    @Transactional
    public Map<String,Object> cancel(Long user,Long id,Cancel in){
        var r=lock(id);ensureParty(r,user);
        if(r.status!=Status.REQUESTED&&r.status!=Status.ACCEPTED)throw ApiException.conflict("픽업 이후 또는 종료된 거래는 취소할 수 없습니다.");
        Instant now=clock.instant();
        // 마감 전 미수락 요청 및 희망 도착 시각 경과 후 미픽업 요청은 요청자 단독 취소.
        if(requester(r,user)&&(r.status==Status.REQUESTED||!now.isBefore(r.desiredArrivalAt))){
            r.cancellationStatus=CancellationStatus.AGREED;r.cancelRequestedBy=user;r.cancelRequestedAt=now;r.cancellationReason=in==null?null:blankToNull(in.reason());refund(r,now);
        }else{
            if(r.cancellationStatus==CancellationStatus.REQUESTED)throw ApiException.conflict("대기 중인 취소 요청이 있습니다.");
            r.cancellationStatus=CancellationStatus.REQUESTED;r.cancelRequestedBy=user;r.cancelRequestedAt=now;
            r.cancellationReason=in==null?null:blankToNull(in.reason());r.updatedAt=now;
        }
        return stateData(r,user);
    }
    @Transactional
    public Map<String,Object> cancellationDecision(Long user,Long id,CancelDecision in){
        var r=lock(id);ensureParty(r,user);state(r,Status.ACCEPTED);
        if(r.cancellationStatus!=CancellationStatus.REQUESTED)throw ApiException.conflict("대기 중인 취소 요청이 없습니다.");
        if(Objects.equals(r.cancelRequestedBy,user))throw ApiException.forbidden("본인이 보낸 취소 요청에는 응답할 수 없습니다.");
        Instant now=clock.instant();
        if(in.agree()){r.cancellationStatus=CancellationStatus.AGREED;refund(r,now);}
        else{r.cancellationStatus=CancellationStatus.NONE;r.cancelRequestedBy=null;r.cancelRequestedAt=null;r.cancellationReason=null;r.updatedAt=now;}
        return stateData(r,user);
    }
    @Transactional(readOnly=true)
    public Map<String,Object> my(Long user,Role role,View view,Status status,int page,int size){
        Specification<DeliveryRequest> filter=(root,query,cb)->{
            var owner=cb.equal(root.get("requesterId"),user);var runner=cb.equal(root.get("courierId"),user);
            var p=role==Role.REQUESTER?owner:role==Role.COURIER?runner:cb.or(owner,runner);
            var finished=root.get("status").in(Status.COMPLETED,Status.CANCELED);
            if(view==View.ACTIVE)p=cb.and(p,cb.not(finished));
            if(view==View.HISTORY)p=cb.and(p,finished);
            if(status!=null)p=cb.and(p,cb.equal(root.get("status"),status));
            return p;
        };
        var pg=UserService.page(page,size).withSort(Sort.by(Sort.Direction.DESC,"createdAt","id"));
        var rows=requests.findAll(filter,pg);
        return data("requests",rows.getContent().stream().map(r->{
                    var map = summary(r);

                    map.put("role", role(r, user));
                    map.put("myRole", role(r, user));
                    map.put("paymentStatus", r.paymentStatus);
                    map.put("cancellationStatus", r.cancellationStatus);

                    String requesterNickname = users.get(r.requesterId).nickname;

                    String courierNickname = r.courierId == null
                            ? null
                            : users.get(r.courierId).nickname;

                    map.put("requesterNickname", requesterNickname);
                    map.put("courierNickname", courierNickname);

                    map.put("counterpartNickname",
                            requester(r, user) ? courierNickname : requesterNickname);

                    return map;
                }).toList(), "page", page, "size", size,
                "totalElements", rows.getTotalElements(),
                "totalPages", rows.getTotalPages());
    }
    @Transactional
    public Map<String,Object> report(Long user,ReportInput in){
        var r=lock(in.requestId());ensureParty(r,user);
        if(reports.existsByReporterIdAndRequestId(user,r.id))throw ApiException.conflict("이미 신고한 거래입니다.");
        require(in.reason()!=ReportReason.OTHER||blankToNull(in.detail())!=null,"기타 신고 사유는 상세 설명이 필요합니다.");
        var report=new Report();report.reporterId=user;report.requestId=r.id;report.reason=in.reason();
        report.detail=blankToNull(in.detail());report.createdAt=clock.instant();reports.saveAndFlush(report);
        return data("reportId",report.id,"status",report.status);
    }
    @Transactional
    public void expire(Long id){
        var r=lock(id);Instant now=clock.instant();
        if(r.status==Status.REQUESTED&&!r.acceptDeadline.isAfter(now))refund(r,now);
    }
    @Transactional
    public void autoComplete(Long id){
        var r=lock(id);Instant now=clock.instant();
        if(r.status==Status.DELIVERY_REQUESTED&&r.deliveryRequestedAt!=null&&!r.deliveryRequestedAt.plusSeconds(1800).isAfter(now)&&!hasNoShow(r))
            complete(r,now);
    }
}
