package com.onway.onway.controller;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import com.onway.onway.common.Types.*;
public final class Requests {
    private Requests(){}
    public record Email(@NotBlank @jakarta.validation.constraints.Email @Size(max=254) String email){}
    public record Verify(@NotBlank  @Size(max=254) String email,@NotBlank @Pattern(regexp="[0-9]{6}") String verificationCode){}
    public record Signup(@NotBlank @jakarta.validation.constraints.Email @Size(max=254) String email,@NotBlank @Size(min=8,max=72) String password,
       @NotBlank @Pattern(regexp="[가-힣a-zA-Z0-9]{2,10}") String nickname,@NotBlank String defaultCampus,
       @NotBlank @Size(max=128) String verificationToken){}
    public record Login(@NotBlank @jakarta.validation.constraints.Email @Size(max=254) String email,@NotBlank @Size(max=72) String password){}
    public record Nickname(@NotBlank @Pattern(regexp="[가-힣a-zA-Z0-9]{2,10}") String nickname){}
    public record CampusChange(@NotBlank String defaultCampus){}
    public record PasswordChange(@NotBlank @Size(max=72) String currentPassword,@NotBlank @Size(min=8,max=72) String newPassword){}
    public record CreateDelivery(@NotBlank @Size(max=100) String requestTitle,@NotNull MenuCategory menuCategory,
         @NotBlank @Size(max=200) String menuName,@NotBlank @Size(max=100) String storeName,@Size(max=1000) String requestMemo,
         @NotNull @Min(1) @Max(20000) Integer foodPrice,@NotBlank String deliveryCampus,@Positive Long deliveryBuildingId,
         @Size(max=100) String deliveryCustomPlace,@Size(max=200) String deliveryDetail,
         @NotNull OffsetDateTime desiredArrivalAt,@NotNull @Min(300) Integer rewardPoints){}
    public record Accept(@NotBlank @Size(max=120) @Pattern(regexp="(?=.*[0-9])[가-힣a-zA-Z0-9() ._\\-]+") String courierAccountNumber){}
    public record Pickup(@NotNull @Min(0) Integer actualFoodPrice){}
    public record Cancel(@Size(max=500) String reason){}
    public record CancelDecision(@NotNull Boolean agree){}
    public record ReportInput(@NotNull @Positive Long requestId,@NotNull ReportReason reason,@Size(max=1000) String detail){}
    public record AiInput(@NotBlank @Size(max=200) String text,@NotBlank String campus){}
}
