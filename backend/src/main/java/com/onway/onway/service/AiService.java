package com.onway.onway.service;

import com.onway.onway.common.Types.Campus;
import com.onway.onway.controller.Requests.AiInput;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.client.BufferingClientHttpRequestFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.*;

import static com.onway.onway.common.ApiResponse.data;

@Service
public class AiService {

    private static final Logger log =
            LoggerFactory.getLogger(AiService.class);

    private final RestClient client;
    private final String url;

    public AiService(@Value("${onway.ai.url:}") String url) {
        this.url = url.trim();

        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();

        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(40));

        this.client = RestClient.builder()
                .requestFactory(
                        new BufferingClientHttpRequestFactory(factory)
                )
                .build();
    }

    public Map<String, Object> parse(AiInput in) {

        Campus campus = Campus.parse(in.campus());

        if (url.isBlank()) {
            log.warn("AI server URL is not configured");
            return fallback();
        }

        try {
            var response = client.post()
                    .uri(url.replaceAll("/+$", "") + "/ai/parse-request")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(data(
                            "text", in.text(),
                            "campus", campus.label
                    ))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (response == null
                    || !Set.of("ok", "fallback").contains(response.get("status"))
                    || !(response.get("items") instanceof List<?>)
                    || !(response.get("place") instanceof Map<?, ?>)
                    || !(response.get("missing") instanceof List<?>)
                    || !(response.get("warnings") instanceof List<?>)
                    || !response.containsKey("category")
                    || !response.containsKey("store")
                    || !response.containsKey("arrival_time")) {

                log.warn("AI server response schema is invalid");
                return fallback();
            }

            log.info("AI server response status: {}", response.get("status"));

            return data(
                    "status", response.get("status"),
                    "category", response.get("category"),
                    "items", response.get("items"),
                    "store", response.get("store"),
                    "place", response.get("place"),
                    "arrival_time", response.get("arrival_time"),
                    "missing", response.get("missing"),
                    "warnings", response.get("warnings")
            );

        } catch (RestClientResponseException e) {

            log.warn("AI server HTTP error: {}", e.getStatusCode());

            return fallback();

        } catch (Exception e) {

            log.warn("AI server request failed: {}",
                    e.getClass().getSimpleName());

            return fallback();
        }
    }

    private Map<String, Object> fallback() {

        return data(
                "status", "fallback",
                "category", null,
                "items", List.of(),
                "store", null,
                "place", data(
                        "building", null,
                        "building_raw", null,
                        "room", null
                ),
                "arrival_time", null,
                "missing", List.of("menu", "store", "place", "time"),
                "warnings", List.of()
        );
    }
}