import { Room, Client } from "@colyseus/core";
import { ArenaState, Player } from "./ArenaState.js";

/**
 * 클라이언트가 자기 캐릭터 상태를 보낼 때 담는 데이터 형태.
 * (client-authoritative: 클라이언트가 로컬에서 물리 계산 → 결과만 서버로 전송)
 */
interface MoveMessage {
  x: number;
  y: number;
  facing: number;
  animState: string;
}

export class ArenaRoom extends Room<ArenaState> {
  /** 다음에 접속하는 플레이어에게 줄 색 번호 (접속 순서대로 증가) */
  private nextColorIndex = 0;

  onCreate() {
    this.state = new ArenaState();

    // 클라이언트가 보낸 "move"를 받아 해당 플레이어 상태만 갱신.
    // 서버는 검증/물리 없이 그대로 저장 → Colyseus가 자동으로 다른 클라이언트에 브로드캐스트.
    this.onMessage("move", (client: Client, data: MoveMessage) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      player.x = data.x;
      player.y = data.y;
      player.facing = data.facing;
      player.animState = data.animState;
    });

    console.log("[ArenaRoom] 방 생성됨:", this.roomId);
  }

  onJoin(client: Client) {
    const player = new Player();
    // 색 번호는 8가지를 순환 (플레이어 구분용)
    player.colorIndex = this.nextColorIndex % 8;
    this.nextColorIndex++;

    this.state.players.set(client.sessionId, player);
    console.log(
      `[ArenaRoom] 입장: ${client.sessionId} (현재 인원 ${this.state.players.size})`
    );
  }

  onLeave(client: Client) {
    // 나간 플레이어를 방 상태에서 제거 → 다른 클라이언트 화면에서도 사라짐
    this.state.players.delete(client.sessionId);
    console.log(
      `[ArenaRoom] 퇴장: ${client.sessionId} (현재 인원 ${this.state.players.size})`
    );
  }

  onDispose() {
    console.log("[ArenaRoom] 방 정리됨:", this.roomId);
  }
}
