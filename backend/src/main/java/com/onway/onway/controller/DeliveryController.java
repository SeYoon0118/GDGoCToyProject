package com.onway.onway.controller;
import com.onway.onway.common.ApiResponse;
import com.onway.onway.common.Types.*;
import com.onway.onway.controller.Requests.*;
import com.onway.onway.service.DeliveryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import static com.onway.onway.common.ApiResponse.ok;
import static com.onway.onway.controller.UserController.id;

@RestController @RequestMapping("/api")
public class DeliveryController {
    private final DeliveryService service;
    public DeliveryController(DeliveryService service){this.service=service;}
    @GetMapping("/requests") public ApiResponse list(@AuthenticationPrincipal Jwt jwt,@RequestParam String campus,@RequestParam(required=false) Long buildingId){
        return ok("배달 요청 목록 조회에 성공했습니다.",service.list(id(jwt),campus,buildingId));}
    @GetMapping("/requests/{requestId}") public ApiResponse detail(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId){
        return ok("요청 상세 조회에 성공했습니다.",service.detail(id(jwt),requestId));}
    @PostMapping("/requests") @ResponseStatus(HttpStatus.CREATED) public ApiResponse create(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody CreateDelivery in){
        return ok("배달 요청이 등록되었습니다.",service.create(id(jwt),in));}
    @PostMapping("/requests/{requestId}/accept") public ApiResponse accept(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId,@Valid @RequestBody Accept in){
        return ok("배달 요청을 수락했습니다.",service.accept(id(jwt),requestId,in));}
    @PatchMapping("/requests/{requestId}/pickup") public ApiResponse pickup(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId,@Valid @RequestBody Pickup in){
        return ok("픽업 완료 처리되었습니다.",service.pickup(id(jwt),requestId,in));}
    @PatchMapping("/requests/{requestId}/arrival") public ApiResponse arrival(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId){
        return ok("도착 알림을 전송했습니다.",service.arrival(id(jwt),requestId));}
    @GetMapping("/requests/{requestId}/status") public ApiResponse status(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId){
        return ok("거래 상태 조회 성공",service.status(id(jwt),requestId));}
    @PatchMapping("/requests/{requestId}/receipt") public ApiResponse receipt(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId){
        return ok("수령 확인 및 거래 완료 처리되었습니다.",service.receipt(id(jwt),requestId));}
    @PatchMapping("/requests/{requestId}/food-payment/confirm") public ApiResponse payment(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId){
        return ok("음식값 입금 확인이 완료되었습니다.",service.confirmFoodPayment(id(jwt),requestId));}
    @PostMapping("/requests/{requestId}/cancellation") public ApiResponse cancel(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId,@Valid @RequestBody(required=false) Cancel in){
        return ok("취소 요청이 처리되었습니다.",service.cancel(id(jwt),requestId,in));}
    @PatchMapping("/requests/{requestId}/cancellation") public ApiResponse decide(@AuthenticationPrincipal Jwt jwt,@PathVariable Long requestId,@Valid @RequestBody CancelDecision in){
        return ok(in.agree()?"취소에 동의했습니다.":"취소 요청을 거절했습니다.",service.cancellationDecision(id(jwt),requestId,in));}
    @GetMapping("/requests/my") public ApiResponse my(@AuthenticationPrincipal Jwt jwt,@RequestParam(required=false) Role role,
        @RequestParam(required=false) View view,@RequestParam(required=false) Status status,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){
        return ok("내 거래 목록 조회에 성공했습니다.",service.my(id(jwt),role,view,status,page,size));}
    @PostMapping("/reports") @ResponseStatus(HttpStatus.CREATED) public ApiResponse report(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody ReportInput in){
        return ok("신고가 접수되었습니다.",service.report(id(jwt),in));}
}
