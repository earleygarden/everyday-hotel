export const WORLD = { w: 1000, h: 1640 }
export const VIEW = { w: 1000, h: 1000 }
export const ROOM_RATE = 40

// The hotel is a vertical cutaway building. Reception and the lobby sit at the
// front (bottom); the guest floors stack upward behind it.
export const BUILDING = { x: 34, y: 64, w: 932, h: 1540 }

export const FLOOR_HEIGHT = { lobby: 330, room: 292 }
export const FLOORS = [
  { id: 'floor-4', level: 4, y: 64, h: 292, rooms: ['room-8', 'room-7', 'room-6'] },
  { id: 'floor-3', level: 3, y: 356, h: 292, rooms: ['room-5', 'room-4', 'room-3'] },
  { id: 'floor-2', level: 2, y: 648, h: 292, rooms: ['room-2', 'room-1', 'room-0'] },
  { id: 'floor-1', level: 1, y: 940, h: 292, rooms: [] },
]

export const LOBBY = { x: 34, y: 1232, w: 932, h: 372 }

export const ROOM_KINDS = {
  standard: { label: 'Standard', upkeep: 18, stay: 24, pay: 40, unlock: 0 },
  double: { label: 'Double', upkeep: 26, stay: 28, pay: 62, unlock: 260 },
  suite: { label: 'Suite', upkeep: 38, stay: 32, pay: 95, unlock: 640 },
}

const roomSize = { w: 240, h: 236 }
const ROOM_SLOTS = [
  { x: 126, y: 0, w: 240, h: 236 },
  { x: 392, y: 0, w: 240, h: 236 },
  { x: 658, y: 0, w: 240, h: 236 },
]

const floorTop = (index) => FLOORS[index].y + 40

export const ROOMS = [
  { id: 'room-0', x: ROOM_SLOTS[0].x, y: floorTop(2), w: roomSize.w, h: roomSize.h, kind: 'standard', cost: 0, bedX: ROOM_SLOTS[0].x + 170, bedY: floorTop(2) + 128 },
  { id: 'room-1', x: ROOM_SLOTS[1].x, y: floorTop(2), w: roomSize.w, h: roomSize.h, kind: 'standard', cost: 0, bedX: ROOM_SLOTS[1].x + 170, bedY: floorTop(2) + 128 },
  { id: 'room-2', x: ROOM_SLOTS[2].x, y: floorTop(2), w: roomSize.w, h: roomSize.h, kind: 'standard', cost: 90, bedX: ROOM_SLOTS[2].x + 170, bedY: floorTop(2) + 128 },
  { id: 'room-3', x: ROOM_SLOTS[0].x, y: floorTop(1), w: roomSize.w, h: roomSize.h, kind: 'double', cost: 180, bedX: ROOM_SLOTS[0].x + 170, bedY: floorTop(1) + 128 },
  { id: 'room-4', x: ROOM_SLOTS[1].x, y: floorTop(1), w: roomSize.w, h: roomSize.h, kind: 'double', cost: 280, bedX: ROOM_SLOTS[1].x + 170, bedY: floorTop(1) + 128 },
  { id: 'room-5', x: ROOM_SLOTS[2].x, y: floorTop(1), w: roomSize.w, h: roomSize.h, kind: 'double', cost: 420, bedX: ROOM_SLOTS[2].x + 170, bedY: floorTop(1) + 128 },
  { id: 'room-6', x: ROOM_SLOTS[0].x, y: floorTop(0), w: roomSize.w, h: roomSize.h, kind: 'suite', cost: 620, bedX: ROOM_SLOTS[0].x + 170, bedY: floorTop(0) + 128 },
  { id: 'room-7', x: ROOM_SLOTS[1].x, y: floorTop(0), w: roomSize.w, h: roomSize.h, kind: 'suite', cost: 880, bedX: ROOM_SLOTS[1].x + 170, bedY: floorTop(0) + 128 },
  { id: 'room-8', x: ROOM_SLOTS[2].x, y: floorTop(0), w: roomSize.w, h: roomSize.h, kind: 'suite', cost: 1200, bedX: ROOM_SLOTS[2].x + 170, bedY: floorTop(0) + 128 },
]

export const ELEVATOR = { x: 42, y: 100, w: 72, h: 108 }
export const LINEN_ROOM = { x: 478, y: 1362, w: 84, h: 104 }

export const RECEPTION = { x: 600, y: 1356, w: 250, h: 104 }
export const CASH_SIGN = { x: 872, y: 1318, w: 78, h: 96 }
export const CASH_PICKUP = { x: 902, y: 1404 }

export const BREAKFAST = { x: 72, y: 1340, w: 196, h: 112 }
export const LAUNDRY = { x: 286, y: 1340, w: 176, h: 112 }

export const LOUNGE = { x: 92, y: 1500, w: 430, h: 78 }
export const ENTRANCE = { x: 754, y: 1620 }

export const ROOM_PADS = [
  { id: 'unlock', x: 506, y: 1244, w: 96, h: 40, ax: 554, ay: 1264, label: 'UNLOCK' },
  { id: 'linen', x: 378, y: 1472, w: 96, h: 40, ax: 426, ay: 1492, label: 'LINENS' },
  { id: 'tray', x: 618, y: 1468, w: 96, h: 40, ax: 666, ay: 1488, label: 'TRAY' },
  { id: 'cash', x: 852, y: 1428, w: 96, h: 40, ax: 900, ay: 1448, label: 'CASH' },
]

export const UPGRADE_PADS = [
  { id: 'beds', x: 66, y: 1250, w: 88, h: 52, ax: 110, ay: 1276, label: 'BEDS' },
  { id: 'linen', x: 162, y: 1250, w: 88, h: 52, ax: 206, ay: 1276, label: 'LINEN' },
  { id: 'kitchen', x: 258, y: 1250, w: 88, h: 52, ax: 302, ay: 1276, label: 'BREAKFAST' },
  { id: 'lobby', x: 354, y: 1250, w: 88, h: 52, ax: 398, ay: 1276, label: 'LOBBY' },
]

export const GUEST_SPOTS = [
  { x: 800, y: 1600 },
  { x: 860, y: 1600 },
  { x: 916, y: 1600 },
]

export const RECEPTION_SERVICES = [
  { x: 648, y: 1358 },
  { x: 700, y: 1358 },
  { x: 756, y: 1358 },
]

export const STAFF_HOMES = {
  housekeeper: { x: 420, y: 1576 },
  receptionist: { x: 700, y: 1462 },
  porter: { x: 300, y: 1540 },
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// True isometric projection shared by the renderer and the click handler.
// x runs down-right, y runs down-left, z lifts straight up on screen.
// 3/4 dimetric view: x reads left-right, y recedes up-screen at an angle, z is up.
export const ISO = { x: 0.94, kx: 0.4, ky: 0.62, kz: 0.86 }

export function project(x, y, z = 0) {
  return { x: x * ISO.x + y * ISO.kx, y: y * ISO.ky - z * ISO.kz }
}

export function unproject(sx, sy) {
  const y = sy / ISO.ky
  return { x: (sx - y * ISO.kx) / ISO.x, y }
}
