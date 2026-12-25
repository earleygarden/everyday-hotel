import {
  BREAKFAST,
  BUILDING,
  CASH_PICKUP,
  CASH_SIGN,
  ELEVATOR,
  ENTRANCE,
  FLOORS,
  LAUNDRY,
  LINEN_ROOM,
  LOBBY,
  LOUNGE,
  RECEPTION,
  ROOM_PADS,
  ROOM_KINDS,
  ROOMS,
  UPGRADE_PADS,
  VIEW,
  WORLD,
  project,
} from './layout'

const WALL_H = 84
const CUT_H = 16

const PAL = {
  ink: '#22304a',
  cream: '#fff4d8',
  gold: '#f6c14b',
  goldDeep: '#c58a22',
  coral: '#e4593f',
  crimson: '#b23a3f',
  crimsonDeep: '#8a2a30',
  mint: '#3ea994',
  mintDeep: '#257c6e',
  teal: '#2f96a8',
  tealDeep: '#1f6d80',
  sky: '#4cb6e0',
  wood: '#b67645',
  woodLight: '#d79a5c',
  woodDark: '#7a4a28',
  grass: '#5fae58',
  white: '#fffdf6',
}

const ROOM_STYLE = {
  standard: {
    wall: '#2f96a8', wallTop: '#5fc3d1', wallSide: '#1f6d80',
    floor: '#f4e7c7', floorEdge: '#c9ad7e',
    rug: '#c94b3f', bed: '#1f7f8c', sheet: '#fff6e4', pillow: '#ffffff',
    curtain: '#f2b33d', trim: '#f2c14e',
  },
  double: {
    wall: '#c44a45', wallTop: '#e87b6d', wallSide: '#8e3230',
    floor: '#f2e3c4', floorEdge: '#c4a97d',
    rug: '#2f8f86', bed: '#2b7f93', sheet: '#fff6e4', pillow: '#ffffff',
    curtain: '#f6c64f', trim: '#f2c14e',
  },
  suite: {
    wall: '#5f63b8', wallTop: '#8a8ede', wallSide: '#41448a',
    floor: '#f5e8cc', floorEdge: '#cbb184',
    rug: '#d9912c', bed: '#b4622a', sheet: '#fff1d6', pillow: '#ffffff',
    curtain: '#efb54a', trim: '#f6cd5c',
  },
}

const P = (x, y, z = 0) => project(x, y, z)

function quad(ctx, a, b, c, d, fill, stroke = null, lw = 2) {
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.lineTo(c.x, c.y)
  ctx.lineTo(d.x, d.y)
  ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
}

function faceY(ctx, x1, x2, y, z1, z2, fill, stroke = null, lw = 2) {
  quad(ctx, P(x1, y, z2), P(x2, y, z2), P(x2, y, z1), P(x1, y, z1), fill, stroke, lw)
}

function faceX(ctx, x, y1, y2, z1, z2, fill, stroke = null, lw = 2) {
  quad(ctx, P(x, y1, z2), P(x, y2, z2), P(x, y2, z1), P(x, y1, z1), fill, stroke, lw)
}

function topFace(ctx, x, y, w, h, z, fill, stroke = null, lw = 2) {
  quad(ctx, P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z), fill, stroke, lw)
}

function rr(ctx, x, y, w, h, r, fill, stroke = null, lw = 2) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.stroke()
  }
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = null, lw = 2) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.stroke()
  }
}

function line(ctx, x1, y1, x2, y2, color, width = 2) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.stroke()
}

function txt(ctx, value, x, y, size = 13, color = PAL.ink, weight = 800, align = 'center') {
  ctx.font = `${weight} ${size}px "Nunito", sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}

function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save()
  ctx.filter = 'blur(6px)'
  ellipse(ctx, x, y, rx, ry, `rgba(14, 22, 40, ${alpha})`)
  ctx.restore()
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.save()
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

// A solid extruded box sitting on the floor plane: side, front, then top.
function box(ctx, x, y, w, h, z0, height, top, front, side, stroke = '#33251e', lw = 1.8) {
  faceX(ctx, x + w, y, y + h, z0, z0 + height, side, stroke, lw)
  faceY(ctx, x, x + w, y + h, z0, z0 + height, front, stroke, lw)
  topFace(ctx, x, y, w, h, z0 + height, top, stroke, lw)
}

export function drawScene(ctx, state, time, hover, _selectedPlot, camera = { zoom: 1 }) {
  const zoom = camera.zoom || 1
  const player = state.player
  const pProj = P(player.x, player.y, 22)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#2b5876'
  ctx.fillRect(0, 0, VIEW.w, VIEW.h)
  ctx.translate(VIEW.w / 2, VIEW.h / 2)
  ctx.scale(zoom, zoom)
  ctx.translate(-pProj.x, -pProj.y + 30)

  drawBackdrop(ctx, time)
  drawHotel(ctx, state, time, hover)
  drawEffects(ctx, state)
  drawPlayer(ctx, state, time)
  drawAtmosphere(ctx, state, time)
  ctx.restore()
  drawVision(ctx)
  drawArrowPins(ctx, state)
}

function drawBackdrop(ctx, time) {
  // Sky gradient.
  const sky = ctx.createLinearGradient(0, -900, 0, 1200)
  sky.addColorStop(0, '#6fcbee')
  sky.addColorStop(0.55, '#3f9fce')
  sky.addColorStop(1, '#2a7dab')
  ctx.fillStyle = sky
  ctx.fillRect(-3000, -3000, 7000, 7000)

  // Slow drifting clouds.
  for (let i = 0; i < 12; i += 1) {
    const cx = -300 + ((i * 233 + time * (5 + (i % 3) * 4)) % 1700)
    const cy = -420 + (i % 4) * 300
    ctx.save()
    ctx.globalAlpha = 0.22
    ellipse(ctx, cx, cy, 120, 34, '#ffffff')
    ellipse(ctx, cx + 70, cy - 22, 78, 32, '#ffffff')
    ellipse(ctx, cx - 70, cy - 12, 62, 26, '#ffffff')
    ctx.restore()
  }

  // Neighbouring skyline silhouettes for depth.
  for (let i = 0; i < 10; i += 1) {
    const bx = -520 + i * 190
    const bh = 150 + ((i * 53) % 170)
    const by = -120 - bh
    rr(ctx, bx, by, 150, bh + 420, 10, 'rgba(46, 104, 140, 0.42)')
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        rr(ctx, bx + 18 + c * 42, by + 24 + r * 46, 26, 26, 5, 'rgba(255, 236, 180, 0.28)')
      }
    }
  }

  // Ground plane below the hotel, drawn in the same projection as the world.
  // The hotel footprint spans roughly x 0..1000, y 60..1640, so the ground
  // extends past it on every side and falls away toward the street.
  const gTL = P(-420, -260, 0)
  const gTR = P(1420, -260, 0)
  const gBR = P(1420, 1980, 0)
  const gBL = P(-420, 1980, 0)
  quad(ctx, gTL, gTR, gBR, gBL, '#5da858')
  // Paved forecourt in front of the lobby.
  const fTL = P(-80, 1608, 0)
  const fTR = P(1080, 1608, 0)
  const fBR = P(1080, 1930, 0)
  const fBL = P(-80, 1930, 0)
  quad(ctx, fTL, fTR, fBR, fBL, '#cdb993', '#9a835f', 2)
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 16; c += 1) {
      const px = -60 + c * 72 + (r % 2) * 36
      const py = 1616 + r * 60
      if (px + 62 > 1080) continue
      topFace(ctx, px, py, 62, 50, 0.5, (r + c) % 2 ? 'rgba(255,250,232,0.6)' : 'rgba(140,112,74,0.2)')
    }
  }
  // Kerb and road strip running across the bottom.
  const kTL = P(-420, 1940, 4)
  const kTR = P(1420, 1940, 4)
  const kBR = P(1420, 1972, 4)
  const kBL = P(-420, 1972, 4)
  quad(ctx, kTL, kTR, kBR, kBL, '#efe2c4', '#a89068', 1.6)
  const rTL = P(-420, 1972, 0)
  const rTR = P(1420, 1972, 0)
  const rBR = P(1420, 2130, 0)
  const rBL = P(-420, 2130, 0)
  quad(ctx, rTL, rTR, rBR, rBL, '#565b63')
  for (let i = 0; i < 18; i += 1) {
    topFace(ctx, -380 + i * 104, 2024, 54, 14, 0.6, '#f5e8c2')
  }
  // Hedges and street trees framing the forecourt.
  for (let i = 0; i < 14; i += 1) {
    const hx = -360 + i * 132
    if (hx > 60 && hx < 1020) continue
    const hp = P(hx, 1900, 16)
    ellipse(ctx, hp.x, hp.y, 46, 26, i % 2 ? '#4f9c4f' : '#428a45')
    ellipse(ctx, hp.x - 10, hp.y - 9, 30, 16, '#63b46b')
  }
  ;[-250, 1250].forEach((tx) => {
    const base = P(tx, 1860, 0)
    rr(ctx, base.x - 9, base.y - 70, 18, 70, 6, '#7b5230')
    ellipse(ctx, base.x, base.y - 118, 62, 44, '#3d9455')
    ellipse(ctx, base.x + 34, base.y - 98, 44, 32, '#4aa863')
    ellipse(ctx, base.x - 34, base.y - 96, 38, 28, '#358650')
    ellipse(ctx, base.x - 12, base.y - 134, 28, 20, '#63bd78')
  })
}

function drawHotel(ctx, state, time, hover) {
  const bx = BUILDING.x
  const bw = BUILDING.w
  const topY = BUILDING.y

  // Building footprint shadow.
  shadow(ctx, P(bx + bw / 2, 1620, 0).x, P(bx + bw / 2, 1620, 0).y + 18, bw * 0.56, 46, 0.3)

  // Slim exterior shell so the cutaway rooms stay visible.
  faceY(ctx, bx - 18, bx + bw + 18, topY - 10, 0, 54, '#a8483c', '#5d2a24', 3)
  faceY(ctx, bx - 12, bx + bw + 12, topY - 10, 40, 58, '#c96450')
  faceX(ctx, bx + bw + 18, topY - 10, 1620, 0, 58, '#7f342c', '#4b201d', 2.6)

  // Roof cornice and sign above the top floor.
  box(ctx, bx - 34, topY - 58, bw + 68, 44, 1560, 26, '#e6c58c', '#a97f47', '#7c5a31')
  drawSign(ctx, bx + bw / 2, topY - 60, 1560)

  // Floors from the top down so nearer slabs overlap the ones behind.
  FLOORS.forEach((floor, index) => {
    const fy = floor.y
    // Slab floor plate for this level.
    box(ctx, bx, fy, bw, floor.h, -26, 26, '#f6e7c6', '#b98e59', '#8e6a3e', '#4d3520', 2.4)
    if (index < 3) {
      drawCorridor(ctx, bx, fy, bw, floor.h)
      drawElevator(ctx, fy)
    }
  })

  // Rooms; draw rooms with higher world y (nearer) later.
  const rooms = [...ROOMS].sort((a, b) => a.y - b.y)
  rooms.forEach((room) => drawRoom(ctx, state, room, time, hover))
  drawMezzanine(ctx, state, time)
  drawLinenRoom(ctx, state, time, hover)
  drawLobby(ctx, state, time, hover)
  drawForecourt(ctx, state, time, hover)
  drawStaff(ctx, state, time)
}

function drawSign(ctx, cx, y, z) {
  const h = 82
  const w = 470
  const left = cx - w / 2
  // Sign board.
  faceY(ctx, left, left + w, y, z + 26, z + 26 + h, '#124a72', '#0a2c46', 3)
  faceY(ctx, left + 12, left + w - 12, y, z + 34, z + 34 + h - 16, '#2f8fc4', '#0f3c5b', 2)
  // Support posts.
  box(ctx, left + 30, y - 6, 22, 30, z - 60, 62, '#d7a55c', '#a67a3d', '#7c5a2c')
  box(ctx, left + w - 52, y - 6, 22, 30, z - 60, 62, '#d7a55c', '#a67a3d', '#7c5a2c')
  const c = P(cx, y, z + 26 + h / 2)
  txt(ctx, 'EVERYDAY HOTEL', c.x, c.y, 28, '#fff9e8', 900)
  for (let i = 0; i < 5; i += 1) drawStar(ctx, c.x - 82 + i * 41, c.y - 38, 11, '#ffd35c')
  // Marquees bulbs along the bottom lip.
  for (let i = 0; i < 11; i += 1) {
    const b = P(left + 30 + i * 41, y, z + 22)
    ellipse(ctx, b.x, b.y, 5.5, 5.5, '#fff1b6', '#a2742c', 1.3)
    glow(ctx, b.x, b.y, 20, 'rgba(255, 232, 148, 0.3)')
  }
}

function drawCorridor(ctx, bx, fy, bw, fh) {
  // Corridor runner in the front strip of each floor.
  const y0 = fy + fh - 62
  faceY(ctx, bx + 130, bx + bw - 20, y0 + 44, 26, 30, '#1f6f80')
  for (let i = 0; i < 17; i += 1) {
    const sx = bx + 140 + i * 44
    faceY(ctx, sx, sx + 34, y0 + 44, 27, 29, i % 2 ? '#3c94a3' : '#2a7c8d')
  }
}

function drawElevator(ctx, fy) {
  const e = ELEVATOR
  // Shaft column through the floors.
  box(ctx, e.x, e.y, e.w, e.h, 0, 78, '#b98e59', '#caa06a', '#8e6a3e', '#4d3520', 2.2)
  // Shaft continues up behind each level.
  faceY(ctx, e.x, e.x + e.w, e.y, 78, 2600, '#6f5637', '#3f2c1a', 2)
  faceX(ctx, e.x + e.w, e.y, e.y + e.h, 78, 2600, '#584227', '#3a2816', 2)
  // Doors and floor badge.
  faceY(ctx, e.x + 8, e.x + e.w - 8, e.y + e.h, 4, 64, '#d9bd92', '#6d4c2b', 1.8)
  faceY(ctx, e.x + e.w / 2 - 1.5, e.x + e.w / 2 + 1.5, e.y + e.h, 4, 64, '#9a7449')
  const badge = P(e.x + e.w / 2, e.y + e.h, 80)
  const levelNum = Math.round((948 - fy) / 292) + 1
  rr(ctx, badge.x - 22, badge.y - 12, 44, 22, 7, '#1f6c9e', '#0f3e5c', 1.8)
  txt(ctx, `${levelNum}F`, badge.x, badge.y - 0.5, 10.5, '#fff8e6', 900)
}

function drawRoom(ctx, state, room, time, hover) {
  const data = state.roomState[room.id]
  const st = ROOM_STYLE[room.kind]
  const { x, y, w, h } = room
  const active = hover?.kind === 'room' && hover.id === room.id
  const hovered = hover?.kind === 'roomLock' && hover.id === room.id

  if (!data.unlocked) {
    // Dark shell awaiting renovation.
    box(ctx, x, y, w, h, 0, CUT_H, '#3a4460', '#2a3248', '#232b3e', '#141a28', 2.4)
    faceY(ctx, x, x + w, y, CUT_H, CUT_H + 74, '#34405e', '#131a29', 2.4)
    faceX(ctx, x, y, y + h, CUT_H, CUT_H + 74, '#28324c', '#131a29', 2.4)
    // Scaffolding.
    for (let i = 0; i < 4; i += 1) {
      const px = x + 22 + i * 60
      faceY(ctx, px, px + 5, y + 2, 20, CUT_H + 68, '#d9c8a2')
      const s = P(px, y + 2, 0)
      line(ctx, s.x, s.y - 20, s.x, s.y - CUT_H - 68, '#d9c8a2', 4.5)
      line(ctx, s.x, s.y - 46, s.x + 56, s.y - 46 - 56 * 0.18, '#cbb68c', 3.5)
      line(ctx, s.x, s.y - 74, s.x + 56, s.y - 74 - 56 * 0.18, '#cbb68c', 3.5)
    }
    // Price plate floating over the room.
    const c = P(x + w / 2, y + h / 2, 52)
    rr(ctx, c.x - 66, c.y - 36, 132, 66, 14, hovered ? '#ffe283' : '#f6c245', '#6b4417', 3)
    rr(ctx, c.x - 59, c.y - 30, 118, 24, 9, 'rgba(255,255,255,0.3)')
    txt(ctx, `$${room.cost}`, c.x, c.y - 12, 22, '#47300f', 900)
    txt(ctx, 'OPEN ROOM', c.x, c.y + 14, 9.5, '#6b4a1c', 900)
    drawPlaque(ctx, room, '#4b5878')
    return
  }

  // Floor plate.
  box(ctx, x, y, w, h, 0, CUT_H, st.floor, st.floorEdge, '#a98a5e', '#523a22', 2.2)
  // Back wall.
  faceY(ctx, x, x + w, y, CUT_H, CUT_H + WALL_H, st.wall, '#3a2822', 2.2)
  topFace(ctx, x, y, w, 12, CUT_H + WALL_H, st.wallTop, '#3a2822', 2)
  // Left wall.
  faceX(ctx, x, y, y + h, CUT_H, CUT_H + WALL_H, st.wallSide, '#3a2822', 2.2)
  topFace(ctx, x, y, 12, h, CUT_H + WALL_H, st.wallTop, '#3a2822', 2)
  // Wallpaper panels.
  for (let i = 0; i < 6; i += 1) {
    faceY(ctx, x + 18 + i * 36, x + 40 + i * 36, y, CUT_H + 18, CUT_H + WALL_H - 12, 'rgba(255,255,255,0.09)')
  }
  // Rug on the floor.
  topFace(ctx, x + 54, y + h - 118, w - 108, 74, CUT_H + 1, st.rug, '#3d2a22', 1.4)
  topFace(ctx, x + 64, y + h - 108, w - 128, 54, CUT_H + 2, 'rgba(255,255,255,0.2)')

  // Window on the back wall.
  const wx = x + 60
  faceY(ctx, wx, wx + 74, y + 1, CUT_H + 26, CUT_H + WALL_H - 12, '#bfe9fb', '#5b4130', 2.2)
  faceY(ctx, wx + 4, wx + 35, y + 1, CUT_H + 32, CUT_H + 52, 'rgba(255,255,255,0.55)')
  faceY(ctx, wx + 4, wx + 35, y + 1, CUT_H + 54, CUT_H + WALL_H - 18, 'rgba(255,255,255,0.3)')
  faceY(ctx, wx + 39, wx + 70, y + 1, CUT_H + 32, CUT_H + 52, 'rgba(255,255,255,0.3)')
  faceY(ctx, wx + 39, wx + 70, y + 1, CUT_H + 54, CUT_H + WALL_H - 18, 'rgba(255,255,255,0.5)')
  // Curtains.
  faceY(ctx, wx - 14, wx - 2, y + 2, CUT_H + 18, CUT_H + WALL_H - 6, st.curtain, '#6a4a24', 1.4)
  faceY(ctx, wx + 76, wx + 88, y + 2, CUT_H + 18, CUT_H + WALL_H - 6, st.curtain, '#6a4a24', 1.4)
  // Bathroom door on the back wall.
  faceY(ctx, x + w - 96, x + w - 50, y + 1, CUT_H + 2, CUT_H + WALL_H - 18, '#f2e7d2', '#6c5a45', 2)
  faceY(ctx, x + w - 90, x + w - 56, y + 2, CUT_H + 8, CUT_H + WALL_H - 24, '#e3eff0', '#93a7a8', 1.2)

  // ---- Depth-sorted furniture ----
  const strength = data.status

  // Headboard against the back wall.
  box(ctx, room.bedX - 56, room.bedY - 66, 112, 12, CUT_H, 46, st.bed, st.bed, '#1c5a66')
  // Bed base and mattress.
  box(ctx, room.bedX - 52, room.bedY - 54, 104, 78, CUT_H, 16, st.sheet, '#d9c8a8', '#b7a583')
  topFace(ctx, room.bedX - 48, room.bedY - 50, 96, 34, CUT_H + 17, st.sheet)
  // Pillows.
  box(ctx, room.bedX - 44, room.bedY - 48, 40, 22, CUT_H + 16, 9, st.pillow, '#e6dcc6', '#cbbfa6')
  box(ctx, room.bedX + 4, room.bedY - 48, 40, 22, CUT_H + 16, 9, st.pillow, '#e6dcc6', '#cbbfa6')
  // Blanket with fold.
  box(ctx, room.bedX - 50, room.bedY - 18, 100, 40, CUT_H + 16, 6, st.bed, st.bed, '#17515c', '#2a3a3c', 1.6)
  topFace(ctx, room.bedX - 44, room.bedY - 12, 88, 7, CUT_H + 23, 'rgba(255,255,255,0.34)')
  // Throw at the foot.
  box(ctx, room.bedX - 50, room.bedY + 26, 100, 14, CUT_H + 22, 4, st.curtain, st.curtain, '#a2742c', '#5b3f1c', 1.4)
  glow(ctx, P(room.bedX, room.bedY, CUT_H + 30).x, P(room.bedX, room.bedY, CUT_H + 30).y, 92, 'rgba(255,225,140,0.12)')

  // Nightstand + lamp.
  box(ctx, room.bedX + 66, room.bedY - 54, 34, 34, CUT_H, 34, '#c58b53', '#9a6638', '#744a27')
  box(ctx, room.bedX + 78, room.bedY - 44, 10, 10, CUT_H + 34, 6, '#ffe6a0', '#c49a4c', '#9a7838')
  box(ctx, room.bedX + 81, room.bedY - 41, 4, 4, CUT_H + 40, 16, '#fff1bd', '#e2c274', '#b5994e', '#7a5f2c', 1.2)
  glow(ctx, P(room.bedX + 83, room.bedY - 39, CUT_H + 58).x, P(room.bedX + 83, room.bedY - 39, CUT_H + 58).y, 56, 'rgba(255, 226, 132, 0.3)')

  // Bedside armchair (living corner) for suites and doubles.
  if (room.kind !== 'standard') {
    box(ctx, x + 26, y + h - 96, 46, 42, CUT_H, 24, '#3f8e88', '#2c6d69', '#1f514e')
    box(ctx, x + 26, y + h - 100, 46, 14, CUT_H + 24, 20, '#4fa39c', '#357e79', '#26605c')
  }

  // Occupant or tidy details.
  if (strength === 'occupied') {
    const remaining = Math.max(0, ROOM_KINDS[room.kind].stay - (data.timer || 0))
    // Sleeping guest under the blanket.
    const gp = P(room.bedX - 4, room.bedY - 34, CUT_H + 30)
    ellipse(ctx, gp.x, gp.y, 15, 13, ['#f4c69d', '#d99a70', '#ab6f4c', '#f9d8b6', '#80543d'][(data.guest?.skin || 0) % 5], '#413d3a', 2)
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(gp.x, gp.y - 5, 16, 10, 0, Math.PI, Math.PI * 2)
    ctx.fillStyle = ['#43332e', '#8d5e3c', '#d4a450', '#2b3338', '#ab503c'][(data.guest?.hair || 0) % 5]
    ctx.fill()
    ctx.restore()
    if (data.guest?.breakfast) {
      const bp = P(room.bedX - 34, room.bedY + 20, CUT_H + 28)
      rr(ctx, bp.x - 24, bp.y - 8, 48, 18, 6, '#fff4d8', '#7d5b36', 1.5)
      ellipse(ctx, bp.x - 12, bp.y + 1, 6, 5, '#f4c05a')
      ellipse(ctx, bp.x + 2, bp.y + 1, 6, 5, '#e2644f')
    }
    // Timer pill.
    const tp = P(x + w / 2, y + h - 4, CUT_H + 44)
    rr(ctx, tp.x - 42, tp.y - 14, 84, 26, 10, '#1f6c9e', '#123f5b', 1.8)
    txt(ctx, `STAYING ${Math.ceil(remaining)}s`, tp.x, tp.y - 1, 8.6, '#fff9e6', 900)
  } else if (strength === 'dirty') {
    // Messy sheet and towels.
    topFace(ctx, room.bedX - 44, room.bedY - 14, 54, 30, CUT_H + 24, '#fff6e4', '#c0ae8e', 1.3)
    topFace(ctx, room.bedX + 2, room.bedY + 4, 38, 24, CUT_H + 24, '#f3e1c2', '#c0ae8e', 1.2)
    const cp = P(room.bedX, room.bedY - 20, CUT_H + 56)
    const pulse = 0.55 + Math.sin(time * 4) * 0.2
    rr(ctx, cp.x - 46, cp.y - 14, 92, 28, 10, `rgba(255, 231, 128, ${0.78 + pulse * 0.2})`, '#6b4a24', 1.8)
    txt(ctx, 'CLEAN ME', cp.x, cp.y, 8.8, '#5a3f1a', 900)
    if (data.progress > 0) {
      rr(ctx, cp.x - 44, cp.y + 18, 88, 10, 5, 'rgba(19,28,44,0.75)')
      rr(ctx, cp.x - 42, cp.y + 20, 84 * data.progress, 6, 3, '#ffe16e')
    }
  } else {
    // Ready room: folded towels and sparkle.
    const tp = P(room.bedX - 26, room.bedY + 14, CUT_H + 28)
    rr(ctx, tp.x - 22, tp.y - 6, 44, 14, 5, '#ffffff', '#c2b08f', 1.3)
    rr(ctx, tp.x - 18, tp.y + 8, 36, 8, 4, '#ffd58a', '#c2b08f', 1.1)
    const sp = Math.sin(time * 3 + room.bedX) * 2
    ellipse(ctx, tp.x + 47, tp.y - 24 + sp, 5, 5, 'rgba(255,255,255,0.8)')
  }

  drawPlaque(ctx, room, active ? '#2f96a8' : '#1f6c9e')
  if (active) {
    const a = P(x, y + h, CUT_H + 6)
    const b = P(x + w, y + h, CUT_H + 6)
    const c = P(x + w, y, CUT_H + WALL_H + 6)
    const d = P(x, y, CUT_H + WALL_H + 6)
    ctx.setLineDash([10, 6])
    quad(ctx, a, b, c, d, null, 'rgba(255, 248, 210, 0.95)', 3)
    ctx.setLineDash([])
  }
}

function drawPlaque(ctx, room, color) {
  const p = P(room.x + room.w, room.y, CUT_H + WALL_H + 30)
  rr(ctx, p.x - 26, p.y - 14, 52, 26, 8, color, '#0e3550', 2)
  txt(ctx, room.id.replace('room-', '#'), p.x, p.y - 0.5, 11.5, '#fff8e8', 900)
}

function drawMezzanine(ctx, state, time) {
  void state
  void time
}

function drawLinenRoom(ctx, state, time, hover) {
  const r = LINEN_ROOM
  const active = hover?.kind === 'linen'
  const cream = '#f6ecd2'
  // Little storage room walls.
  faceY(ctx, r.x, r.x + r.w, r.y, CUT_H, CUT_H + 62, active ? '#9fe0dc' : '#c7ebe7', '#2f6a66', 2.2)
  faceX(ctx, r.x, r.y, r.y + r.h, CUT_H, CUT_H + 62, '#a7d8d4', '#2f6a66', 2.2)
  topFace(ctx, r.x, r.y, r.w, 8, CUT_H + 62, '#e2f6f3', '#2f6a66', 1.8)
  // Shelving with folded linen.
  for (let i = 0; i < 3; i += 1) {
    box(ctx, r.x + 8, r.y + 20 + i * 24, r.w - 16, 20, CUT_H, 12, cream, '#dccdaa', '#bfae88', '#7b6a49', 1.3)
    topFace(ctx, r.x + 12, r.y + 24 + i * 24, r.w - 24, 12, CUT_H + 13, i % 2 ? '#ffd48b' : '#f7bcd0')
  }
  const lp = P(r.x + r.w / 2, r.y + r.h, CUT_H + 70)
  rr(ctx, lp.x - 34, lp.y - 13, 68, 24, 8, '#127f7b', '#0a5150', 1.8)
  txt(ctx, 'LINEN', lp.x, lp.y - 1, 9.4, '#fff8e6', 900)
}

function drawLobby(ctx, state, time, hover) {
  const L = LOBBY
  const bx = L.x
  const by = L.y
  const bw = L.w
  const bh = L.h

  // Lobby floor plate with marble checker.
  box(ctx, bx, by, bw, bh, 0, CUT_H, '#f7ecd4', '#c9ab7c', '#a8885c', '#523a22', 2.4)
  ctx.save()
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 14; c += 1) {
      const tx = bx + 16 + c * 64 + (r % 2) * 32
      const ty = by + 30 + r * 46
      if (tx + 56 > bx + bw - 10) continue
      topFace(ctx, tx, ty, 56, 40, CUT_H + 1, (r + c) % 2 ? '#fdf5e2' : '#ecd9b2')
      const sp = P(tx + 12, ty + 10, CUT_H + 1)
      ellipse(ctx, sp.x, sp.y, 9, 4, 'rgba(255,255,255,0.55)')
    }
  }
  ctx.restore()
  // Big teal carpet in the lobby centre.
  topFace(ctx, bx + 262, by + 214, 430, 128, CUT_H + 2, '#1d7f8f', '#0f4a56', 2.2)
  topFace(ctx, bx + 276, by + 226, 402, 104, CUT_H + 3, '#27909f', '#3aa7b3', 1.4)
  for (let i = 0; i < 5; i += 1) {
    const dp = P(bx + 330 + i * 80, by + 278, CUT_H + 4)
    ellipse(ctx, dp.x, dp.y, 15, 8, 'rgba(255,255,255,0.14)')
  }

  // Reception feature wall along the lobby's back-left.
  faceY(ctx, RECEPTION.x - 34, RECEPTION.x + RECEPTION.w + 34, RECEPTION.y - 96, CUT_H, CUT_H + 128, '#1b6f95', '#0d3a52', 2.6)
  faceY(ctx, RECEPTION.x - 26, RECEPTION.x + RECEPTION.w + 26, RECEPTION.y - 95, CUT_H + 8, CUT_H + 120, '#2f97c4')
  // Framed pictures.
  for (let i = 0; i < 3; i += 1) {
    const fx = RECEPTION.x - 8 + i * 80
    faceY(ctx, fx, fx + 62, RECEPTION.y - 94, CUT_H + 44, CUT_H + 106, '#fff3d6', '#c9953f', 3)
    faceY(ctx, fx + 6, fx + 56, RECEPTION.y - 94, CUT_H + 50, CUT_H + 100, i % 2 ? '#a9e0ee' : '#ffd58f')
    const ip = P(fx + 31, RECEPTION.y - 94, CUT_H + 75)
    ellipse(ctx, ip.x, ip.y, 12, 9, i % 2 ? '#62b6d6' : '#e2705a')
  }
  // Chandelier glow.
  const ch = P(RECEPTION.x + RECEPTION.w - 44, RECEPTION.y - 92, CUT_H + 108)
  ellipse(ctx, ch.x, ch.y + 16, 26, 11, '#ffe6a0', '#c9953f', 2)
  glow(ctx, ch.x, ch.y + 20, 84, 'rgba(255, 228, 150, 0.32)')

  // Reception desk (3D counter) with sign and bell.
  box(ctx, RECEPTION.x, RECEPTION.y, RECEPTION.w, RECEPTION.h - 40, CUT_H, 40, '#f3e0ba', '#bd8050', '#8d5a30', '#4d2f18', 2.2)
  topFace(ctx, RECEPTION.x - 8, RECEPTION.y - 4, RECEPTION.w + 16, RECEPTION.h - 32, CUT_H + 41, '#fff1d0', '#5a3a20', 1.8)
  faceY(ctx, RECEPTION.x + 14, RECEPTION.x + RECEPTION.w - 14, RECEPTION.y + RECEPTION.h - 40, CUT_H + 8, CUT_H + 32, '#a4683a', '#5a3a20', 1.6)
  faceY(ctx, RECEPTION.x + 24, RECEPTION.x + RECEPTION.w - 24, RECEPTION.y + RECEPTION.h - 40, CUT_H + 12, CUT_H + 28, 'rgba(255,225,170,0.2)')
  // Reception sign on the desk front.
  const rp = P(RECEPTION.x + 70, RECEPTION.y + RECEPTION.h - 39, CUT_H + 18)
  rr(ctx, rp.x - 46, rp.y - 14, 92, 28, 9, '#f6c245', '#7a4f1a', 2)
  txt(ctx, 'RECEPTION', rp.x, rp.y, 10.5, '#4b3417', 900)
  // Bell.
  const bell = P(RECEPTION.x + 158, RECEPTION.y + 14, CUT_H + 55)
  ellipse(ctx, bell.x, bell.y + 4, 17, 9, '#ffe08a', '#8a6420', 2)
  ellipse(ctx, bell.x, bell.y - 4, 5, 5, '#fff3ba', '#8a6420', 1.3)
  // Key card rack.
  box(ctx, RECEPTION.x + RECEPTION.w - 52, RECEPTION.y + 22, 40, 26, CUT_H + 41, 14, '#d8a13f', '#b07f2a', '#8a611f', '#5c4014', 1.4)

  // Breakfast counter.
  box(ctx, BREAKFAST.x, BREAKFAST.y, BREAKFAST.w, BREAKFAST.h - 46, CUT_H, 34, '#f8e0ac', '#e0a252', '#b07833', '#5d3c17', 2.2)
  const bp = P(BREAKFAST.x + 60, BREAKFAST.y + BREAKFAST.h - 46, CUT_H + 18)
  rr(ctx, bp.x - 44, bp.y - 13, 88, 26, 8, '#ffd98a', '#6b4520', 1.8)
  txt(ctx, 'BREAKFAST', bp.x, bp.y, 9.4, '#54381a', 900)
  for (let i = 0; i < 4; i += 1) {
    const dx = BREAKFAST.x + 22 + i * 40
    const dy = BREAKFAST.y + 16
    box(ctx, dx, dy, 26, 18, CUT_H + 34, 5, '#fdeccb', '#d9bd8e', '#b99b6c', '#6d5632', 1.1)
    const dp = P(dx + 13, dy + 9, CUT_H + 40)
    ellipse(ctx, dp.x, dp.y, 7, 4.5, i % 2 ? '#f6b94c' : '#e8694f')
  }

  // Laundry room with machines.
  box(ctx, LAUNDRY.x, LAUNDRY.y, LAUNDRY.w, LAUNDRY.h - 46, CUT_H, 10, '#e7f6f5', '#bcd9d8', '#93b7b6', '#4d6d6d', 2)
  faceY(ctx, LAUNDRY.x, LAUNDRY.x + LAUNDRY.w, LAUNDRY.y, CUT_H, CUT_H + 58, '#cdeceb', '#3f7b80', 2.2)
  faceY(ctx, LAUNDRY.x - 4, LAUNDRY.x + LAUNDRY.w + 4, LAUNDRY.y, CUT_H + 46, CUT_H + 62, '#7fc9c6', '#2c6467', 1.8)
  const lp = P(LAUNDRY.x + LAUNDRY.w / 2, LAUNDRY.y, CUT_H + 54)
  txt(ctx, 'LAUNDRY', lp.x, lp.y, 9.4, '#1e4a4e', 900)
  for (let i = 0; i < 2; i += 1) {
    const mx = LAUNDRY.x + 18 + i * 76
    const my = LAUNDRY.y + 22
    box(ctx, mx, my, 58, 54, CUT_H + 10, 34, '#f7fdfd', '#e2efee', '#c4d9d8', '#56797a', 1.8)
    const door = P(mx + 29, my + 54, CUT_H + 27)
    ellipse(ctx, door.x, door.y, 17, 15, '#bfe8e5', '#5d8b89', 1.6)
    ellipse(ctx, door.x, door.y, 10, 9, '#f7fdfd', '#8fb4b2', 1.1)
  }

  // Lounge sofa cluster.
  box(ctx, LOUNGE.x, LOUNGE.y, LOUNGE.w, 68, CUT_H, 24, '#54b3ab', '#2f7c80', '#1f5c62', '#123c42', 2.2)
  box(ctx, LOUNGE.x, LOUNGE.y - 2, LOUNGE.w, 16, CUT_H + 24, 30, '#63c2ba', '#357f83', '#235f64', '#123c42', 2)
  for (let i = 0; i < 4; i += 1) {
    box(ctx, LOUNGE.x + 18 + i * 103, LOUNGE.y + 14, 82, 44, CUT_H + 24, 8, i % 2 ? '#ffc858' : '#ef7c5b', i % 2 ? '#e0a53c' : '#c95f42', i % 2 ? '#b98328' : '#a34b33', '#5b3f2d', 1.5)
  }
  // Coffee table.
  box(ctx, bx + 600, by + 218, 78, 46, CUT_H + 2, 22, '#f3e2bf', '#b5743f', '#8c5a2f', '#523418', 1.8)
  topFace(ctx, bx + 610, by + 226, 26, 20, CUT_H + 25, '#7fc6d6', '#3f6f7c', 1.2)
  topFace(ctx, bx + 642, by + 230, 22, 18, CUT_H + 25, '#f0a45c', '#8a5a2c', 1.1)

  // Potted palms around the lobby.
  ;[[bx + 26, by + 150], [bx + bw - 30, by + 130], [bx + 520, by + 92], [bx + bw - 36, by + bh - 70]].forEach(([px, py]) => drawPlant(ctx, px, py, CUT_H))

  drawCashSquare(ctx, state, time, hover)

  // Entrance mat and glass doors at the lobby front.
  topFace(ctx, bx + 590, by + bh - 46, 320, 42, CUT_H + 3, '#1c5f87', '#103b55', 1.8)
  const mat = P(bx + 750, by + bh - 25, CUT_H + 4)
  txt(ctx, 'W E L C O M E', mat.x, mat.y, 11.5, '#dff4fc', 900)
  const ent = P(ENTRANCE.x, by + bh, CUT_H)
  rr(ctx, ent.x - 26, ent.y - 4, 52, 46, 8, '#bfe6f2', '#3d6470', 2.2)
  line(ctx, ent.x, ent.y - 2, ent.x, ent.y + 40, '#3d6470', 2.2)
  glow(ctx, ent.x, ent.y + 22, 54, 'rgba(210, 244, 255, 0.24)')
}

function drawPlant(ctx, px, py, z) {
  box(ctx, px - 15, py - 15, 30, 26, z, 22, '#d08a50', '#a86a3a', '#84502a', '#57321a', 1.6)
  const c = P(px, py, z + 22)
  for (let i = 0; i < 6; i += 1) {
    const a = -2.2 + i * 0.46
    ellipse(ctx, c.x + Math.cos(a) * 22, c.y - 22 + Math.sin(a) * 20, 17, 8, i % 2 ? '#57b26d' : '#3b9259', '#2a6d45', 1)
  }
  line(ctx, c.x, c.y - 2, c.x + 2, c.y - 32, '#3b9259', 3.4)
}

function drawCashSquare(ctx, state, time, hover) {
  const { x, y, w, h } = CASH_SIGN
  const active = hover?.kind === 'cash'
  const pending = Math.floor(state.cashDesk || 0)
  const carried = Math.floor(state.player?.cargo?.cash || 0)
  const pulse = 0.5 + Math.sin(time * 3.4) * 0.16
  const base = P(x + w / 2, y + h / 2, 0)

  // Cash kiosk as a standing 3D sign.
  box(ctx, x, y, w, 30, 0, 10, '#8a5a30', '#6c4524', '#523418', '#33200f', 1.6)
  faceY(ctx, x, x + w, y, 10, 74, active ? '#ffe279' : '#1c7a4f', active ? '#7a5623' : '#0d4a2e', 2.6)
  faceY(ctx, x + 6, x + w - 6, y, 16, 66, active ? 'rgba(255,255,255,0.34)' : 'rgba(122, 226, 152, 0.24)')
  const cx = P(x + w / 2, y, 42).x
  const cy = P(x + w / 2, y, 42).y
  txt(ctx, 'CASH', cx, cy - 18, 8.6, active ? '#573f1c' : '#d9f8de', 900)
  txt(ctx, `$${Math.floor(state.money).toLocaleString('en-US')}`, cx, cy + 4, 17, active ? '#3d2c14' : '#fffbe2', 900)
  // Pile of green notes on the kiosk base.
  for (let i = 0; i < Math.min(5, Math.ceil(pending / 40)); i += 1) {
    const n = P(x + 12 + i * 12, y + 26, 14 + (i % 2) * 6)
    drawBanknote(ctx, n.x, n.y, -0.2 + i * 0.12)
  }
  if (pending > 0) {
    rr(ctx, cx - 50, cy + 40, 100, 25, 9, `rgba(45, 156, 92, ${0.86 + pulse * 0.12})`, '#d8ffe2', 1.8)
    txt(ctx, `$${pending} at desk`, cx, cy + 53, 9.4, '#fffce6', 900)
  }
  if (carried > 0) {
    rr(ctx, cx - 36, cy + 68, 72, 22, 8, '#fff6dc', '#6b4a2f', 1.6)
    txt(ctx, `$${carried} carried`, cx, cy + 79.5, 8.6, '#3d2c14', 900)
  }
  void base
  void h
  void CASH_PICKUP
}

function drawBanknote(ctx, x, y, angle) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  rr(ctx, -16, -8, 32, 16, 4, '#5cc280', '#1f6743', 1.4)
  rr(ctx, -12, -5, 24, 10, 3, '#93e0a6')
  ellipse(ctx, 0, 0, 4.6, 4.6, '#d6f5cd')
  txt(ctx, '$', 0, 0.5, 7.2, '#1f6b45', 900)
  ctx.restore()
}

function drawForecourt(ctx, state, time, hover) {
  // Pads and upgrade stalls on the forecourt in front of the lobby.
  drawPads(ctx, state, time, hover)
  // Guests waiting outside the entrance.
  state.lobbyGuests.forEach((guest, index) => {
    const bob = Math.abs(Math.sin(time * 6 + (guest.walkPhase || 0))) * 2
    const pos = P(guest.x, guest.y, 4)
    shadow(ctx, pos.x, pos.y + 28, 16, 6, 0.24)
    drawGuest(ctx, { ...guest, sx: pos.x, sy: pos.y - bob }, time)
    const gy = pos.y - bob - 84
    rr(ctx, pos.x - 30, gy, 60, 26, 10, '#fffaf0', '#3c4257', 1.8)
    txt(ctx, `${guest.nights}N`, pos.x, gy + 13, 11.5, PAL.ink, 900)
    ellipse(ctx, pos.x + 23, gy - 4, 8.5, 8.5, '#ffc247', '#3c4257', 1.4)
    txt(ctx, '!', pos.x + 23, gy - 4, 11, '#3c4257', 900)
    if (index === 0) {
      rr(ctx, pos.x - 42, gy - 36, 84, 24, 8, '#2fb6a8', '#0d4f4c', 1.8)
      txt(ctx, 'CHECK IN', pos.x, gy - 24, 8, '#fffaf0', 900)
    }
  })
}

function drawPads(ctx, state, time, hover) {
  ROOM_PADS.forEach((pad) => {
    const active = hover?.kind === 'roomPad' && hover.id === pad.id
    const ready = pad.id === 'linen' ? state.inventory.linens > 0 : true
    const pulse = ready ? 0.4 + Math.sin(time * 3.2 + pad.ax) * 0.14 : 0
    const x1 = pad.x
    const x2 = pad.x + pad.w
    const y = pad.y + pad.h / 2
    faceY(ctx, x1, x2, y + 6, 0, 8, active ? '#d99a35' : '#a97a3a', '#5d431f', 1.6)
    faceY(ctx, x1, x2, y, 8, 46, active ? '#ffe37e' : ready ? '#ffe8a8' : '#e6dcc4', active ? '#8a6420' : ready ? '#7d5a22' : '#7c7768', 2.2)
    faceY(ctx, x1 + 3, x2 - 3, y, 36, 44, `rgba(255,255,255,${0.18 + pulse})`)
    const c = P(pad.x + pad.w / 2, y, 26)
    txt(ctx, pad.label, c.x, c.y, 9.2, ready ? '#4d3316' : '#66685f', 900)
    topFace(ctx, pad.x, y - 9, pad.w, 18, 46, active ? '#fff0b0' : ready ? '#fff2cd' : '#efe6d0', '#8a6420', 1.4)
  })
  UPGRADE_PADS.forEach((pad) => {
    const active = hover?.kind === 'upgradePad' && hover.id === pad.id
    const y = pad.y + pad.h / 2
    faceY(ctx, pad.x, pad.x + pad.w, y, 0, 40, active ? '#ffeeae' : '#fff5dc', '#8c632c', 2)
    faceY(ctx, pad.x, pad.x + pad.w, y, 0, 10, '#b98a45', '#6d4d22', 1.4)
    const c = P(pad.x + pad.w / 2, y, 24)
    txt(ctx, pad.label, c.x, c.y, 7.8, '#5f4019', 900)
    topFace(ctx, pad.x, y - 9, pad.w, 18, 40, active ? '#ffe07a' : '#fff7e2', '#8c632c', 1.4)
  })
}

function drawGuest(ctx, guest, time) {
  const x = guest.sx
  const y = guest.sy
  const skins = ['#f4c69d', '#d99a70', '#ab6f4c', '#f9d8b6', '#80543d']
  const hairs = ['#43332e', '#8d5e3c', '#d4a450', '#2b3338', '#ab503c']
  const suits = ['#d7664c', '#3a8780', '#e0a843', '#756a96', '#4d7d5f']
  const skin = skins[(guest.skin || 0) % 5]
  const hair = hairs[(guest.hair || 0) % 5]
  const suit = suits[(guest.suit || 0) % 5]
  const stride = Math.sin(time * 8 + (guest.walkPhase || 0)) * 4.2
  drawLimb(ctx, x - 5, y + 10, 7, 20, stride * 0.06, '#3b4759')
  drawLimb(ctx, x + 5, y + 10, 7, 20, -stride * 0.06, '#3b4759')
  rr(ctx, x - 9, y + 28, 10, 5.5, 2.6, '#28303a')
  rr(ctx, x + 1, y + 28, 10, 5.5, 2.6, '#28303a')
  rr(ctx, x - 10, y - 17, 20, 31, 8, suit, '#2f3a48', 2)
  rr(ctx, x - 6, y - 15, 12, 7, 3, 'rgba(255,255,255,0.38)')
  line(ctx, x - 9, y - 7, x - 13, y + 6, skin, 4.3)
  line(ctx, x + 9, y - 7, x + 13, y + 6, skin, 4.3)
  // Suitcase.
  const bagX = x + 16
  const bagY = y + 2
  rr(ctx, bagX, bagY, 17, 24, 6, '#cf8646', '#4f3220', 1.8)
  rr(ctx, bagX + 2, bagY + 2, 13, 6, 3, 'rgba(255,255,255,0.26)')
  line(ctx, bagX + 5, bagY, bagX + 5, bagY - 9, '#4f3220', 2.3)
  line(ctx, bagX + 12, bagY, bagX + 12, bagY - 9, '#4f3220', 2.3)
  line(ctx, bagX + 5, bagY - 9, bagX + 12, bagY - 9, '#4f3220', 2.3)
  ellipse(ctx, x, y - 27, 12.5, 13.4, skin, '#413d3a', 2)
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(x, y - 34, 14.6, 11.6, 0, Math.PI, Math.PI * 2)
  ctx.fillStyle = hair
  ctx.fill()
  ctx.strokeStyle = '#413d3a'
  ctx.lineWidth = 1.7
  ctx.stroke()
  ctx.restore()
}

function drawStaff(ctx, state, time) {
  const colors = {
    housekeeper: { shirt: '#2fa8a4', cap: '#f7e2b6', label: 'HOUSE' },
    porter: { shirt: '#d09a3a', cap: '#fae9c2', label: 'PORTER' },
    receptionist: { shirt: '#2f78ad', cap: '#ffd15e', label: 'DESK' },
  }
  Object.entries(state.staffUnits || {}).forEach(([role, units]) => {
    units.forEach((unit, index) => {
      const paint = colors[role]
      let wx = unit.x
      let wy = unit.y
      if (role === 'housekeeper') {
        wx = 320 + Math.sin(time * 0.4 + index * 2) * 120
        wy = 1290 + Math.cos(time * 0.6 + index) * 16
      } else if (role === 'porter') {
        wx = 560 + Math.sin(time * 0.6 + index * 1.8) * 120
        wy = 1590 + Math.cos(time * 0.7 + index) * 18
      } else {
        wx = RECEPTION.x + 150 + Math.sin(time * 1.8 + index) * 6
        wy = RECEPTION.y + 26
      }
      const p = P(wx, wy, 26)
      const stride = Math.sin(time * 7 + index * 1.7) * 4
      shadow(ctx, p.x, p.y + 26, 15, 5, 0.22)
      if (role !== 'receptionist') {
        drawLimb(ctx, p.x - 4.5, p.y + 10, 6.5, 19, stride * 0.055, '#3b4e59')
        drawLimb(ctx, p.x + 4.5, p.y + 10, 6.5, 19, -stride * 0.055, '#3b4e59')
      }
      rr(ctx, p.x - 10, p.y - 16, 20, 31, 8, paint.shirt, '#32414a', 2)
      rr(ctx, p.x - 6, p.y - 2, 12, 10, 3, 'rgba(255,255,255,0.7)')
      ellipse(ctx, p.x, p.y - 26, 12.5, 13.4, '#e5b690', '#413d3a', 2)
      rr(ctx, p.x - 14, p.y - 40, 28, 9, 5, paint.cap, '#413d3a', 1.7)
      rr(ctx, p.x - 15, p.y + 26, 30, 13, 4, '#293747')
      txt(ctx, paint.label, p.x, p.y + 32.5, 4.8, '#fff7e2', 900)
    })
  })
}

function drawPlayer(ctx, state, time) {
  const p = state.player
  const pos = P(p.x, p.y, 22)
  const stride = p.moving ? Math.sin(time * 9 + p.walkPhase) * 4.4 : 0
  const bob = p.moving ? Math.abs(Math.sin(time * 9 + p.walkPhase)) * 1.8 : Math.sin(time * 2) * 0.8
  const f = p.facing || 1
  const x = pos.x
  const y = pos.y - bob
  shadow(ctx, x, y + 28, 18, 7, 0.3)
  drawLimb(ctx, x - 4.5, y + 10, 7, 20, stride * 0.06, '#2c3a50')
  drawLimb(ctx, x + 4.5, y + 10, 7, 20, -stride * 0.06, '#2c3a50')
  rr(ctx, x - 9.5, y + 27, 10, 5.5, 2.7, '#222e3a')
  rr(ctx, x + 0.5, y + 27, 10, 5.5, 2.7, '#222e3a')
  // Manager uniform.
  rr(ctx, x - 11, y - 18, 22, 34, 9, '#2f6ea8', '#14334f', 2.2)
  rr(ctx, x - 8, y - 6, 16, 20, 5, '#fbf2dc')
  line(ctx, x, y - 10, x, y + 12, 'rgba(20,50,80,0.5)', 1.4)
  ellipse(ctx, x, y - 2, 1.6, 1.6, '#ffcf5c')
  ellipse(ctx, x, y + 4, 1.6, 1.6, '#ffcf5c')
  rr(ctx, x - 4, y - 17, 8, 8, 3, '#ef6147')
  line(ctx, x - 11, y - 8, x - 15, y + 5, '#edbf98', 4.5)
  line(ctx, x + 11, y - 8, x + 17 * f, y + 6, '#edbf98', 4.5)
  rr(ctx, x + 17 * f - 6, y + 3, 13, 15, 3.5, '#ffd15c', '#7a5a2a', 1.4)
  ellipse(ctx, x, y - 27, 13.5, 14.4, '#ecc09a', '#3e3a36', 2.2)
  // Concierge cap.
  rr(ctx, x - 15, y - 43, 30, 10, 5, '#ffcf5c', '#6d4f1f', 1.8)
  rr(ctx, x - 9, y - 49, 18, 9, 4.5, '#ffcf5c', '#6d4f1f', 1.6)
  ellipse(ctx, x, y - 42, 4, 4, '#2f6f9e', '#173f5b', 1.2)
  if (p.workSwing > 0) {
    ctx.save()
    ctx.globalAlpha = 0.55 * (p.workSwing / 0.42)
    ctx.strokeStyle = '#ffe680'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.arc(x - f * 22, y - 4, 30, -0.9, 0.35)
    ctx.stroke()
    ctx.restore()
  }
  const total = Object.values(p.cargo || {}).reduce((sum, value) => sum + value, 0)
  const max = 6 + 4 + 120 + (state.upgrades?.cargo || 0) * 46
  rr(ctx, x - 32, y - 80, 64, 19, 9, 'rgba(17, 31, 51, 0.84)', 'rgba(255,255,255,0.24)', 1.2)
  txt(ctx, `TROLLEY ${total}/${max}`, x, y - 70.5, 7.6, '#fff4d2', 900)
}

function drawLimb(ctx, x, y, w, h, angle, fill) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  rr(ctx, -w / 2, 0, w, h, w / 2, fill, '#26333f', 1.8)
  ctx.restore()
}

function drawStar(ctx, x, y, r, fill) {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45
    const a = (Math.PI / 5) * i - Math.PI / 2
    const px = Math.cos(a) * rad
    const py = Math.sin(a) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = '#7a5620'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.restore()
}

function drawEffects(ctx, state) {
  for (const float of state.floats) {
    const p = float.t / float.life
    ctx.save()
    ctx.globalAlpha = Math.max(0, 1 - p * p)
    const fp = P(float.x, float.y, 40)
    const y = fp.y - p * 40
    ctx.font = '900 12px "Nunito", sans-serif'
    const width = ctx.measureText(float.text).width + 24
    rr(ctx, fp.x - width / 2, y - 14, width, 28, 13, float.tone === 'money' ? '#86dd98' : '#fff8e8', '#26304a', 1.8)
    txt(ctx, float.text, fp.x, y, 12, PAL.ink, 900)
    ctx.restore()
  }
  for (const particle of state.particles) {
    const p = particle.t / particle.life
    const pp = P(particle.x, particle.y, 24)
    ctx.save()
    ctx.globalAlpha = 1 - p
    ctx.translate(pp.x, pp.y)
    if (particle.kind === 'spark') {
      line(ctx, -particle.size, 0, particle.size, 0, particle.color, 2)
      line(ctx, 0, -particle.size, 0, particle.size, particle.color, 2)
    } else if (particle.kind === 'note') {
      rr(ctx, -6, -3.5, 12, 7, 2, '#6ad187', '#1f6844', 1)
    } else {
      ellipse(ctx, 0, 0, particle.size * (1 - p * 0.35), particle.size * (1 - p * 0.35), particle.color)
    }
    ctx.restore()
  }
}

function drawAtmosphere(ctx, state, time) {
  // Slow day-night cycle: warm morning, bright noon, amber dusk, cool night.
  const cycle = (Math.sin(time / 45) + 1) / 2
  const night = Math.max(0, Math.sin(time / 45 + 1.2)) * 0.55
  ctx.save()
  ctx.globalCompositeOperation = 'overlay'
  ctx.fillStyle = `rgba(255, 186, 110, ${0.05 + cycle * 0.09})`
  ctx.fillRect(-2000, -2000, 6000, 6000)
  ctx.restore()
  if (night > 0.02) {
    ctx.save()
    ctx.fillStyle = `rgba(24, 40, 92, ${night * 0.34})`
    ctx.fillRect(-2000, -2000, 6000, 6000)
    ctx.restore()
  }

  // Soft dust and a slow warm light pass.
  ctx.save()
  for (let i = 0; i < 40; i += 1) {
    const x = 60 + ((i * 191 + time * (6 + (i % 4) * 3)) % 900)
    const y = 120 + ((i * 227 + Math.sin(time * 0.6 + i) * 40) % 1400)
    ctx.globalAlpha = 0.1 + Math.sin(time * 1.3 + i) * 0.05
    ellipse(ctx, x, y, 2 + (i % 3), 2 + (i % 3), '#fff3c4')
  }
  ctx.restore()
  // Lamp glow from the lobby and open rooms.
  ROOMS.forEach((room) => {
    const d = state.roomState[room.id]
    if (!d?.unlocked) return
    const lp = P(room.bedX + 80, room.bedY - 40, CUT_H + 64)
    const flicker = 0.1 + Math.sin(time * 7.3 + room.bedX) * 0.03
    glow(ctx, lp.x, lp.y, 90, `rgba(255, 224, 140, ${flicker + night * 0.2})`)
  })
  const rp = P(RECEPTION.x + RECEPTION.w - 44, RECEPTION.y - 90, CUT_H + 110)
  const lobbyFlicker = 0.13 + Math.sin(time * 5.1) * 0.03
  glow(ctx, rp.x, rp.y, 170, `rgba(255, 228, 150, ${lobbyFlicker + night * 0.22})`)
}

function drawVision(ctx) {
  const pad = 60
  const size = VIEW.w - pad * 2
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = 'rgba(7, 16, 30, 0.72)'
  ctx.beginPath()
  ctx.rect(0, 0, VIEW.w, VIEW.h)
  ctx.roundRect(pad, pad, size, size, 28)
  ctx.fill('evenodd')
  ctx.strokeStyle = 'rgba(255, 232, 150, 0.18)'
  ctx.lineWidth = 16
  ctx.beginPath()
  ctx.roundRect(pad - 6, pad - 6, size + 12, size + 12, 32)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255, 244, 200, 0.8)'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.roundRect(pad, pad, size, size, 28)
  ctx.stroke()
  ctx.restore()
}

function drawArrowPins(ctx, state) {
  const pp = P(state.player.x, state.player.y, 22)
  const targets = []
  const dirty = ROOMS.find((r) => state.roomState[r.id].unlocked && state.roomState[r.id].status === 'dirty')
  if (dirty) targets.push({ x: dirty.bedX, y: dirty.bedY, label: 'CLEAN', color: '#3fb7ac' })
  else if (state.lobbyGuests.length) targets.push({ x: RECEPTION.x + 130, y: RECEPTION.y, label: 'CHECK IN', color: '#ffc247' })
  if ((state.cashDesk || 0) > 0) targets.push({ x: CASH_SIGN.x + 39, y: CASH_SIGN.y + 50, label: `$${Math.floor(state.cashDesk)}`, color: '#43c274' })
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  targets.forEach((t) => {
    const tp = P(t.x, t.y, 30)
    const dx = tp.x - pp.x
    const dy = tp.y - pp.y
    if (Math.hypot(dx, dy) < 190) return
    const ang = Math.atan2(dy, dx)
    const ax = VIEW.w / 2 + Math.cos(ang) * 310
    const ay = VIEW.h / 2 + Math.sin(ang) * 310
    ctx.save()
    ctx.translate(ax, ay)
    ctx.rotate(ang)
    ctx.beginPath()
    ctx.moveTo(16, 0)
    ctx.lineTo(-6, -9)
    ctx.lineTo(-6, 9)
    ctx.closePath()
    ctx.fillStyle = t.color
    ctx.fill()
    ctx.strokeStyle = 'rgba(20,32,50,0.7)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
    rr(ctx, ax - 28, ay - 34, 56, 20, 7, 'rgba(20,34,52,0.82)')
    txt(ctx, t.label, ax, ay - 24, 8, '#fff6dd', 900)
  })
  ctx.restore()
}
