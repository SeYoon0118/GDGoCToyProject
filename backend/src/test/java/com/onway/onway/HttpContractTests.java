package com.onway.onway;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import java.net.URI;
import java.net.http.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class HttpContractTests {
    @LocalServerPort int port;
    private HttpResponse<String> get(String path)throws Exception{
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+path)).GET().build(),HttpResponse.BodyHandlers.ofString());
    }
    @Test void publicCampusAndUnauthorizedRequests() throws Exception {
        var health=get("/api/health");assertEquals(200,health.statusCode());assertTrue(health.body().contains("UP"));
        var buildings=get("/api/campuses/SUJEONG/buildings");assertEquals(200,buildings.statusCode());assertTrue(buildings.body().contains("buildingId"));
        var unauthorized=get("/api/users/me");assertEquals(401,unauthorized.statusCode());assertTrue(unauthorized.body().contains("\"success\":false"));
    }
}
