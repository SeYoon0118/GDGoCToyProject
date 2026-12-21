package com.onway.onway;

import com.onway.onway.common.*;
import com.onway.onway.common.Types.*;
import com.onway.onway.controller.Requests.*;
import com.onway.onway.domain.*;
import com.onway.onway.repository.*;
import com.onway.onway.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import java.time.*;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest @ActiveProfiles("test")
class BackendIntegrationTests {
    @Autowired UserRepository users;
    @Autowired VerificationRepository verifications;
    @Autowired BuildingRepository buildings;
    @Autowired DeliveryRepository requests;
    @Autowired PointRepository points;
    @Autowired AuthService auth;
    @Autowired DeliveryService delivery;
    @Autowired UserService userService;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtDecoder decoder;
    @Autowired AiService ai;
    @Autowired CampusService campus;
    @Autowired Clock clock;

    private String unique(){return UUID.randomUUID().toString().replace("-","").substring(0,9);}
    private User user(){
        User u=new User();u.nickname=unique();u.email=u.nickname+"@sungshin.ac.kr";
        u.passwordHash=encoder.encode("test12345");u.defaultCampus=Campus.SUJEONG;u.availablePoints=3000;
        return users.saveAndFlush(u);
    }
    private Long create(User u){
        Long building=buildings.findByCampusOrderByIdAsc(Campus.SUJEONG).get(0).id;
        return (Long)delivery.create(u.id,new CreateDelivery("커피 배달",MenuCategory.COFFEE,"아아","메가",null,5000,"수정",building,null,
            "301호",OffsetDateTime.now(ZoneOffset.ofHours(9)).plusHours(1),500)).get("requestId");
    }
    @Test void signupVerificationTokenAndPasswordChange(){
        String nickname=unique(),email=nickname+"@sungshin.ac.kr";
        var v=new EmailVerification();v.email=email;v.codeHash=encoder.encode("123456");v.createdAt=clock.instant();v.expiresAt=v.createdAt.plusSeconds(300);
        verifications.saveAndFlush(v);
        assertThrows(ApiException.class,()->auth.verify(new Verify(email,"111111")));
        var verified=auth.verify(new Verify(email,"123456"));
        String proof=(String)verified.get("verificationToken");
        assertThrows(ApiException.class,()->auth.signup(new Signup(email,"test12345",nickname,"수정","wrong")));
        var result=auth.signup(new Signup(email,"test12345",nickname,"수정",proof));
        Long id=(Long)result.get("userId");
        assertEquals(3000,result.get("availablePoints"));
        String jwt=(String)result.get("accessToken");assertEquals(id.toString(),decoder.decode(jwt).getSubject());
        assertThrows(ApiException.class,()->auth.signup(new Signup(email,"test12345",nickname,"수정",proof)));
        userService.password(id,new PasswordChange("test12345","different123"));
        assertThrows(org.springframework.security.oauth2.jwt.JwtException.class,()->decoder.decode(jwt));
        assertNotNull(auth.login(new Login(email,"different123")).get("accessToken"));
    }
    @Test
    void deliveryFlowAndPrivateAccount() {

        User owner = user();
        User courier = user();
        User outsider = user();

        Long id = create(owner);

        assertEquals(2500,
                users.findById(owner.id).orElseThrow().availablePoints);
        assertEquals(500,
                users.findById(owner.id).orElseThrow().reservedPoints);

        // 본인 요청 수락 차단
        assertThrows(ApiException.class,
                () -> delivery.accept(owner.id, id, new Accept("123-456")));

        delivery.accept(courier.id, id, new Accept("123-456"));
        // 요청자 입장: 상대방은 배달원
        var ownerTrades = (java.util.List<?>) delivery.my(
                owner.id, Role.REQUESTER, View.ACTIVE, null, 0, 20
        ).get("requests");

        assertEquals(courier.nickname,
                ((java.util.Map<?, ?>) ownerTrades.get(0))
                        .get("counterpartNickname"));

// 배달원 입장: 상대방은 요청자
        var courierTrades = (java.util.List<?>) delivery.my(
                courier.id, Role.COURIER, View.ACTIVE, null, 0, 20
        ).get("requests");

        assertEquals(owner.nickname,
                ((java.util.Map<?, ?>) courierTrades.get(0))
                        .get("counterpartNickname"));

        // 계좌번호 접근 권한 검증
        assertEquals("123-456",
                delivery.detail(owner.id, id).get("courierAccountNumber"));

        assertFalse(delivery.detail(courier.id, id)
                .containsKey("courierAccountNumber"));

        assertThrows(ApiException.class,
                () -> delivery.detail(outsider.id, id));

        delivery.pickup(courier.id, id, new Pickup(5200));

        // 픽업 이후 미정산이어도 새 요청 등록 가능
        Long secondId = create(owner);
        assertNotNull(secondId);
        delivery.cancel(owner.id, secondId, new Cancel("테스트 취소"));

        delivery.arrival(courier.id, id);

        // 도착 알림 이후에도 새 요청 등록 가능
        Long thirdId = create(owner);
        assertNotNull(thirdId);
        delivery.cancel(owner.id, thirdId, new Cancel("테스트 취소"));

        // 배달원의 수령 확인 차단
        assertThrows(ApiException.class,
                () -> delivery.receipt(courier.id, id));

        delivery.receipt(owner.id, id);

        // 중복 수령 및 포인트 중복 지급 차단
        assertThrows(ApiException.class,
                () -> delivery.receipt(owner.id, id));

        // 거래 완료 + 음식값 미정산: 새 요청 등록 차단
        assertThrows(ApiException.class,
                () -> create(owner));

        assertEquals(3500,
                users.findById(courier.id).orElseThrow().availablePoints);

        assertEquals(0,
                users.findById(owner.id).orElseThrow().reservedPoints);

        // 거래 완료 후 정산 전에는 요청자에게 계좌번호 공개
        assertEquals("123-456",
                delivery.detail(owner.id, id).get("courierAccountNumber"));

// 배달원에게는 계좌번호 비공개
        assertFalse(delivery.detail(courier.id, id)
                .containsKey("courierAccountNumber"));

// 외부 사용자는 접근 불가
        assertThrows(ApiException.class,
                () -> delivery.detail(outsider.id, id));

// 음식값 입금 확인
        delivery.confirmFoodPayment(courier.id, id);

        assertEquals(PaymentStatus.COMPLETED,
                requests.findById(id).orElseThrow().paymentStatus);

// 정산 완료 후에는 요청자에게도 계좌번호 비공개
        assertFalse(delivery.detail(owner.id, id)
                .containsKey("courierAccountNumber"));

        // 정산까지 완료하면 새 요청 등록 가능
        Long fourthId = create(owner);
        assertNotNull(fourthId);
        delivery.cancel(owner.id, fourthId, new Cancel("테스트 취소"));
    }
    @Test void cancelRejectThenAgreeRefundOnce(){
        User owner=user(),courier=user();Long id=create(owner);
        delivery.accept(courier.id,id,new Accept("12345"));delivery.cancel(owner.id,id,new Cancel("일정 변경"));
        assertThrows(ApiException.class,()->delivery.cancellationDecision(owner.id,id,new CancelDecision(true)));
        delivery.cancellationDecision(courier.id,id,new CancelDecision(false));
        delivery.cancel(courier.id,id,new Cancel("일정 변경"));delivery.cancellationDecision(owner.id,id,new CancelDecision(true));
        assertEquals(Status.CANCELED,requests.findById(id).orElseThrow().status);
        assertEquals(3000,users.findById(owner.id).orElseThrow().availablePoints);
        assertThrows(ApiException.class,()->delivery.cancellationDecision(owner.id,id,new CancelDecision(true)));
    }
    @Test void automaticExpiryAndCompletionWithReportHold(){
        User owner=user(),courier=user();Long expired=create(owner);
        var r=requests.findById(expired).orElseThrow();r.acceptDeadline=clock.instant().minusSeconds(1);requests.saveAndFlush(r);
        delivery.expire(expired);delivery.expire(expired);
        assertEquals(Status.CANCELED,requests.findById(expired).orElseThrow().status);
        assertEquals(3000,users.findById(owner.id).orElseThrow().availablePoints);
        Long id=create(owner);delivery.accept(courier.id,id,new Accept("12345"));delivery.pickup(courier.id,id,new Pickup(5000));delivery.arrival(courier.id,id);
        r=requests.findById(id).orElseThrow();r.deliveryRequestedAt=clock.instant().minusSeconds(1801);requests.saveAndFlush(r);
        delivery.report(owner.id,new ReportInput(id,ReportReason.NO_SHOW,"받지 못했습니다."));
        delivery.autoComplete(id);assertEquals(Status.DELIVERY_REQUESTED,requests.findById(id).orElseThrow().status);
        delivery.receipt(owner.id,id);delivery.autoComplete(id);
        assertEquals(3500,users.findById(courier.id).orElseThrow().availablePoints);
    }
    @Test void competingCouriersAndAutomaticReward() throws Exception {
        User owner=user(),a=user(),b=user();Long id=create(owner);
        var start=new java.util.concurrent.CountDownLatch(1);
        var pool=java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            java.util.concurrent.Callable<Boolean> first=()->{start.await();try{delivery.accept(a.id,id,new Accept("12345"));return true;}catch(ApiException e){return false;}};
            java.util.concurrent.Callable<Boolean> second=()->{start.await();try{delivery.accept(b.id,id,new Accept("12345"));return true;}catch(ApiException e){return false;}};
            var one=pool.submit(first);var two=pool.submit(second);start.countDown();
            assertNotEquals(one.get(10,java.util.concurrent.TimeUnit.SECONDS),two.get(10,java.util.concurrent.TimeUnit.SECONDS));
        }finally{pool.shutdownNow();}
        Long winningCourier=requests.findById(id).orElseThrow().courierId;
        delivery.pickup(winningCourier,id,new Pickup(5000));delivery.arrival(winningCourier,id);
        var r=requests.findById(id).orElseThrow();r.deliveryRequestedAt=clock.instant().minusSeconds(1801);requests.saveAndFlush(r);
        delivery.autoComplete(id);delivery.autoComplete(id);
        assertEquals(Status.COMPLETED,requests.findById(id).orElseThrow().status);
        assertEquals(3500,users.findById(winningCourier).orElseThrow().availablePoints);
        assertEquals(0,users.findById(owner.id).orElseThrow().reservedPoints);
    }
    @Test void campusAndAiFallback(){
        assertEquals(9,buildings.findByCampusOrderByIdAsc(Campus.SUJEONG).size());
        assertEquals(5,buildings.findByCampusOrderByIdAsc(Campus.UNJEONG).size());
        assertEquals("fallback",ai.parse(new AiInput("아아 두잔","수정")).get("status"));
    }
}
