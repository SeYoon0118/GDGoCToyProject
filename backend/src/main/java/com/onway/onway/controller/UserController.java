package com.onway.onway.controller;
import com.onway.onway.common.ApiResponse;
import com.onway.onway.common.Types.PointType;
import com.onway.onway.controller.Requests.*;
import com.onway.onway.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import static com.onway.onway.common.ApiResponse.ok;
@RestController @RequestMapping("/api")
public class UserController {
    private final UserService service;
    public UserController(UserService service){this.service=service;}
    static Long id(Jwt jwt){return Long.valueOf(jwt.getSubject());}
    @GetMapping("/users/me") public ApiResponse me(@AuthenticationPrincipal Jwt jwt){return ok("내 정보 조회에 성공했습니다.",service.me(id(jwt)));}
    @PatchMapping("/users/me/nickname") public ApiResponse nickname(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody Nickname in){return ok("닉네임이 변경되었습니다.",service.nickname(id(jwt),in));}
    @PatchMapping("/users/me/campus") public ApiResponse campus(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody CampusChange in){return ok("캠퍼스가 변경되었습니다.",service.campus(id(jwt),in));}
    @PatchMapping("/users/me/password") public ApiResponse password(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody PasswordChange in){service.password(id(jwt),in);return ok("비밀번호가 변경되었습니다. 다시 로그인해주세요.",null);}
    @GetMapping("/points/balance") public ApiResponse balance(@AuthenticationPrincipal Jwt jwt){return ok("포인트 잔액 조회에 성공했습니다.",service.balance(id(jwt)));}
    @GetMapping("/points/history") public ApiResponse history(@AuthenticationPrincipal Jwt jwt,@RequestParam(required=false) PointType type,
        @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return ok("포인트 내역 조회에 성공했습니다.",service.history(id(jwt),type,page,size));}
}
