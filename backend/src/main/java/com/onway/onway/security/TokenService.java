package com.onway.onway.security;
import com.onway.onway.domain.User;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.stereotype.Service;
import java.time.Clock;
@Service
public class TokenService {
    public static final int EXPIRES_IN=86400;
    private final JwtEncoder encoder;
    private final Clock clock;
    public TokenService(JwtEncoder encoder,Clock clock){this.encoder=encoder;this.clock=clock;}
    public String issue(User user){
        var now=clock.instant();
        var claims=JwtClaimsSet.builder().issuer("onway").subject(user.id.toString()).issuedAt(now)
            .expiresAt(now.plusSeconds(EXPIRES_IN)).claim("ver",user.tokenVersion).build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims)).getTokenValue();
    }
}
