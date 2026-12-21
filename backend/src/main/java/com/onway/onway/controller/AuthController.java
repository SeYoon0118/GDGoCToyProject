package com.onway.onway.controller;
import com.onway.onway.common.ApiResponse;
import com.onway.onway.service.AuthService;
import com.onway.onway.controller.Requests.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import static com.onway.onway.common.ApiResponse.ok;
@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    public AuthController(AuthService auth){this.auth=auth;}
    @PostMapping("/email/send") public ApiResponse send(@Valid @RequestBody Email in){auth.send(in);return ok("인증번호를 발송했습니다.",null);}
    @PostMapping("/email/verify") public ApiResponse verify(@Valid @RequestBody Verify in){return ok("이메일 인증이 완료되었습니다.",auth.verify(in));}
    @PostMapping("/signup") @ResponseStatus(HttpStatus.CREATED) public ApiResponse signup(@Valid @RequestBody Signup in){return ok("회원가입이 완료되었습니다.",auth.signup(in));}
    @PostMapping("/login") public ApiResponse login(@Valid @RequestBody Login in){return ok("로그인에 성공했습니다.",auth.login(in));}
}
