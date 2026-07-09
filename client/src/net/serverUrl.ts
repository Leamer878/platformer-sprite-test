/**
 * 접속할 Colyseus 서버의 주소를 상황에 맞게 자동으로 결정합니다.
 *
 * 우선순위:
 *  1) .env 파일에 VITE_SERVER_URL 을 직접 지정한 경우 → 그 값을 사용
 *     (4단계 배포에서 서버가 클라이언트와 다른 주소일 때 사용)
 *  2) 로컬 개발(localhost) → ws://localhost:2567 (Colyseus 개발 서버)
 *  3) 배포 환경 → 현재 페이지와 같은 호스트에 접속.
 *     페이지가 https 이면 wss, http 이면 ws 로 자동 판별
 *     (배포 환경에선 반드시 wss 여야 브라우저가 보안 차단하지 않음)
 */
export function resolveServerUrl(): string {
  // 1) 명시적 지정이 있으면 최우선
  const explicit = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (explicit && explicit.length > 0) {
    return explicit;
  }

  const { protocol, hostname } = window.location;

  // 2) 로컬 개발: Vite(5173)와 Colyseus(2567)는 포트가 다르므로 직접 지정
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "ws://localhost:2567";
  }

  // 3) 배포: 같은 호스트에, 보안 여부에 맞춰 ws/wss 자동 선택
  const wsProtocol = protocol === "https:" ? "wss:" : "ws:";
  return `${wsProtocol}//${hostname}`;
}
