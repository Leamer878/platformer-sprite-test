import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { existsSync } from "node:fs";
import { ArenaRoom } from "./rooms/ArenaRoom.js";

// 배포 환경(Render 등)은 PORT 환경변수로 포트를 지정해줍니다.
// 로컬에서는 이 값이 없으므로 기본 2567 사용.
const PORT = Number(process.env.PORT) || 2567;

// ------------------------------------------------------------
// Express 앱: 배포 시 게임 화면(빌드된 클라이언트)을 함께 서빙.
// Colyseus가 이 앱을 감싸서 "/matchmake..." 요청만 가로채고
// 나머지(정적 파일 등)는 express에게 넘겨줍니다.
// → 서버 하나로 게임 페이지 + 실시간 통신을 모두 처리 (배포 URL 하나).
// ------------------------------------------------------------
const app = express();

// 서버 생존 확인용 (Render health check 에서 사용)
app.get("/health", (_req, res) => {
  res.type("text/plain").send("ok");
});

// 빌드된 클라이언트(client/dist)가 있으면 정적 파일로 제공.
// server/src → 상위 2단계 → 프로젝트 루트 → client/dist
const __dirname = dirname(fileURLToPath(import.meta.url));
const clientDist = resolve(__dirname, "../../client/dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  console.log("[server] 클라이언트 정적 파일 서빙:", clientDist);
} else {
  console.log(
    "[server] 클라이언트 빌드(dist) 없음 — 개발 중엔 Vite 개발서버(5173)를 사용하세요."
  );
}

const httpServer = createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
});

// "arena" 방 등록. 클라이언트가 joinOrCreate("arena")로 접속.
gameServer.define("arena", ArenaRoom);

gameServer.listen(PORT);
console.log(`[server] 리스닝 중 → 포트 ${PORT}`);
