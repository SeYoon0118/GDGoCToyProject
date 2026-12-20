import { useEffect, useSyncExternalStore } from 'react';
import { USE_MOCK } from '../api/config';
import { api } from '../api/endpoints';
import { BuildingDto } from '../api/types';
import { BUILDINGS } from '../data/campus';
import { Campus } from '../types/request';

// 캠퍼스 건물 목록 (API 9)
// - 서버 모드: 처음 필요할 때 한 번 받아서 기억 (요청 등록 때 buildingId 로 바꾸려고)
// - 목데이터 모드 / 아직 못 받았을 때: data/campus.ts 의 고정 목록

const cache: Partial<Record<Campus, BuildingDto[]>> = {};
const loading: Partial<Record<Campus, Promise<BuildingDto[]>>> = {};
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function ensureBuildings(campus: Campus): Promise<BuildingDto[]> {
  if (USE_MOCK) return Promise.resolve([]);
  if (cache[campus]) return Promise.resolve(cache[campus]!);
  loading[campus] ??= api
    .buildings(campus)
    .then((res) => {
      cache[campus] = res.buildings;
      version += 1;
      listeners.forEach((l) => l());
      return res.buildings;
    })
    .finally(() => {
      delete loading[campus];
    });
  return loading[campus]!;
}

// 화면에서: 건물 이름 목록
export function useBuildingNames(campus: Campus): string[] {
  useSyncExternalStore(subscribe, () => version);
  useEffect(() => {
    ensureBuildings(campus).catch(() => {});
  }, [campus]);
  return getBuildingNames(campus);
}

export const getBuildingNames = (campus: Campus) =>
  cache[campus]?.length ? cache[campus]!.map((b) => b.buildingName) : BUILDINGS[campus];

// 건물 이름 → buildingId (목록에 없으면 null → 직접 입력 장소로 보냄)
export async function findBuildingId(campus: Campus, name: string): Promise<number | null> {
  const list = await ensureBuildings(campus);
  return list.find((b) => b.buildingName === name)?.buildingId ?? null;
}
