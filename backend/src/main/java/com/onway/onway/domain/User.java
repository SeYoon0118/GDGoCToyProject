package com.onway.onway.domain;
import jakarta.persistence.*;
import com.onway.onway.common.Types.Campus;

@Entity @Table(name="users")
public class User {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(nullable=false, unique=true, length=254) public String email;
    @Column(nullable=false, length=100) public String passwordHash;
    @Column(nullable=false, unique=true, length=10) public String nickname;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) public Campus defaultCampus;
    @Column(nullable=false) public int availablePoints;
    @Column(nullable=false) public int reservedPoints;
    @Column(nullable=false) public long tokenVersion;
}
