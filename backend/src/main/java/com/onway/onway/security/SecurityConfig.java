package com.onway.onway.security;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.onway.onway.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Arrays;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

@Configuration
public class SecurityConfig {
    @Bean PasswordEncoder passwordEncoder(){ return new BCryptPasswordEncoder(); }
    @Bean SecretKey jwtKey(@Value("${onway.jwt.secret}") String secret){
        if(secret.getBytes(StandardCharsets.UTF_8).length<32 || secret.startsWith("REPLACE_"))
            throw new IllegalStateException("JWT_SECRET 또는 onway.jwt.secret에 32바이트 이상의 임의 비밀키를 설정하세요.");
        return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8),"HmacSHA256");
    }
    @Bean JwtEncoder jwtEncoder(SecretKey key){return new NimbusJwtEncoder(new ImmutableSecret<>(key));}
    @Bean JwtDecoder jwtDecoder(SecretKey key, UserRepository users) {
        NimbusJwtDecoder decoder=NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        OAuth2TokenValidator<Jwt> userValidator=jwt -> {
            try {
                Long id=Long.valueOf(jwt.getSubject());
                Number version=jwt.getClaim("ver");
                if(version!=null && users.findById(id).filter(u->u.tokenVersion==version.longValue()).isPresent())
                    return OAuth2TokenValidatorResult.success();
            } catch (NumberFormatException | ClassCastException ignored) {}
            return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token","Invalid user or token version",null));
        };
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer("onway"),userValidator));
        return decoder;
    }
    @Bean SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http.csrf(csrf->csrf.disable()).cors(cors->{})
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a->a.requestMatchers(HttpMethod.POST,"/api/auth/email/send","/api/auth/email/verify","/api/auth/signup","/api/auth/login").permitAll()
                .requestMatchers(HttpMethod.GET,"/api/campuses/*/buildings","/api/health").permitAll()
                .anyRequest().authenticated())
            .exceptionHandling(e->e.authenticationEntryPoint((req,res,ex)->error(res,401,"로그인이 필요합니다."))
                .accessDeniedHandler((req,res,ex)->error(res,403,"접근 권한이 없습니다.")))
            .oauth2ResourceServer(o->o.jwt(j->{}).authenticationEntryPoint((req,res,ex)->error(res,401,"유효한 인증 토큰이 필요합니다.")))
            .build();
    }
    @Bean CorsConfigurationSource corsConfigurationSource(@Value("${onway.cors.origins:}") String origins){
        CorsConfiguration c=new CorsConfiguration();
        c.setAllowedOrigins(Arrays.stream(origins.split(",")).map(String::trim).filter(s->!s.isEmpty()).toList());
        c.setAllowedMethods(List.of("GET","POST","PATCH","OPTIONS"));
        c.setAllowedHeaders(List.of("Authorization","Content-Type"));
        c.setAllowCredentials(false);
        UrlBasedCorsConfigurationSource source=new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**",c);
        return source;
    }
    private static void error(HttpServletResponse res,int code,String message) throws IOException {
        res.setStatus(code); res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"success\":false,\"message\":\""+message+"\",\"data\":null}");
    }
}
