package com.onway.onway.common;
import java.time.*;
import org.springframework.context.annotation.*;
@Configuration
public class TimeConfig {
    public static final ZoneId KST = ZoneId.of("Asia/Seoul");
    @Bean Clock clock() { return Clock.systemUTC(); }
    public static OffsetDateTime kst(Instant instant) { return instant==null ? null : instant.atZone(KST).toOffsetDateTime(); }
}
