package com.onway.onway.controller;
import com.onway.onway.common.ApiResponse;
import com.onway.onway.controller.Requests.AiInput;
import com.onway.onway.service.AiService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import static com.onway.onway.common.ApiResponse.ok;
@RestController @RequestMapping("/api/ai")
public class AiController {
    private final AiService service;
    public AiController(AiService service){this.service=service;}
    @PostMapping("/parse-request") public ApiResponse parse(@Valid @RequestBody AiInput input){
        var result=service.parse(input);
        return ok("fallback".equals(result.get("status"))?"자동 입력에 실패했습니다. 직접 입력해주세요.":"요청 문장 분석이 완료되었습니다.",result);
    }
}
