import Phaser from "phaser";
import { getStateCallbacks, Room } from "colyseus.js";
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  MOVE_SPEED,
  JUMP_VELOCITY,
  STICKMAN_FRAME_WIDTH,
  STICKMAN_FRAME_HEIGHT,
  PLAYER_SCALE,
  RUN_FRAME_RATE,
  PLAYER_BODY_WIDTH,
  PLAYER_BODY_HEIGHT,
  PLAYER_BODY_OFFSET_X,
  PLAYER_BODY_OFFSET_Y,
  SEND_RATE_HZ,
  INTERP_LERP_RATE,
  INTERP_SNAP_DISTANCE,
  PLAYER_TINTS,
} from "../constants";
import { connectToArena, PlayerState } from "../net/connectToArena";

/**
 * 캐릭터의 애니메이션 상태.
 * 서버로 전송되어 다른 플레이어 화면에서도 같은 동작이 재생됩니다.
 */
export type AnimState = "idle" | "run" | "jump" | "fall";

/** animState → 재생할 애니메이션 키 */
const ANIM_KEY: Record<AnimState, string> = {
  idle: "stick-idle",
  run: "stick-run",
  jump: "stick-jump",
  fall: "stick-fall",
};

/** 바닥/발판 배치 정보 (이미지 없이 색상 사각형으로 그림) */
const PLATFORMS = [
  { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 20, width: GAME_WIDTH, height: 40 },
  { x: 220, y: 400, width: 200, height: 20 },
  { x: 520, y: 300, width: 180, height: 20 },
  { x: 790, y: 210, width: 160, height: 20 },
];

/** 다른 플레이어 한 명을 화면에 표현하는 데 필요한 것들 */
interface RemotePlayer {
  sprite: Phaser.GameObjects.Sprite; // 물리 없음(중력 X) — 위치는 보간으로만 움직임
  marker: Phaser.GameObjects.Ellipse; // 발밑 색깔 마커
  label: Phaser.GameObjects.Text; // 머리 위 이름표
  state: PlayerState; // 서버가 실시간 갱신해주는 최신 상태(살아있는 참조)
}

/** 색상 숫자(0xrrggbb)를 CSS 문자열("#rrggbb")로 변환 */
function toCss(color: number): string {
  return "#" + color.toString(16).padStart(6, "0");
}

export class GameScene extends Phaser.Scene {
  // --- 내 캐릭터 (로컬 물리로 즉시 반응) ---
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerBody!: Phaser.Physics.Arcade.Body;
  private myMarker!: Phaser.GameObjects.Ellipse;
  private myLabel!: Phaser.GameObjects.Text;

  // --- 입력 ---
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  private facing: 1 | -1 = 1;
  private animState: AnimState = "idle";

  // --- 네트워크 ---
  private room?: Room;
  private mySessionId?: string;
  private remotePlayers = new Map<string, RemotePlayer>();
  private sendTimer = 0; // 마지막 전송 이후 누적 시간(ms)
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super("game");
  }

  preload() {
    this.load.spritesheet("stickman", "assets/stickman_spritesheet.png", {
      frameWidth: STICKMAN_FRAME_WIDTH,
      frameHeight: STICKMAN_FRAME_HEIGHT,
    });
  }

  create() {
    this.createAnimations();

    // --- 바닥과 발판 ---
    const platformGroup = this.physics.add.staticGroup();
    for (const p of PLATFORMS) {
      const rect = this.add.rectangle(p.x, p.y, p.width, p.height, 0x3a5a40);
      rect.setStrokeStyle(2, 0x588157);
      platformGroup.add(rect);
    }

    // --- 내 캐릭터 (스틱맨 스프라이트 + 로컬 물리) ---
    this.player = this.physics.add
      .sprite(80, GAME_HEIGHT - 200, "stickman", 4)
      .setScale(PLAYER_SCALE)
      .setDepth(10);
    this.playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    this.playerBody.setSize(PLAYER_BODY_WIDTH, PLAYER_BODY_HEIGHT);
    this.playerBody.setOffset(PLAYER_BODY_OFFSET_X, PLAYER_BODY_OFFSET_Y);
    this.playerBody.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, platformGroup);

    // 내 발밑 마커 + 이름표 (색은 접속 후 서버가 준 colorIndex로 칠함)
    this.myMarker = this.add.ellipse(0, 0, 44, 12, 0xffffff, 0.55).setDepth(5);
    this.myLabel = this.makeLabel("나", 0xffffff);

    // --- 키 입력 ---
    const keyboard = this.input.keyboard!;
    this.cursors = keyboard.createCursorKeys();
    this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keySpace = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // --- HUD ---
    this.add
      .text(12, 10, "이동: A/D 또는 ←/→   점프: Space/W/↑", {
        fontSize: "14px",
        color: "#33415c",
      })
      .setDepth(100);
    this.statusText = this.add
      .text(GAME_WIDTH - 12, 10, "서버 연결 중...", {
        fontSize: "14px",
        color: "#33415c",
      })
      .setOrigin(1, 0)
      .setDepth(100);

    // --- 서버 접속 (비동기, 실패해도 혼자 플레이 가능) ---
    this.connect();

    // 탭을 닫거나 씬이 종료될 때 방에서 깔끔히 나가기
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.room?.leave());
    window.addEventListener("beforeunload", () => this.room?.leave());
  }

  /** 스프라이트시트의 8프레임을 애니메이션으로 등록 */
  private createAnimations() {
    if (this.anims.exists(ANIM_KEY.run)) return;
    this.anims.create({
      key: ANIM_KEY.run,
      frames: this.anims.generateFrameNumbers("stickman", { start: 0, end: 3 }),
      frameRate: RUN_FRAME_RATE,
      repeat: -1,
    });
    this.anims.create({ key: ANIM_KEY.idle, frames: [{ key: "stickman", frame: 4 }] });
    this.anims.create({ key: ANIM_KEY.jump, frames: [{ key: "stickman", frame: 6 }] });
    this.anims.create({ key: ANIM_KEY.fall, frames: [{ key: "stickman", frame: 7 }] });
  }

  /** 머리 위 이름표 하나 생성 */
  private makeLabel(text: string, color: number): Phaser.GameObjects.Text {
    return this.add
      .text(0, 0, text, {
        fontSize: "12px",
        color: "#ffffff",
        backgroundColor: toCss(color),
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(20);
  }

  /** 서버에 접속하고 다른 플레이어 추가/제거 콜백을 등록 */
  private async connect() {
    try {
      const room = await connectToArena();
      this.room = room;
      this.mySessionId = room.sessionId;

      const $ = getStateCallbacks(room);

      // 플레이어가 방에 들어올 때 (내 자신 + 기존/신규 다른 플레이어 모두 호출됨)
      $(room.state).players.onAdd((player: PlayerState, sessionId: string) => {
        if (sessionId === this.mySessionId) {
          // 내 캐릭터: 서버가 배정한 색으로 마커/이름표를 칠함
          const color = PLAYER_TINTS[player.colorIndex % PLAYER_TINTS.length];
          this.myMarker.setFillStyle(color, 0.55);
          this.myLabel.setBackgroundColor(toCss(color));
          this.myLabel.setText(`나 (P${player.colorIndex + 1})`);
          return;
        }
        this.addRemotePlayer(sessionId, player);
      });

      // 플레이어가 나갈 때 → 화면에서 제거
      $(room.state).players.onRemove((_player: PlayerState, sessionId: string) => {
        this.removeRemotePlayer(sessionId);
      });

      this.statusText.setText("연결됨 ●").setColor("#2a9d8f");
    } catch (err) {
      console.warn("[net] 서버 연결 실패:", err);
      this.statusText.setText("서버 연결 실패 — 혼자 플레이 중").setColor("#e76f51");
    }
  }

  private addRemotePlayer(sessionId: string, state: PlayerState) {
    const color = PLAYER_TINTS[state.colorIndex % PLAYER_TINTS.length];
    const sprite = this.add
      .sprite(state.x, state.y, "stickman", 4)
      .setScale(PLAYER_SCALE)
      .setAlpha(0.95)
      .setDepth(9);
    const marker = this.add.ellipse(state.x, state.y, 44, 12, color, 0.55).setDepth(4);
    const label = this.makeLabel(`P${state.colorIndex + 1}`, color);
    this.remotePlayers.set(sessionId, { sprite, marker, label, state });
  }

  private removeRemotePlayer(sessionId: string) {
    const rp = this.remotePlayers.get(sessionId);
    if (!rp) return;
    rp.sprite.destroy();
    rp.marker.destroy();
    rp.label.destroy();
    this.remotePlayers.delete(sessionId);
  }

  update(_time: number, delta: number) {
    const onFloor = this.playerBody.blocked.down;

    // --- 좌우 이동 ---
    const left = this.keyA.isDown || this.cursors.left.isDown;
    const right = this.keyD.isDown || this.cursors.right.isDown;
    if (left && !right) {
      this.playerBody.setVelocityX(-MOVE_SPEED);
      this.facing = -1;
    } else if (right && !left) {
      this.playerBody.setVelocityX(MOVE_SPEED);
      this.facing = 1;
    } else {
      this.playerBody.setVelocityX(0);
    }

    // --- 점프 (지면에 있을 때만) ---
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      Phaser.Input.Keyboard.JustDown(this.keyW) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up);
    if (jumpPressed && onFloor) {
      this.playerBody.setVelocityY(JUMP_VELOCITY);
    }

    // --- 내 애니메이션 반영 ---
    this.animState = this.computeAnimState(onFloor);
    this.player.setFlipX(this.facing === -1);
    this.player.play(ANIM_KEY[this.animState], true);
    this.positionDecorations(this.player, this.myMarker, this.myLabel);

    // --- 내 상태를 일정 간격으로 서버에 전송 ---
    this.sendState(delta);

    // --- 다른 플레이어들 부드럽게 보간 ---
    this.interpolateRemotePlayers(delta);
  }

  private computeAnimState(onFloor: boolean): AnimState {
    if (!onFloor) {
      return this.playerBody.velocity.y < 0 ? "jump" : "fall";
    }
    return this.playerBody.velocity.x !== 0 ? "run" : "idle";
  }

  /** 마커(발밑)와 이름표(머리 위)를 스프라이트 위치에 맞춰 이동 */
  private positionDecorations(
    sprite: Phaser.GameObjects.Sprite,
    marker: Phaser.GameObjects.Ellipse,
    label: Phaser.GameObjects.Text
  ) {
    const bottom = sprite.getBottomCenter();
    const top = sprite.getTopCenter();
    marker.setPosition(bottom.x, bottom.y - 6);
    label.setPosition(top.x, top.y + 6);
  }

  /** 내 상태(x, y, 방향, 애니메이션)를 SEND_RATE_HZ 빈도로 서버에 전송 */
  private sendState(delta: number) {
    if (!this.room) return;
    this.sendTimer += delta;
    const interval = 1000 / SEND_RATE_HZ;
    if (this.sendTimer < interval) return;
    this.sendTimer = 0;
    this.room.send("move", {
      x: this.player.x,
      y: this.player.y,
      facing: this.facing,
      animState: this.animState,
    });
  }

  /** 다른 플레이어 스프라이트를 서버가 준 목표 위치로 부드럽게 이동 */
  private interpolateRemotePlayers(delta: number) {
    // 프레임 독립적인 보간 계수 (프레임률이 달라도 비슷한 부드러움 유지)
    const t = 1 - Math.exp((-INTERP_LERP_RATE * delta) / 1000);
    for (const rp of this.remotePlayers.values()) {
      const dx = rp.state.x - rp.sprite.x;
      const dy = rp.state.y - rp.sprite.y;
      if (Math.hypot(dx, dy) > INTERP_SNAP_DISTANCE) {
        rp.sprite.setPosition(rp.state.x, rp.state.y); // 너무 멀면 즉시 이동
      } else {
        rp.sprite.x += dx * t;
        rp.sprite.y += dy * t;
      }
      rp.sprite.setFlipX(rp.state.facing === -1);
      rp.sprite.play(ANIM_KEY[rp.state.animState as AnimState] ?? ANIM_KEY.idle, true);
      this.positionDecorations(rp.sprite, rp.marker, rp.label);
    }
  }
}
