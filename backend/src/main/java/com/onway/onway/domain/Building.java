package com.onway.onway.domain;
import jakarta.persistence.*;
import com.onway.onway.common.Types.Campus;
@Entity @Table(name="campus_buildings",uniqueConstraints=@UniqueConstraint(columnNames={"campus","building_name"}))
public class Building {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) public Campus campus;
    @Column(name="building_name",nullable=false,length=100) public String buildingName;
}
