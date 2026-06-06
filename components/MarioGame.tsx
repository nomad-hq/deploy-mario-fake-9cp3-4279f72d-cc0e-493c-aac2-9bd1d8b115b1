"use client"
import { useEffect, useRef } from "react"

// Jeu "Mini Mario" porté tel quel depuis le projet vite-test (canvas 2D).
const W = 800
const H = 450
const GRAVITY = 0.55
const MOVE_SPEED = 4
const JUMP_FORCE = -12.5
const LEVEL_END = 3400

type Platform = { x: number; y: number; w: number; h: number }
type Coin = { x: number; y: number; taken: boolean }
type Enemy = {
  x: number; y: number; w: number; h: number
  min: number; max: number; dir: number; alive: boolean
}
type Player = {
  x: number; y: number; w: number; h: number
  vx: number; vy: number; onGround: boolean; facing: number
}
type GameState = {
  player: Player
  coins: Coin[]
  enemies: Enemy[]
  score: number
  lives: number
  camX: number
  status: "play" | "win" | "gameover"
}

// --- Niveau ---------------------------------------------------------------
const PLATFORMS: Platform[] = [
  // sol (avec des trous)
  { x: 0, y: 400, w: 900, h: 60 },
  { x: 1000, y: 400, w: 450, h: 60 },
  { x: 1550, y: 400, w: 600, h: 60 },
  { x: 2280, y: 400, w: 1200, h: 60 },
  // plateformes flottantes
  { x: 300, y: 300, w: 120, h: 20 },
  { x: 520, y: 230, w: 120, h: 20 },
  { x: 760, y: 300, w: 100, h: 20 },
  { x: 1100, y: 290, w: 120, h: 20 },
  { x: 1320, y: 220, w: 110, h: 20 },
  { x: 1700, y: 300, w: 120, h: 20 },
  { x: 1900, y: 230, w: 120, h: 20 },
  { x: 2400, y: 300, w: 120, h: 20 },
  { x: 2620, y: 240, w: 120, h: 20 },
  { x: 2850, y: 300, w: 120, h: 20 },
]

const makeCoins = (): Coin[] => [
  { x: 350, y: 260 }, { x: 570, y: 190 }, { x: 800, y: 260 },
  { x: 950, y: 340 }, { x: 1150, y: 250 }, { x: 1370, y: 180 },
  { x: 1500, y: 340 }, { x: 1750, y: 260 }, { x: 1950, y: 190 },
  { x: 2200, y: 340 }, { x: 2450, y: 260 }, { x: 2670, y: 200 },
  { x: 2900, y: 260 }, { x: 3100, y: 340 },
].map((c) => ({ ...c, taken: false }))

const makeEnemies = (): Enemy[] => [
  { x: 600, min: 480, max: 850, dir: 1 },
  { x: 1200, min: 1020, max: 1400, dir: -1 },
  { x: 1800, min: 1580, max: 2100, dir: 1 },
  { x: 2500, min: 2300, max: 2750, dir: -1 },
  { x: 3000, min: 2880, max: 3250, dir: 1 },
].map((e) => ({ ...e, y: 400 - 28, w: 30, h: 28, alive: true }))

const makePlayer = (): Player => ({
  x: 60, y: 300, w: 28, h: 36, vx: 0, vy: 0, onGround: false, facing: 1,
})

const makeState = (): GameState => ({
  player: makePlayer(),
  coins: makeCoins(),
  enemies: makeEnemies(),
  score: 0,
  lives: 3,
  camX: 0,
  status: "play",
})

export function MarioGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const keys: Record<string, boolean> = {}
    let state = makeState()
    let raf: number

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) e.preventDefault()
      if (e.code === "KeyR" && state.status !== "play") state = makeState()
    }
    const onKeyUp = (e: KeyboardEvent) => { keys[e.code] = false }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)

    const respawn = () => {
      state.lives -= 1
      if (state.lives <= 0) {
        state.status = "gameover"
      } else {
        state.player = makePlayer()
        state.camX = 0
      }
    }

    const update = () => {
      if (state.status !== "play") return
      const p = state.player

      // déplacements
      p.vx = 0
      if (keys.ArrowLeft) { p.vx = -MOVE_SPEED; p.facing = -1 }
      if (keys.ArrowRight) { p.vx = MOVE_SPEED; p.facing = 1 }
      if ((keys.ArrowUp || keys.Space) && p.onGround) { p.vy = JUMP_FORCE; p.onGround = false }
      p.vy = Math.min(p.vy + GRAVITY, 14)

      // collisions horizontales
      p.x += p.vx
      for (const pl of PLATFORMS) {
        if (p.x < pl.x + pl.w && p.x + p.w > pl.x && p.y < pl.y + pl.h && p.y + p.h > pl.y) {
          p.x = p.vx > 0 ? pl.x - p.w : pl.x + pl.w
        }
      }
      p.x = Math.max(0, Math.min(p.x, LEVEL_END))

      // collisions verticales
      p.y += p.vy
      p.onGround = false
      for (const pl of PLATFORMS) {
        if (p.x < pl.x + pl.w && p.x + p.w > pl.x && p.y < pl.y + pl.h && p.y + p.h > pl.y) {
          if (p.vy > 0) { p.y = pl.y - p.h; p.vy = 0; p.onGround = true }
          else { p.y = pl.y + pl.h; p.vy = 0 }
        }
      }

      // chute dans un trou
      if (p.y > H + 50) { respawn(); return }

      // pièces
      for (const c of state.coins) {
        if (!c.taken && Math.abs(p.x + p.w / 2 - c.x) < 22 && Math.abs(p.y + p.h / 2 - c.y) < 26) {
          c.taken = true
          state.score += 100
        }
      }

      // ennemis
      for (const e of state.enemies) {
        if (!e.alive) continue
        e.x += e.dir * 1.3
        if (e.x < e.min || e.x > e.max) e.dir *= -1
        const hit = p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y
        if (hit) {
          if (p.vy > 0 && p.y + p.h - e.y < 18) {
            // écrasé !
            e.alive = false
            p.vy = -8 // rebond
            state.score += 200
          } else {
            respawn()
            return
          }
        }
      }

      // drapeau d'arrivée
      if (p.x > LEVEL_END - 120) state.status = "win"

      // caméra
      state.camX = Math.max(0, Math.min(p.x - 300, LEVEL_END - W + 100))
    }

    const draw = () => {
      const { player: p, camX } = state

      // ciel
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, "#7ec8ff")
      sky.addColorStop(1, "#cdeeff")
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H)

      // nuages (parallaxe)
      ctx.fillStyle = "rgba(255,255,255,0.9)"
      for (let i = 0; i < 8; i++) {
        const cx = ((i * 450 - camX * 0.4) % (W + 300) + W + 300) % (W + 300) - 150
        const cy = 50 + (i % 3) * 45
        ctx.beginPath()
        ctx.ellipse(cx, cy, 45, 16, 0, 0, Math.PI * 2)
        ctx.ellipse(cx + 30, cy - 10, 30, 14, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.save()
      ctx.translate(-camX, 0)

      // plateformes
      for (const pl of PLATFORMS) {
        ctx.fillStyle = "#8a5a2b"
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h)
        ctx.fillStyle = "#3fae49"
        ctx.fillRect(pl.x, pl.y, pl.w, 8)
      }

      // pièces
      for (const c of state.coins) {
        if (c.taken) continue
        ctx.fillStyle = "#f7c843"
        ctx.beginPath()
        ctx.arc(c.x, c.y, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = "#c79420"
        ctx.lineWidth = 2
        ctx.stroke()
      }

      // ennemis
      for (const e of state.enemies) {
        if (!e.alive) continue
        ctx.fillStyle = "#8b4513"
        ctx.beginPath()
        ctx.ellipse(e.x + e.w / 2, e.y + e.h / 2 + 4, e.w / 2, e.h / 2 - 2, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "#fff"
        ctx.fillRect(e.x + 6, e.y + 8, 6, 6)
        ctx.fillRect(e.x + 18, e.y + 8, 6, 6)
        ctx.fillStyle = "#000"
        ctx.fillRect(e.x + 8, e.y + 10, 3, 3)
        ctx.fillRect(e.x + 20, e.y + 10, 3, 3)
      }

      // drapeau
      const fx = LEVEL_END - 80
      ctx.fillStyle = "#555"
      ctx.fillRect(fx, 180, 6, 220)
      ctx.fillStyle = "#e63946"
      ctx.beginPath()
      ctx.moveTo(fx + 6, 185)
      ctx.lineTo(fx + 56, 200)
      ctx.lineTo(fx + 6, 215)
      ctx.fill()

      // joueur
      ctx.fillStyle = "#e63946" // corps
      ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10)
      ctx.fillStyle = "#ffd9b3" // visage
      ctx.fillRect(p.x + 4, p.y + 12, p.w - 8, 12)
      ctx.fillStyle = "#e63946" // casquette
      ctx.fillRect(p.x, p.y, p.w, 10)
      ctx.fillRect(p.facing === 1 ? p.x + p.w - 4 : p.x - 4, p.y + 6, 8, 4)
      ctx.fillStyle = "#000" // œil
      ctx.fillRect(p.facing === 1 ? p.x + 18 : p.x + 6, p.y + 15, 4, 4)
      ctx.fillStyle = "#2b2d42" // jambes
      ctx.fillRect(p.x + 2, p.y + p.h - 6, 9, 6)
      ctx.fillRect(p.x + p.w - 11, p.y + p.h - 6, 9, 6)

      ctx.restore()

      // HUD
      ctx.fillStyle = "#1d3557"
      ctx.font = "bold 20px sans-serif"
      ctx.fillText(`Score : ${state.score}`, 16, 30)
      ctx.fillText(`Vies : ${"❤".repeat(Math.max(0, state.lives))}`, 16, 58)

      // écrans de fin
      if (state.status !== "play") {
        ctx.fillStyle = "rgba(0,0,0,0.6)"
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = "#fff"
        ctx.textAlign = "center"
        ctx.font = "bold 42px sans-serif"
        ctx.fillText(state.status === "win" ? "🏁 Gagné !" : "💀 Game Over", W / 2, H / 2 - 20)
        ctx.font = "22px sans-serif"
        ctx.fillText(`Score final : ${state.score}`, W / 2, H / 2 + 20)
        ctx.fillText("Appuie sur R pour rejouer", W / 2, H / 2 + 55)
        ctx.textAlign = "left"
      }
    }

    const loop = () => {
      update()
      draw()
      raf = requestAnimationFrame(loop)
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
    }
  }, [])

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="w-full max-w-[800px] rounded-xl border border-zinc-200 shadow-sm"
      />
      <p className="text-sm text-zinc-600">
        ← → bouger · ↑ ou Espace sauter · Saute sur les ennemis · Attrape les pièces ·
        Atteins le drapeau !
      </p>
    </div>
  )
}
