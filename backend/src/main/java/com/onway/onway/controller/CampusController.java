package com.onway.onway.controller;
import com.onway.onway.common.ApiResponse;
import com.onway.onway.service.CampusService;
import org.springframework.web.bind.annotation.*;
import static com.onway.onway.common.ApiResponse.*;
@RestController @RequestMapping("/api")
public class CampusController {
    private final CampusService campuses;
    public CampusController(CampusService campuses){this.campuses=campuses;}
    @GetMapping("/campuses/{campus}/buildings") public ApiResponse list(@PathVariable String campus){return ok("건물 목록 조회에 성공했습니다.",campuses.list(campus));}
    @GetMapping("/health") public ApiResponse health(){return ok("서버 실행 중",data("status","UP"));}
}
