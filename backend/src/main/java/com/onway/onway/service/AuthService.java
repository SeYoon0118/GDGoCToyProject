package com.onway.onway.service;

import com.onway.onway.common.*;
import com.onway.onway.common.Types.*;
import com.onway.onway.controller.Requests.*;
import com.onway.onway.domain.*;
import com.onway.onway.repository.*;
import com.onway.onway.security.TokenService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.*;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import static com.onway.onway.common.ApiResponse.data;
import static com.onway.onway.common.ApiException.require;

@Service
public class AuthService {
    private final UserRepository users;
    private final VerificationRepository verifications;
    private final PointRepository points;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final ObjectProvider<JavaMailSender> mail;
    private final Clock clock;
    private final String domain, from;
    private final SecureRandom random=new SecureRandom();
    public AuthService(UserRepository users,VerificationRepository verifications,PointRepository points,PasswordEncoder encoder,
                       TokenService tokens,ObjectProvider<JavaMailSender> mail,Clock clock,
                       @Value("${onway.school-domain}") String domain,@Value("${onway.mail.from:}") String from){
        this.users=users;this.verifications=verifications;this.points=points;this.encoder=encoder;
        this.tokens=tokens;this.mail=mail;this.clock=clock;this.domain=domain;this.from=from;
    }
    private String normalize(String email){return email.trim().toLowerCase(Locale.ROOT);}
    private String schoolEmail(String email){
        email=normalize(email);
        require(email.endsWith("@"+domain.toLowerCase(Locale.ROOT)),"학교 이메일만 사용할 수 있습니다.");
        return email;
    }
    static void validatePassword(String password) {
        require(
                password.length() >= 8
                        && password.getBytes(StandardCharsets.UTF_8).length <= 72
                        && password.matches(".*[a-zA-Z].*")
                        && password.matches(".*[0-9].*"),
                "비밀번호는 영문과 숫자를 포함하여 8자 이상이어야 합니다."
        );
    }
    private static String hash(String value){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    @Transactional
    public void send(Email input){
        String email=schoolEmail(input.email());Instant now=clock.instant();
        if(users.existsByEmail(email)) throw ApiException.conflict("이미 가입된 이메일입니다.");
        EmailVerification v=verifications.lockByEmail(email).orElseGet(EmailVerification::new);
        if(v.createdAt!=null && now.isBefore(v.createdAt.plusSeconds(60)))
            throw new ApiException(org.springframework.http.HttpStatus.TOO_MANY_REQUESTS,"잠시 후 다시 시도해주세요.");
        var sender=mail.getIfAvailable();
        if(sender==null || from.isBlank()) throw new ApiException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"이메일 발송 설정이 필요합니다.");
        String code=String.format(Locale.ROOT,"%06d",random.nextInt(1_000_000));
        v.email=email;v.codeHash=encoder.encode(code);v.createdAt=now;v.expiresAt=now.plusSeconds(300);
        v.verifiedAt=null;v.consumedAt=null;v.verificationTokenHash=null;v.attempts=0;
        verifications.saveAndFlush(v);
        SimpleMailMessage message=new SimpleMailMessage();
        message.setFrom(from);message.setTo(email);message.setSubject("[오는길에] 이메일 인증번호");
        message.setText("인증번호: "+code+"\n5분 이내에 입력해주세요.");
        try{sender.send(message);}catch(MailException e){throw new ApiException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"인증번호 발송에 실패했습니다.");}
    }
    @Transactional(noRollbackFor=ApiException.class)
    public Map<String,Object> verify(Verify input){
        String email=schoolEmail(input.email());Instant now=clock.instant();
        var v=verifications.lockByEmail(email).orElseThrow(()->ApiException.bad("인증번호를 먼저 요청해주세요."));
        require(v.consumedAt==null && v.verifiedAt==null,"이미 사용된 인증번호입니다. 다시 요청해주세요.");
        require(now.isBefore(v.expiresAt),"인증번호 유효시간이 만료되었습니다. 다시 요청해주세요.");
        require(v.attempts<5,"인증 시도 횟수를 초과했습니다. 다시 요청해주세요.");
        v.attempts++;
        require(encoder.matches(input.verificationCode(),v.codeHash),"인증번호가 올바르지 않습니다.");
        byte[] bytes=new byte[32];random.nextBytes(bytes);
        String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        v.verifiedAt=now;v.verificationTokenHash=hash(token);
        return data("verified",true,"verificationToken",token,"expiresIn",600);
    }
    @Transactional
    public Map<String,Object> signup(Signup input){
        String email=schoolEmail(input.email());Instant now=clock.instant();
        validatePassword(input.password());
        Campus campus=Campus.parse(input.defaultCampus());
        var v=verifications.lockByEmail(email).orElseThrow(()->ApiException.bad("이메일 인증을 먼저 완료해주세요."));
        require(v.verifiedAt!=null && v.consumedAt==null && now.isBefore(v.verifiedAt.plusSeconds(600))
            && v.verificationTokenHash!=null && MessageDigest.isEqual(v.verificationTokenHash.getBytes(StandardCharsets.UTF_8),hash(input.verificationToken()).getBytes(StandardCharsets.UTF_8)),"이메일 인증을 먼저 완료해주세요.");
        if(users.existsByEmail(email)) throw ApiException.conflict("이미 가입된 이메일입니다.");
        if(users.existsByNickname(input.nickname())) throw ApiException.conflict("이미 사용 중인 닉네임입니다.");
        var u=new User();u.email=email;u.passwordHash=encoder.encode(input.password());u.nickname=input.nickname();
        u.defaultCampus=campus;u.availablePoints=3000;u.reservedPoints=0;
        users.saveAndFlush(u);
        var p=new PointTransaction();p.userId=u.id;p.type=PointType.SIGNUP_BONUS;p.amount=3000;p.createdAt=now;points.save(p);
        v.consumedAt=now;v.verificationTokenHash=null;
        var result=profile(u);result.put("accessToken",tokens.issue(u));result.put("tokenType","Bearer");result.put("expiresIn",TokenService.EXPIRES_IN);
        return result;
    }
    @Transactional(readOnly=true)
    public Map<String,Object> login(Login input){
        User u=users.findByEmail(normalize(input.email())).orElse(null);
        if(u==null || input.password().getBytes(StandardCharsets.UTF_8).length>72 || !encoder.matches(input.password(),u.passwordHash))
            throw ApiException.unauthorized("이메일 또는 비밀번호가 올바르지 않습니다.");
        return data("accessToken",tokens.issue(u),"tokenType","Bearer","expiresIn",TokenService.EXPIRES_IN,"user",profile(u));
    }
    public static Map<String,Object> profile(User u){return data("userId",u.id,"email",u.email,"nickname",u.nickname,
        "defaultCampus",u.defaultCampus.label,"availablePoints",u.availablePoints,"reservedPoints",u.reservedPoints);}
}
