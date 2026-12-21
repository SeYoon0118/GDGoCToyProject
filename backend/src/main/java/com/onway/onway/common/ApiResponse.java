package com.onway.onway.common;
import java.util.LinkedHashMap;
import java.util.Map;

public record ApiResponse(boolean success, String message, Object data) {
    public static ApiResponse ok(String message, Object data) { return new ApiResponse(true, message, data); }
    public static ApiResponse fail(String message) { return new ApiResponse(false, message, null); }
    // Map.of는 null을 허용하지 않으므로 응답의 nullable 필드에 사용.
    public static Map<String, Object> data(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int i=0;i<values.length;i+=2) result.put((String) values[i], values[i+1]);
        return result;
    }
}
