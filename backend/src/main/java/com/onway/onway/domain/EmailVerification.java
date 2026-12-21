package com.onway.onway.domain;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="email_verifications")
public class EmailVerification {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(nullable=false,unique=true,length=254) public String email;
    @Column(nullable=false,length=100) public String codeHash;
    @Column(nullable=false) public Instant createdAt;
    @Column(nullable=false) public Instant expiresAt;
    public Instant verifiedAt;
    public Instant consumedAt;
    @Column(length=64) public String verificationTokenHash;
    @Column(nullable=false) public int attempts;
}
