import { Client, Room } from "colyseus.js";
import { resolveServerUrl } from "./serverUrl";
import { ROOM_NAME } from "../constants";

/** 서버의 "arena" 방에 접속(없으면 생성)해서 Room 객체를 돌려줍니다. */
export async function connectToArena(): Promise<Room> {
  const client = new Client(resolveServerUrl());
  return client.joinOrCreate(ROOM_NAME);
}

/** 다른 플레이어 상태를 읽을 때 쓰는 형태 (서버 ArenaState.Player 와 동일한 필드) */
export interface PlayerState {
  x: number;
  y: number;
  facing: number;
  animState: string;
  colorIndex: number;
}
