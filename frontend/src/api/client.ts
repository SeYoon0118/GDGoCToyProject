import { authActions, getAccessToken } from '../store/authStore';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config';

// 서버 공통 응답 모양 (명세 1-1 형식)
type Envelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

// 서버가 실패를 돌려줬을 때 던지는 오류
// 화면에서는 e.message 를 그대로 토스트·오류 문구로 보여 주면 돼요 (서버 메시지가 한국어)
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type Options = {
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  auth?: boolean; // 토큰 붙이기 (기본 true, 로그인·회원가입은 false)
  timeoutMs?: number; // 이 요청만 시간 제한을 바꿀 때 (예: AI 분석은 오래 걸려요)
};

// 모든 API 호출이 거치는 함수
// - 주소 앞에 서버 주소를 붙이고
// - 로그인 토큰을 Authorization 헤더에 넣고
// - { success, message, data } 에서 data 만 꺼내 돌려줘요
// - 401(토큰 만료)이면 자동으로 로그아웃
export async function request<T>(method: Method, path: string, options: Options = {}): Promise<T> {
  const { body, query, auth = true, timeoutMs = REQUEST_TIMEOUT_MS } = options;

  // 쿼리 문자열 (?campus=수정&buildingId=1)
  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&')
    : '';
  const url = `${API_BASE_URL}${path}${qs ? `?${qs}` : ''}`;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  // 시간 초과 처리
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('서버에 연결할 수 없어요. 인터넷 연결이나 서버 주소를 확인해 주세요.', 0);
  } finally {
    clearTimeout(timer);
  }

  // 응답 본문 읽기 (비어 있거나 JSON이 아닐 수도 있음)
  let json: Envelope<T> | null = null;
  try {
    json = (await res.json()) as Envelope<T>;
  } catch {
    json = null;
  }

  if (res.status === 401 && auth) {
    authActions.logout(); // 토큰 만료·잘못됨 → 로그인 화면으로
    throw new ApiError(json?.message ?? '로그인이 필요해요.', 401);
  }

  // { success, message, data } 로 감싸지 않고 그대로 온 응답 (예: 백엔드가 AI 응답을 그대로 넘겨줄 때)
  if (res.ok && json && typeof json === 'object' && !('success' in json)) {
    return json as unknown as T;
  }

  if (!res.ok || !json || json.success === false) {
    throw new ApiError(json?.message ?? `요청에 실패했어요. (${res.status})`, res.status);
  }

  return json.data;
}
