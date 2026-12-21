package com.onway.onway.common;

import java.util.Arrays;

public final class Types {
    private Types() {}
    public enum Campus {
        SUJEONG("수정"), UNJEONG("운정그린");
        public final String label;
        Campus(String label) { this.label = label; }
        public static Campus parse(String value) {
            return Arrays.stream(values()).filter(c -> c.label.equals(value) || c.name().equals(value))
                .findFirst().orElseThrow(() -> ApiException.bad("올바른 캠퍼스를 선택해주세요."));
        }
    }
    public enum MenuCategory { COFFEE, MEAL, SNACK, ETC }
    public enum Status { REQUESTED, ACCEPTED, PICKED_UP, DELIVERY_REQUESTED, COMPLETED, CANCELED }
    public enum PaymentStatus { NOT_STARTED, PENDING, COMPLETED }
    public enum CancellationStatus { NONE, REQUESTED, AGREED }
    public enum Role { REQUESTER, COURIER }
    public enum View { ACTIVE, HISTORY }
    public enum PointType { SIGNUP_BONUS, HOLD, REWARD, REFUND }
    public enum ReportReason { NO_SHOW, WRONG_OR_MISSING_FOOD, FOOD_PAYMENT_NOT_SENT, INAPPROPRIATE_REQUEST, OTHER }
}
