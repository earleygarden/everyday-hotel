import {
  BREAKFAST,
  CASH_PICKUP,
  CASH_SIGN,
  ELEVATOR,
  ENTRANCE,
  GUEST_SPOTS,
  LAUNDRY,
  LINEN_ROOM,
  LOBBY,
  LOUNGE,
  RECEPTION,
  ROOM_PADS,
  ROOM_RATE,
  ROOM_KINDS,
  ROOMS,
  STAFF_HOMES,
  WORLD,
} from './layout.js'

export const STORAGE_KEY = 'slice-and-soil-hotel-v1'
export const MAX_GUESTS = 8
export const PLAYER_SPEED = 182
export const PLAYER_START = { x: 500, y: 1420 }
export const VISION_HALF = 270

export const STAFF_DEFS = [
  { id: 'housekeeper', name: 'Housekeeper', role: 'Cleans rooms & restocks linens', icon: 'Brush', baseCost: 160, costScale: 1.72, description: 'Turns over messy rooms and keeps fresh linens on hand.' },
  { id: 'porter', name: 'Bell Porter', role: 'Carries breakfast & guest luggage', icon: 'Luggage', baseCost: 230, costScale: 1.78, description: 'Walks breakfast trays to rooms and helps guests settle in.' },
  { id: 'receptionist', name: 'Front Clerk', role: 'Checks guests in and takes payment', icon: 'ConciergeBell', baseCost: 320, costScale: 1.82, description: 'Runs the reception desk and collects room payments.' },
]

export const UPGRADES = [
  { id: 'comfort', name: 'Plush Bedding', desc: 'Rooms clean quicker and guests pay 12% more.', icon: 'BedDouble' },
  { id: 'linen', name: 'Fresh Linen Cart', desc: 'Housekeeping holds more linens and restocks faster.', icon: 'Luggage' },
  { id: 'kitchen', name: 'Better Breakfast', desc: 'Breakfast service earns bonus tips.', icon: 'Coffee' },
  { id: 'lobby', name: 'Lobby Comforts', desc: 'Guests wait more patiently and tip more at check-in.', icon: 'Armchair' },
  { id: 'marketing', name: 'Travel Board', desc: 'More guests arrive each hour.', icon: 'TrendingUp' },
  { id: 'cargo', name: 'Service Trolley', desc: 'You carry more linens, trays and cash per trip.', icon: 'Package' },
  { id: 'speed', name: 'Quiet Sneakers', desc: 'Walk faster around the hotel.', icon: 'Wind' },
]

export const UPGRADE_COSTS = [80, 150, 260, 410, 600, 850, 1180, 1600]

const CARGO_BASE = { linens: 6, trays: 4, cash: 120 }
const CARGO_STEP = { linens: 3, trays: 3, cash: 40 }
const CARGO_TYPES = Object.keys(CARGO_BASE)

export function carryCapacity(state, type = 'linens') {
  const level = Math.max(0, state.upgrades?.cargo || 0)
  return (CARGO_BASE[type] || 6) + level * (CARGO_STEP[type] || 3)
}

export function totalCarryCapacity(state) {
  return CARGO_TYPES.reduce((sum, type) => sum + carryCapacity(state, type), 0)
}

export function playerCargoCount(state) {
  return CARGO_TYPES.reduce((sum, type) => sum + (state.player?.cargo?.[type] || 0), 0)
}

export function createInitialState() {
  return {
    money: 140,
    cashDesk: 0,
    earned: 0,
    checkedIn: 0,
    roomsCleaned: 0,
    player: {
      x: PLAYER_START.x,
      y: PLAYER_START.y,
      facing: 1,
      facingX: 0,
      facingY: 1,
      walkPhase: 0,
      moving: false,
      workCooldown: 0,
      workSwing: 0,
      cargo: { linens: 0, trays: 0, cash: 0 },
    },
    inventory: { linens: 2, trays: 0 },
    roomState: Object.fromEntries(ROOMS.map((room) => [room.id, {
      unlocked: room.cost === 0,
      status: room.cost === 0 ? (room.id === 'room-1' ? 'clean' : 'dirty') : 'locked',
      guest: null,
      timer: 0,
      progress: 0,
      paid: false,
    }])),
    guests: [],
    lobbyGuests: [],
    staff: { housekeeper: { level: 0, timer: 0 }, porter: { level: 0, timer: 0 }, receptionist: { level: 0, timer: 0 } },
    upgrades: Object.fromEntries(UPGRADES.map((item) => [item.id, 0])),
    staffUnits: { housekeeper: [], porter: [], receptionist: [] },
    particles: [],
    floats: [],
    spawnTimer: 3,
    tutorial: { completed: { clean: false, unlock: false, checkin: false, breakfast: false, collect: false, hire: false } },
    settings: { sound: true },
    stats: { playSeconds: 0, lastSavedAt: Date.now() },
    nextGuestId: 1,
    nextStaffId: 1,
  }
}

export function hydrateState(saved) {
  const fresh = createInitialState()
  if (!saved || typeof saved !== 'object') return fresh
  const state = {
    ...fresh,
    ...saved,
    player: { ...fresh.player, ...(saved.player || {}), cargo: { ...fresh.player.cargo, ...(saved.player?.cargo || {}) } },
    inventory: { ...fresh.inventory, ...(saved.inventory || {}) },
    staff: {
      housekeeper: { ...fresh.staff.housekeeper, ...(saved.staff?.housekeeper || {}) },
      porter: { ...fresh.staff.porter, ...(saved.staff?.porter || {}) },
      receptionist: { ...fresh.staff.receptionist, ...(saved.staff?.receptionist || {}) },
    },
    upgrades: { ...fresh.upgrades, ...(saved.upgrades || {}) },
    tutorial: { ...fresh.tutorial, ...(saved.tutorial || {}), completed: { ...fresh.tutorial.completed, ...(saved.tutorial?.completed || {}) } },
    settings: { ...fresh.settings, ...(saved.settings || {}) },
    stats: { ...fresh.stats, ...(saved.stats || {}) },
    roomState: {},
    staffUnits: fresh.staffUnits,
    particles: [],
    floats: [],
    guests: (saved.guests || []).slice(0, MAX_GUESTS),
    lobbyGuests: (saved.lobbyGuests || []).slice(0, 4),
  }
  for (const room of ROOMS) state.roomState[room.id] = { ...fresh.roomState[room.id], ...(saved.roomState?.[room.id] || {}) }
  state.player.x = clamp(Number(state.player.x) || PLAYER_START.x, 40, WORLD.w - 40)
  state.player.y = clamp(Number(state.player.y) || PLAYER_START.y, 96, WORLD.h - 40)
  for (const type of CARGO_TYPES) {
    state.player.cargo[type] = clamp(state.player.cargo[type] || 0, 0, carryCapacity(state, type))
  }
  state.nextGuestId = Math.max(saved.nextGuestId || 1, ...state.guests.map((guest) => (guest.id || 0) + 1), ...state.lobbyGuests.map((guest) => (guest.id || 0) + 1))
  state.nextStaffId = Math.max(saved.nextStaffId || 1)
  return state
}

export function gameSnapshot(state) {
  return { ...state, particles: [], floats: [], stats: { ...state.stats, lastSavedAt: Date.now() } }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

export function totalStock(state, type) {
  return (state.player?.cargo?.[type] || 0) + (state.inventory?.[type] || 0)
}

export function currentEquipment(state) {
  return { id: 'sickle', name: 'Housekeeping Kit', short: 'Kit' }
}

export function canReach(state, x, y, radius = 104) {
  return Math.hypot(state.player.x - x, state.player.y - y) <= radius
}

export function unlockedRooms(state) {
  return ROOMS.filter((room) => state.roomState[room.id]?.unlocked)
}

function solidRects() {
  return [
    { x: RECEPTION.x, y: RECEPTION.y, w: RECEPTION.w, h: RECEPTION.h },
    { x: BREAKFAST.x, y: BREAKFAST.y, w: BREAKFAST.w, h: BREAKFAST.h },
    { x: LAUNDRY.x, y: LAUNDRY.y, w: LAUNDRY.w, h: LAUNDRY.h },
    { x: ELEVATOR.x, y: ELEVATOR.y, w: ELEVATOR.w, h: ELEVATOR.h },
    { x: LINEN_ROOM.x, y: LINEN_ROOM.y, w: LINEN_ROOM.w, h: LINEN_ROOM.h },
  ]
}

export function movePlayer(state, dx, dy, dt) {
  const player = state.player
  const length = Math.hypot(dx, dy)
  player.moving = length > 0.01
  if (!player.moving) return false
  const nx = dx / length
  const ny = dy / length
  const load = playerCargoCount(state) / Math.max(1, totalCarryCapacity(state))
  const speed = PLAYER_SPEED * (1 + 0.07 * (state.upgrades.speed || 0)) * (1 - load * 0.12)
  const step = speed * Math.min(dt, 0.1)
  const nextX = clamp(player.x + nx * step, 46, WORLD.w - 46)
  const nextY = clamp(player.y + ny * step, 96, WORLD.h - 34)
  const blocked = (x, y) => solidRects().some((rect) => (
    x > rect.x - 8 && x < rect.x + rect.w + 8 && y > rect.y - 8 && y < rect.y + rect.h + 8
  ))
  const escaping = blocked(player.x, player.y)
  if (!blocked(nextX, nextY) || escaping) {
    player.x = nextX
    player.y = nextY
  } else if (!blocked(nextX, player.y)) {
    player.x = nextX
  } else if (!blocked(player.x, nextY)) {
    player.y = nextY
  }
  player.facingX = nx
  player.facingY = ny
  if (Math.abs(nx) > 0.05) player.facing = nx > 0 ? 1 : -1
  player.walkPhase += dt * 10
  return true
}

export function updatePlayerActivity(state, dt) {
  const player = state.player
  const step = Math.min(dt, 0.1)
  player.workCooldown = Math.max(0, player.workCooldown - step)
  player.workSwing = Math.max(0, player.workSwing - step)
  if (!player.moving) return
  const room = ROOMS.find((item) => {
    const data = state.roomState[item.id]
    if (!data || !data.unlocked || data.status !== 'dirty') return false
    return player.x > item.x && player.x < item.x + item.w && player.y > item.y && player.y < item.y + item.h
  })
  if (!room) return
  if (totalStock(state, 'linens') <= 0) return
  const data = state.roomState[room.id]
  const speed = (1 + 0.12 * (state.upgrades.linen || 0)) * (1 + 0.1 * (state.upgrades.comfort || 0))
  data.progress = Math.min(1, (data.progress || 0) + step * 0.62 * speed)
  if (player.workCooldown <= 0) {
    player.workSwing = 0.4
    player.workCooldown = 0.18
    addParticles(state, player.x, player.y - 6, '#cfeef2', 2, 'spark')
  }
  if (data.progress >= 1) {
    const usedCargo = state.player.cargo.linens > 0
    if (usedCargo) state.player.cargo.linens -= 1
    else state.inventory.linens = Math.max(0, state.inventory.linens - 1)
    data.status = 'clean'
    data.progress = 0
    state.roomsCleaned += 1
    markTutorial(state, 'clean')
    addFloat(state, room.bedX, room.bedY - 40, 'Room spotless', 'money')
    addParticles(state, room.bedX, room.bedY, '#8fe3d6', 14, 'spark')
  }
}

export function cleanRoom(state, roomId, requireProximity = false) {
  const room = ROOMS.find((item) => item.id === roomId)
  const data = state.roomState[roomId]
  if (!room || !data || data.status !== 'dirty') return false
  if (requireProximity && !canReach(state, room.bedX, room.bedY, 180)) return false
  if (totalStock(state, 'linens') <= 0) return false
  const usedCargo = state.player.cargo.linens > 0
  if (usedCargo) state.player.cargo.linens -= 1
  else state.inventory.linens = Math.max(0, state.inventory.linens - 1)
  data.status = 'clean'
  data.progress = 0
  state.roomsCleaned += 1
  markTutorial(state, 'clean')
  addFloat(state, room.bedX, room.bedY - 40, 'Room cleaned', 'money')
  addParticles(state, room.bedX, room.bedY, '#8fe3d6', 14, 'spark')
  return true
}

export function unlockCost(state, roomId) {
  const room = ROOMS.find((item) => item.id === roomId)
  if (!room || state.roomState[roomId]?.unlocked) return null
  return room.cost
}

export function unlockRoom(state, roomId) {
  const room = ROOMS.find((item) => item.id === roomId)
  const cost = unlockCost(state, roomId)
  if (!room || cost === null || state.money < cost) return false
  state.money -= cost
  const data = state.roomState[roomId]
  data.unlocked = true
  data.status = 'dirty'
  data.progress = 0
  markTutorial(state, 'unlock')
  addParticles(state, room.bedX, room.bedY, '#ffd65a', 16, 'spark')
  return true
}

export function loadLinens(state, requireProximity = false) {
  if (requireProximity && !canReach(state, LINEN_ROOM.x + LINEN_ROOM.w / 2, LINEN_ROOM.y + LINEN_ROOM.h + 40, 130)) return false
  const room = carryCapacity(state, 'linens') - (state.player.cargo.linens || 0)
  const take = Math.min(room, state.inventory.linens)
  if (take <= 0) return false
  state.inventory.linens -= take
  state.player.cargo.linens += take
  addFloat(state, LINEN_ROOM.x + LINEN_ROOM.w / 2, LINEN_ROOM.y + 60, `+${take} linens`, 'cream')
  return true
}

export function stockLinens(state, requireProximity = false) {
  if (requireProximity && !canReach(state, LINEN_ROOM.x + LINEN_ROOM.w / 2, LINEN_ROOM.y + LINEN_ROOM.h + 40, 130)) return false
  const amount = state.player.cargo.linens || 0
  if (amount <= 0) return false
  state.player.cargo.linens = 0
  state.inventory.linens += amount
  return true
}

function roomKind(room) {
  return ROOM_KINDS[room.kind] || ROOM_KINDS.standard
}

export function roomIncome(state, room) {
  const kind = roomKind(room)
  return Math.round(kind.pay * (1 + 0.12 * (state.upgrades.comfort || 0)))
}

export function checkInGuest(state, requireProximity = false) {
  if (requireProximity && !canReach(state, RECEPTION.x + 80, RECEPTION.y, 120)) return false
  const waiting = state.lobbyGuests.find((guest) => guest.state === 'waiting')
  if (!waiting) return false
  const room = ROOMS.find((item) => {
    const data = state.roomState[item.id]
    return data.unlocked && data.status === 'clean'
  })
  if (!room) return false
  const data = state.roomState[room.id]
  data.status = 'occupied'
  data.guest = { ...waiting }
  data.timer = 0
  data.paid = false
  waiting.state = 'checking'
  const index = state.lobbyGuests.indexOf(waiting)
  if (index >= 0) state.lobbyGuests.splice(index, 1)
  markTutorial(state, 'checkin')
  addFloat(state, RECEPTION.x + 80, RECEPTION.y - 40, `${roomKind(room).label} checked in`, 'cream')
  addParticles(state, RECEPTION.x + 80, RECEPTION.y, '#ffd65a', 10, 'spark')
  return true
}

export function deliverBreakfast(state, requireProximity = false) {
  if (requireProximity && !canReach(state, BREAKFAST.x + BREAKFAST.w / 2, BREAKFAST.y, 120)) return false
  const room = ROOMS.find((item) => {
    const data = state.roomState[item.id]
    return data.unlocked && data.status === 'occupied' && !data.guest?.breakfast
  })
  if (!room) return false
  if (state.player.cargo.trays > 0) {
    state.player.cargo.trays -= 1
  } else if (state.inventory.trays > 0) {
    state.inventory.trays -= 1
  } else if (state.money >= 8) {
    state.money -= 8
  } else {
    return false
  }
  state.roomState[room.id].guest.breakfast = true
  state.roomState[room.id].guest.tip = (state.roomState[room.id].guest.tip || 0) + 10 + 4 * (state.upgrades.kitchen || 0)
  markTutorial(state, 'breakfast')
  addFloat(state, room.bedX, room.bedY - 52, 'Breakfast delivered', 'cream')
  addParticles(state, room.bedX, room.bedY, '#ffb85c', 10, 'crumb')
  return true
}

export function collectCash(state, requireProximity = false) {
  if (requireProximity && !canReach(state, CASH_PICKUP.x, CASH_PICKUP.y, 120)) return 0
  const amount = Math.floor(state.cashDesk || 0)
  const room = carryCapacity(state, 'cash') - (state.player.cargo.cash || 0)
  if (amount <= 0 || room <= 0) return 0
  const take = Math.min(amount, room)
  state.cashDesk -= take
  state.player.cargo.cash += take
  addFloat(state, CASH_SIGN.x + CASH_SIGN.w / 2, CASH_SIGN.y + 30, `+$${take} cash`, 'money')
  addParticles(state, CASH_PICKUP.x, CASH_PICKUP.y, '#39b969', 14, 'note')
  markTutorial(state, 'collect')
  return take
}

export function bankCash(state, requireProximity = false) {
  if (requireProximity && !canReach(state, CASH_PICKUP.x, CASH_PICKUP.y, 120)) return 0
  const amount = Math.floor(state.player.cargo.cash || 0)
  if (amount <= 0) return 0
  state.player.cargo.cash = 0
  state.money += amount
  state.earned += amount
  addFloat(state, CASH_SIGN.x + CASH_SIGN.w / 2, CASH_SIGN.y - 10, `$${amount} banked`, 'money')
  addParticles(state, CASH_SIGN.x + CASH_SIGN.w / 2, CASH_SIGN.y, '#7ee08e', 14, 'note')
  return amount
}

export function staffCost(state, role) {
  const def = STAFF_DEFS.find((item) => item.id === role)
  const entry = state.staff?.[role]
  const level = typeof entry === 'number' ? entry : entry?.level || 0
  return Math.round((def.baseCost * Math.pow(def.costScale, level)) / 10) * 10
}

export function upgradeCost(state, id) {
  const level = state.upgrades[id] || 0
  return level >= UPGRADE_COSTS.length ? null : UPGRADE_COSTS[level]
}

export function buyStaff(state, role) {
  const cost = staffCost(state, role)
  if (state.money < cost) return false
  state.money -= cost
  state.staff[role].level += 1
  markTutorial(state, 'hire')
  return true
}

export function buyUpgrade(state, id) {
  const cost = upgradeCost(state, id)
  if (cost === null || state.money < cost) return false
  state.money -= cost
  state.upgrades[id] += 1
  return true
}

export function updateSimulation(state, dt) {
  const d = Math.min(dt, 0.1)
  updateRooms(state, d)
  updateGuests(state, d)
  updateStaff(state, d)
  updateEffects(state, d)
  state.stats.playSeconds += d
}

function spawnLobbyGuest(state) {
  if (state.lobbyGuests.length >= 4) return
  const spot = GUEST_SPOTS[state.lobbyGuests.length % GUEST_SPOTS.length]
  const id = state.nextGuestId++
  state.lobbyGuests.push({
    id,
    x: ENTRANCE.x,
    y: ENTRANCE.y,
    tx: spot.x,
    ty: spot.y,
    state: 'waiting',
    skin: Math.floor(Math.random() * 5),
    hair: Math.floor(Math.random() * 5),
    suit: Math.floor(Math.random() * 5),
    walkPhase: Math.random() * 6,
    nights: 1 + Math.floor(Math.random() * 3),
  })
}

function updateRooms(state, dt) {
  state.spawnTimer = (state.spawnTimer ?? 3) - dt
  if (state.spawnTimer <= 0) {
    const target = 3 + Math.min(3, state.upgrades.marketing || 0)
    if (state.lobbyGuests.length < target) spawnLobbyGuest(state)
    state.spawnTimer = Math.max(3.2, 9 - 0.5 * (state.upgrades.marketing || 0))
  }
  for (const room of ROOMS) {
    const data = state.roomState[room.id]
    if (!data.unlocked) continue
    if (data.status === 'occupied') {
      data.timer += dt
      const kind = roomKind(room)
      if (data.timer >= kind.stay) {
        const guest = data.guest || {}
        const total = roomIncome(state, room) * (guest.nights || 1) + (guest.tip || 0)
        state.cashDesk = (state.cashDesk || 0) + total
        state.checkedIn += 1
        data.status = 'dirty'
        data.guest = null
        data.timer = 0
        data.paid = true
        addFloat(state, CASH_SIGN.x + CASH_SIGN.w / 2, CASH_SIGN.y + 50, `$${total} at desk`, 'money')
        addParticles(state, CASH_SIGN.x + CASH_SIGN.w / 2, CASH_SIGN.y + 60, '#39b969', 12, 'note')
      }
    }
  }
}

function updateGuests(state, dt) {
  for (const guest of state.lobbyGuests) {
    if (Math.hypot(guest.tx - guest.x, guest.ty - guest.y) > 3) {
      const dx = guest.tx - guest.x
      const dy = guest.ty - guest.y
      const dist = Math.hypot(dx, dy)
      const step = Math.min(dist, 92 * dt)
      guest.x += (dx / dist) * step
      guest.y += (dy / dist) * step
      guest.walkPhase += dt * 8
    }
  }
  for (const guest of state.guests) {
    if (guest.state === 'leaving') {
      const dx = ENTRANCE.x - guest.x
      const dy = ENTRANCE.y - guest.y
      const dist = Math.hypot(dx, dy)
      if (dist < 6) {
        guest.remove = true
      } else {
        const step = Math.min(dist, 90 * dt)
        guest.x += (dx / dist) * step
        guest.y += (dy / dist) * step
        guest.walkPhase += dt * 8
      }
    }
  }
  state.guests = state.guests.filter((guest) => !guest.remove)
}

function updateStaff(state, dt) {
  for (const def of STAFF_DEFS) {
    const level = state.staff[def.id]?.level || 0
    const units = state.staffUnits[def.id]
    while (units.length < level) {
      const index = units.length
      units.push({
        id: state.nextStaffId++,
        role: def.id,
        x: STAFF_HOMES[def.id].x + (index % 3) * 22,
        y: STAFF_HOMES[def.id].y + Math.floor(index / 3) * 18,
        facing: index % 2 ? 1 : -1,
        walkPhase: index * 1.7,
        state: 'working',
      })
    }
    while (units.length > level) units.pop()
    const data = state.staff[def.id]
    data.timer = (data.timer || 0) + dt
    const interval = def.id === 'receptionist' ? 2.2 : def.id === 'porter' ? 3.1 : 2.6
    if (data.timer < interval || level <= 0) continue
    data.timer = 0
    if (def.id === 'housekeeper') staffHousekeep(state)
    else if (def.id === 'porter') staffPorter(state)
    else staffReception(state)
    for (const unit of units) unit.walkPhase += 0.9
  }
}

function staffHousekeep(state) {
  if (state.inventory.linens < 2) state.inventory.linens += 1
  const room = ROOMS.find((item) => {
    const data = state.roomState[item.id]
    return data.unlocked && data.status === 'dirty'
  })
  if (room && state.inventory.linens > 0) {
    const data = state.roomState[room.id]
    state.inventory.linens -= 1
    data.status = 'clean'
    data.progress = 0
    state.roomsCleaned += 1
    addFloat(state, room.bedX, room.bedY - 40, 'Room turned over', 'cream')
    addParticles(state, room.bedX, room.bedY, '#8fe3d6', 10, 'spark')
  }
}

function staffPorter(state) {
  const room = ROOMS.find((item) => {
    const data = state.roomState[item.id]
    return data.unlocked && data.status === 'occupied' && !data.guest?.breakfast
  })
  if (room && state.inventory.trays > 0) {
    state.inventory.trays -= 1
    state.roomState[room.id].guest.breakfast = true
    state.roomState[room.id].guest.tip = (state.roomState[room.id].guest.tip || 0) + 8 + 3 * (state.upgrades.kitchen || 0)
  }
}

function staffReception(state) {
  const room = ROOMS.find((item) => {
    const data = state.roomState[item.id]
    return data.unlocked && data.status === 'clean'
  })
  if (!room || state.lobbyGuests.length === 0) return
  const guest = state.lobbyGuests.shift()
  const data = state.roomState[room.id]
  data.status = 'occupied'
  data.guest = { ...guest, tip: (guest.tip || 0) + 6 + 3 * (state.upgrades.lobby || 0) }
  data.timer = 0
  data.paid = false
}

export function addFloat(state, x, y, text, tone = 'cream') {
  state.floats.push({ id: Math.random().toString(36).slice(2), x, y, text, tone, t: 0, life: 1.5 })
}

export function addParticles(state, x, y, color, count = 8, kind = 'spark') {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45
    const speed = 18 + Math.random() * 44
    state.particles.push({
      id: Math.random().toString(36).slice(2),
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 22,
      color,
      kind,
      size: 2 + Math.random() * 3.5,
      t: 0,
      life: 0.45 + Math.random() * 0.4,
    })
  }
}

export function markTutorial(state, key) {
  if (key in state.tutorial.completed) state.tutorial.completed[key] = true
}

function updateEffects(state, dt) {
  for (const item of state.floats) item.t += dt
  state.floats = state.floats.filter((item) => item.t < item.life)
  for (const item of state.particles) {
    item.t += dt
    item.x += item.vx * dt
    item.y += item.vy * dt
    item.vy += 110 * dt
  }
  state.particles = state.particles.filter((item) => item.t < item.life)
}

export function calculateOfflineProgress(state, elapsedSeconds) {
  const seconds = Math.max(0, Math.min(elapsedSeconds, 4 * 60 * 60))
  if (seconds < 8) return { seconds, money: 0, rooms: 0 }
  const crew = Object.values(state.staff).reduce((sum, item) => sum + (item.level || 0), 0)
  if (!crew) return { seconds, money: 0, rooms: 0 }
  const rooms = Math.floor((seconds / 55) * Math.min(2.2, crew * 0.5))
  if (rooms <= 0) return { seconds, money: 0, rooms: 0 }
  return { seconds, money: rooms * ROOM_RATE, rooms }
}

export { ROOM_PADS, RECEPTION, CASH_PICKUP, CASH_SIGN }
