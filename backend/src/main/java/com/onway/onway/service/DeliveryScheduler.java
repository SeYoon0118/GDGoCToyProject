package com.onway.onway.service;
import com.onway.onway.common.Types.*;
import com.onway.onway.repository.DeliveryRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.Component;
import org.springframework.data.domain.PageRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.time.Clock;

@Configuration @EnableScheduling
class SchedulingConfig {}
@Component @ConditionalOnProperty(name="onway.scheduler.enabled",havingValue="true",matchIfMissing=true)
public class DeliveryScheduler {
    private static final Logger log=LoggerFactory.getLogger(DeliveryScheduler.class);
    private final DeliveryRepository repo;private final DeliveryService service;private final Clock clock;
    public DeliveryScheduler(DeliveryRepository repo,DeliveryService service,Clock clock){this.repo=repo;this.service=service;this.clock=clock;}
    @Scheduled(fixedDelay=30000,initialDelay=10000)
    public void process(){
        var now=clock.instant();
        for(Long id:repo.expired(Status.REQUESTED,now,PageRequest.of(0,100))){
            try{service.expire(id);}catch(RuntimeException e){log.error("자동 취소 처리 실패: requestId={} {}",id,e.getClass().getSimpleName());}
        }
        for(Long id:repo.autoCompletable(Status.DELIVERY_REQUESTED,now.minusSeconds(1800),ReportReason.NO_SHOW,PageRequest.of(0,100))){
            try{service.autoComplete(id);}catch(RuntimeException e){log.error("자동 완료 처리 실패: requestId={} {}",id,e.getClass().getSimpleName());}
        }
    }
}
