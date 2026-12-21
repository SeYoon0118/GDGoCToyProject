package com.onway.onway.common;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.HttpRequestMethodNotSupportedException;

@RestControllerAdvice
public class ApiErrors {
    private static final Logger log = LoggerFactory.getLogger(ApiErrors.class);
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiResponse> expected(ApiException e) {
        return ResponseEntity.status(e.status).body(ApiResponse.fail(e.getMessage()));
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse> invalid(MethodArgumentNotValidException e) {
        var error=e.getBindingResult().getFieldError();
        return ResponseEntity.badRequest().body(ApiResponse.fail(error==null?"입력값을 확인해주세요.":error.getField()+": "+error.getDefaultMessage()));
    }
    @ExceptionHandler({HttpMessageNotReadableException.class, MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ApiResponse> malformed(Exception e) {
        return ResponseEntity.badRequest().body(ApiResponse.fail("입력값 또는 요청 형식을 확인해주세요."));
    }
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse> duplicate(DataIntegrityViolationException e) {
        return ResponseEntity.status(409).body(ApiResponse.fail("이미 등록되었거나 데이터가 충돌했습니다."));
    }
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiResponse> missing(Exception e) {
        return ResponseEntity.status(404).body(ApiResponse.fail("API를 찾을 수 없습니다."));
    }
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse> method(Exception e) {
        return ResponseEntity.status(405).body(ApiResponse.fail("지원하지 않는 HTTP Method입니다."));
    }
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse> unexpected(Exception e) {
        log.error("API 처리 오류: {}", e.getClass().getSimpleName());
        return ResponseEntity.status(500).body(ApiResponse.fail("서버 오류가 발생했습니다."));
    }
}
