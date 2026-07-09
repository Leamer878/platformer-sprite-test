/// <reference types="vite/client" />

// 이 프로젝트에서 쓰는 커스텀 환경변수 타입 선언
interface ImportMetaEnv {
  /** 배포 시 서버 주소를 직접 지정할 때 사용 (예: wss://my-server.onrender.com) */
  readonly VITE_SERVER_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
