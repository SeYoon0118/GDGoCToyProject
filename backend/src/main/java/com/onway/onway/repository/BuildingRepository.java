package com.onway.onway.repository;
import com.onway.onway.domain.Building;
import com.onway.onway.common.Types.Campus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface BuildingRepository extends JpaRepository<Building,Long> {
    List<Building> findByCampusOrderByIdAsc(Campus campus);
    Optional<Building> findByCampusAndBuildingName(Campus campus, String buildingName);
}
