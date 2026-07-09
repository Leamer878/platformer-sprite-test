import { Schema, MapSchema, defineTypes } from "@colyseus/schema";

/**
 * 한 명의 플레이어 상태.
 * 이 값들은 클라이언트가 계산해서 서버로 보내주는 것을 그대로 보관합니다.
 * (client-authoritative: 서버는 물리 계산을 하지 않고 중계만 함)
 */
export class Player extends Schema {
  x = 0;
  y = 0;
  facing = 1; // 1 = 오른쪽, -1 = 왼쪽
  animState = "idle"; // "idle" | "run" | "jump" | "fall"
  colorIndex = 0; // 접속 순서에 따라 달라지는 색 구분용 번호
}

// 데코레이터 없이 각 필드의 네트워크 전송 타입을 지정 (schema 3.x 방식)
defineTypes(Player, {
  x: "number",
  y: "number",
  facing: "int8",
  animState: "string",
  colorIndex: "uint8",
});

/** 방 전체 상태: 방 안의 모든 플레이어를 세션 ID로 보관 */
export class ArenaState extends Schema {
  players = new MapSchema<Player>();
}

defineTypes(ArenaState, {
  players: { map: Player },
});
