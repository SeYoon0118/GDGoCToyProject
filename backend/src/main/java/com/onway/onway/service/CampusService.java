package com.onway.onway.service;
import com.onway.onway.common.*;
import com.onway.onway.common.Types.Campus;
import com.onway.onway.domain.Building;
import com.onway.onway.repository.BuildingRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import static com.onway.onway.common.ApiResponse.data;
@Service
public class CampusService {
    private final BuildingRepository buildings;
    public CampusService(BuildingRepository buildings){this.buildings=buildings;}
    public Building validate(Campus campus,Long id){
        Building b=buildings.findById(id).orElseThrow(()->ApiException.notFound("해당 건물을 찾을 수 없습니다."));
        if(b.campus!=campus)throw ApiException.bad("선택한 캠퍼스의 건물이 아닙니다.");
        return b;
    }
    @Transactional(readOnly=true)
    public Map<String,Object> list(String campus){
        return data("buildings",buildings.findByCampusOrderByIdAsc(Campus.parse(campus)).stream().map(b->data("buildingId",b.id,"buildingName",b.buildingName)).toList());
    }
    // 첨부된 campus_buildings.json과 같은 순서. 기존 행/ID를 변경하지 않는다.
    @Bean ApplicationRunner seedBuildings(){
        return args->{
            seed(Campus.SUJEONG,List.of("수정관","성신관","난향관","학생회관","프라임관","조형1관","조형2관","음악관","과학관"));
            seed(Campus.UNJEONG,List.of("A동","B동","C동","P동","대강당"));
        };
    }
    private void seed(Campus campus,List<String> names){
        for(String name:names) if(buildings.findByCampusAndBuildingName(campus,name).isEmpty()){
            var b=new Building();b.campus=campus;b.buildingName=name;buildings.save(b);
        }
    }
}
