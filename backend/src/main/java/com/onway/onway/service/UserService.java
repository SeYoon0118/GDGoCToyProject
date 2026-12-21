package com.onway.onway.service;

import com.onway.onway.common.*;
import com.onway.onway.common.Types.*;
import com.onway.onway.controller.Requests.*;
import com.onway.onway.domain.User;
import com.onway.onway.domain.DeliveryRequest;
import com.onway.onway.repository.*;

import org.hibernate.Hibernate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.PageRequest;

import java.util.Map;

import static com.onway.onway.common.ApiResponse.data;

@Service
public class UserService {

    private final UserRepository users;
    private final PointRepository points;
    private final PasswordEncoder encoder;
    private final DeliveryRepository deliveries;

    public UserService(
            UserRepository users,
            PointRepository points,
            PasswordEncoder encoder,
            DeliveryRepository deliveries
    ) {
        this.users = users;
        this.points = points;
        this.encoder = encoder;
        this.deliveries = deliveries;
    }

    // 사용자 조회
    public User get(Long id) {
        return users.findById(id)
                .map(u -> Hibernate.unproxy(u, User.class))
                .orElseThrow(() ->
                        ApiException.notFound(
                                "사용자 정보를 찾을 수 없습니다."));
    }

    // 사용자 조회 및 DB 잠금
    public User lock(Long id) {
        return users.lockById(id)
                .map(u -> Hibernate.unproxy(u, User.class))
                .orElseThrow(() ->
                        ApiException.notFound(
                                "사용자 정보를 찾을 수 없습니다."));
    }

    // 내 정보 조회
    @Transactional(readOnly = true)
    public Map<String, Object> me(Long id) {
        return AuthService.profile(get(id));
    }

    // 닉네임 변경
    @Transactional
    public Map<String, Object> nickname(Long id, Nickname input) {
        User u = lock(id);

        if (users.existsByNicknameAndIdNot(input.nickname(), id)) {
            throw ApiException.conflict(
                    "이미 사용 중인 닉네임입니다.");
        }

        u.nickname = input.nickname();

        return data("nickname", u.nickname);
    }

    // 캠퍼스 변경
    @Transactional
    public Map<String, Object> campus(Long id, CampusChange input) {
        User u = lock(id);

        u.defaultCampus = Campus.parse(input.defaultCampus());

        return data("campus", u.defaultCampus.label);
    }

    // 비밀번호 변경
    @Transactional
    public void password(Long id, PasswordChange in) {
        User u = lock(id);

        AuthService.validatePassword(in.newPassword());

        if (in.currentPassword()
                .getBytes(java.nio.charset.StandardCharsets.UTF_8)
                .length > 72
                || !encoder.matches(
                in.currentPassword(), u.passwordHash)) {

            throw ApiException.bad(
                    "현재 비밀번호가 올바르지 않습니다.");
        }

        u.passwordHash = encoder.encode(in.newPassword());

        // 기존 JWT 무효화
        u.tokenVersion++;
    }

    // 포인트 잔액 조회
    @Transactional(readOnly = true)
    public Map<String, Object> balance(Long id) {
        User u = get(id);

        return data(
                "availablePoints", u.availablePoints,
                "reservedPoints", u.reservedPoints
        );
    }

    // 페이지 조회 조건 검사
    public static PageRequest page(int page, int size) {

        if (page < 0 || size < 1 || size > 100 || page > 100000) {
            throw ApiException.bad(
                    "페이지 조회 조건을 확인해주세요.");
        }

        return PageRequest.of(page, size);
    }

    // 포인트 거래 내역 조회
    @Transactional(readOnly = true)
    public Map<String, Object> history(
            Long id,
            PointType type,
            int page,
            int size
    ) {

        var pagination = page(page, size);

        var list = type == null
                ? points.findByUserIdOrderByCreatedAtDescIdDesc(
                id, pagination)
                : points.findByUserIdAndTypeOrderByCreatedAtDescIdDesc(
                id, type, pagination);

        return data("histories", list.stream().map(p -> {

            // 관련 배달 요청의 메뉴명 조회
            String menuName = p.requestId == null
                    ? null
                    : deliveries.findById(p.requestId)
                    .map(r -> Hibernate.unproxy(
                            r, DeliveryRequest.class).menuName)
                    .orElse(null);

            return data(
                    "pointId", p.id,
                    "requestId", p.requestId,
                    "menuName", menuName,
                    "type", p.type,
                    "amount", p.amount,
                    "createdAt", TimeConfig.kst(p.createdAt)
            );

        }).toList());
    }
}