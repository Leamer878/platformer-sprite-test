# platformer-sprite-test

"Capture the Flag" 본 게임을 위한 사전 검증 프로토타입입니다.
플랫포머 캐릭터 이동 + 애니메이션 + 실시간 멀티플레이어 동기화를 검증합니다.

## 폴더 구조

```
platformer-sprite-test/
├── client/   ← 게임 화면 (Phaser 3 + TypeScript + Vite)
└── server/   ← 멀티플레이어 서버 (Node.js + Colyseus)
```

## 실행 방법 (멀티플레이어 테스트)

터미널 **두 개**가 필요합니다. (VSCode에서 터미널 → 새 터미널로 하나 더 열면 됩니다.)

### 터미널 1 — 서버

```powershell
cd "C:\Users\User\OneDrive\Documents\Capture the Flag\platformer-sprite-test\server"
npm run dev
```

`리스닝 중 → 포트 2567` 이 보이면 성공.

### 터미널 2 — 클라이언트(게임 화면)

```powershell
cd "C:\Users\User\OneDrive\Documents\Capture the Flag\platformer-sprite-test\client"
npm run dev
```

브라우저에서 http://localhost:5173 접속. 창을 **두 개** 열면 서로가 보입니다.

## 조작법

- 좌우 이동: A / D 또는 ← / →
- 점프: Space 또는 ↑ 또는 W (지면에 있을 때만)

## 네트워크 설계 (client-authoritative)

- 각 클라이언트가 자기 캐릭터의 물리를 **로컬에서 계산**해 즉시 반영 → 조작이 지연 없이 반응.
- 자기 상태(x, y, 방향, 애니메이션)를 초당 `SEND_RATE_HZ`회 서버로 전송.
- 서버(Colyseus)는 물리 계산 없이 **상태를 보관·중계**만 함.
- 다른 플레이어는 받은 위치로 순간이동시키지 않고 **짧은 보간**으로 부드럽게 이동.
- 조절 상수는 모두 `client/src/constants.ts` 하단의 "네트워크 설정" 부분에 있음.

## 배포 (Render) — 서버 하나로 게임+통신 모두 처리

이 프로젝트는 **단일 서비스**로 배포됩니다. 서버(Colyseus)가 게임 페이지(빌드된 클라이언트)도
함께 서빙하므로, 배포 주소가 하나이고 CORS 설정이 필요 없습니다. 게임은 접속한 주소에 자동으로
`wss://`(보안 웹소켓)로 연결됩니다.

- 빌드: `npm run build` (루트) — 서버/클라이언트 설치 + 클라이언트 빌드
- 실행: `npm start` (루트) — 서버 실행 (`client/dist`를 서빙 + 실시간 통신)
- Render 설정은 `render.yaml`에 들어 있습니다. 서버 포트는 `PORT` 환경변수로 자동 처리됩니다.
- 실제 GitHub 업로드 / Render 연결은 로그인이 필요하므로 직접 진행합니다 (아래 진행 상황 참고).

## 진행 상황

- [x] 1단계: 프로젝트 세팅 + 싱글 플레이 이동/점프/충돌
- [x] 3단계(앞당김): 스틱맨 스프라이트시트 애니메이션 연결
- [x] 2단계: Colyseus 서버 + 실시간 동기화 (보간 포함)
- [x] 4단계: 배포 준비 (Render) — 코드/설정 완료, 실제 배포는 로그인 필요

## 스프라이트시트

- 게임에서 쓰는 파일: `client/public/assets/stickman_spritesheet.png` (512×256, 프레임 128×128, 4×2 그리드)
- 원본: `..\Test-Assets\stickman_spritesheet_4x2.svg` → sharp 라이브러리로 PNG 변환한 것
- 다른 그림으로 바꾸고 싶으면: 같은 경로에 PNG를 덮어쓰고,
  크기가 다르면 `client/src/constants.ts`의 `STICKMAN_FRAME_WIDTH/HEIGHT`만 수정
