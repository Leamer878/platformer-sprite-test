// ============================================================
// 게임 튜닝 상수 — 여기 값을 바꿔서 조작감을 실험할 수 있습니다.
// ============================================================

/** 게임 화면 가로 크기 (px) */
export const GAME_WIDTH = 960;

/** 게임 화면 세로 크기 (px) */
export const GAME_HEIGHT = 540;

/** 중력 가속도 (px/s²) — 클수록 빨리 떨어짐 */
export const GRAVITY_Y = 1400;

/** 좌우 이동 속도 (px/s) */
export const MOVE_SPEED = 260;

/** 점프 순간 속도 (px/s) — 음수 = 위쪽. 절댓값이 클수록 높이 점프 */
export const JUMP_VELOCITY = -620;

// ------------------------------------------------------------
// 스틱맨 스프라이트시트 (4x2 그리드, 총 8프레임)
// 원본: Test-Assets\stickman_spritesheet_4x2.svg → PNG로 변환됨
// 이미지 크기가 바뀌면 아래 두 값만 고치면 됩니다 (전체크기 ÷ 4칸 ÷ 2칸)
// ------------------------------------------------------------

/** 스프라이트시트 한 프레임의 가로/세로 크기 (px) */
export const STICKMAN_FRAME_WIDTH = 128;
export const STICKMAN_FRAME_HEIGHT = 128;

/** 화면에 표시할 배율 (1 = 원본 128px 그대로, 0.6 = 60% 크기) */
export const PLAYER_SCALE = 0.6;

/** 달리기 애니메이션 속도 (초당 프레임 수) */
export const RUN_FRAME_RATE = 10;

// 물리 충돌 몸체(히트박스) — 프레임(128px) 안에서 실제 몸통이 차지하는 영역.
// 스틱맨 그림 기준: 머리 꼭대기 y≈19, 발바닥 y=116 → 높이 97
export const PLAYER_BODY_WIDTH = 36;
export const PLAYER_BODY_HEIGHT = 97;
export const PLAYER_BODY_OFFSET_X = 46; // (128 - 36) / 2 → 좌우 대칭
export const PLAYER_BODY_OFFSET_Y = 19;

// ------------------------------------------------------------
// 네트워크(멀티플레이) 설정
// ------------------------------------------------------------

/** 접속할 방 이름 (서버의 gameServer.define("arena", ...) 과 일치해야 함) */
export const ROOM_NAME = "arena";

/**
 * 내 상태(x, y, 방향, 애니메이션)를 초당 몇 번 서버로 보낼지.
 * 값을 올리면 더 부드럽지만 트래픽 증가, 내리면 반대.
 * 나중에 지연/부드러움을 실험할 때 이 값을 조절하세요.
 */
export const SEND_RATE_HZ = 18;

/**
 * 다른 플레이어 캐릭터를 목표 위치로 얼마나 빠르게 따라가게 할지 (보간 강도).
 * 클수록 즉각적(딱딱함), 작을수록 부드러움(약간 지연되어 보임).
 */
export const INTERP_LERP_RATE = 14;

/**
 * 다른 플레이어와의 거리가 이 값(px)보다 크면 보간하지 않고 즉시 순간이동.
 * (리스폰·큰 텔레포트 시 길게 미끄러지는 것 방지)
 */
export const INTERP_SNAP_DISTANCE = 500;

/** 플레이어 구분용 색상 8종 (서버가 접속 순서대로 colorIndex를 배정) */
export const PLAYER_TINTS = [
  0xef476f, // 분홍
  0x06d6a0, // 초록
  0x118ab2, // 파랑
  0xffd166, // 노랑
  0x9b5de5, // 보라
  0xf78c6b, // 주황
  0x00bbf9, // 하늘
  0x8ac926, // 연두
];
