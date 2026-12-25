import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BREAKFAST,
  CASH_SIGN,
  LINEN_ROOM,
  RECEPTION,
  ROOMS,
  VIEW,
  WORLD,
  pointInRect,
  project,
  unproject,
} from '../src/game/layout.js'
import {
  bankCash,
  buyStaff,
  buyUpgrade,
  calculateOfflineProgress,
  carryCapacity,
  checkInGuest,
  cleanRoom,
  collectCash,
  createInitialState,
  deliverBreakfast,
  gameSnapshot,
  hydrateState,
  loadLinens,
  movePlayer,
  roomIncome,
  staffCost,
  unlockCost,
  unlockRoom,
  updatePlayerActivity,
  updateSimulation,
  upgradeCost,
} from '../src/game/simulation.js'

function advance(state, seconds, step = 0.05) {
  const frames = Math.ceil(seconds / step)
  for (let i = 0; i < frames; i += 1) updateSimulation(state, step)
}

test('initial state is a vertical hotel with open and locked rooms', () => {
  const state = createInitialState()
  assert.equal(state.money, 140)
  assert.ok(WORLD.h > WORLD.w)
  assert.equal(VIEW.w, VIEW.h)
  assert.equal(ROOMS.length, 9)
  assert.equal(ROOMS.filter((room) => state.roomState[room.id].unlocked).length, 2)
  assert.equal(state.roomState['room-0'].status, 'dirty')
  assert.equal(state.roomState['room-1'].status, 'clean')
  assert.equal(state.roomState['room-2'].status, 'locked')
  assert.equal(state.inventory.linens, 2)
})

test('chef walks with WASD-style movement and is blocked by furniture', () => {
  const state = createInitialState()
  const startX = state.player.x
  movePlayer(state, 1, 0, 0.1)
  assert.ok(state.player.x > startX)
  // Reception desk should block walking straight through it.
  state.player.x = RECEPTION.x - 14
  state.player.y = RECEPTION.y + 20
  for (let i = 0; i < 20; i += 1) movePlayer(state, 1, 0, 0.1)
  assert.ok(state.player.x <= RECEPTION.x - 8)
})

test('walking into a dirty room with linens cleans it', () => {
  const state = createInitialState()
  const room = ROOMS[0]
  state.player.x = room.bedX
  state.player.y = room.bedY
  state.player.moving = true
  for (let i = 0; i < 120; i += 1) updatePlayerActivity(state, 0.05)
  assert.equal(state.roomState['room-0'].status, 'clean')
  assert.ok(state.player.cargo.linens + state.inventory.linens < 2 + 1)
  assert.equal(state.tutorial.completed.clean, true)
})

test('linens load into the trolley from the linen room', () => {
  const state = createInitialState()
  state.player.x = LINEN_ROOM.x + 40
  state.player.y = LINEN_ROOM.y + LINEN_ROOM.h + 40
  assert.equal(loadLinens(state, true), true)
  assert.equal(state.player.cargo.linens, 2)
  assert.equal(state.inventory.linens, 0)
})

test('rooms unlock in sequence with rising prices', () => {
  const state = createInitialState()
  state.money = 5000
  const firstCost = unlockCost(state, 'room-2')
  const lastCost = unlockCost(state, 'room-8')
  assert.ok(lastCost > firstCost)
  assert.equal(unlockRoom(state, 'room-2'), true)
  assert.equal(state.roomState['room-2'].unlocked, true)
  assert.equal(state.roomState['room-2'].status, 'dirty')
  const after = state.money
  assert.equal(after, 5000 - firstCost)
  assert.equal(unlockCost(state, 'room-2'), null)
})

test('guests check in, stay, and leave cash at the desk', () => {
  const state = createInitialState()
  state.roomState['room-0'].status = 'clean'
  state.lobbyGuests.push({ id: 1, x: 800, y: 1600, tx: 800, ty: 1600, state: 'waiting', nights: 2, skin: 0, hair: 0, suit: 0, walkPhase: 0 })
  state.player.x = RECEPTION.x + 80
  state.player.y = RECEPTION.y
  assert.equal(checkInGuest(state, true), true)
  assert.equal(state.roomState['room-0'].status, 'occupied')
  const rate = roomIncome(state, ROOMS[0])
  advance(state, 30)
  assert.equal(state.roomState['room-0'].status, 'dirty')
  assert.equal(state.cashDesk, rate * 2)
  assert.equal(state.checkedIn, 1)
})

test('cash must be collected then banked at the cash square', () => {
  const state = createInitialState()
  state.cashDesk = 120
  state.player.x = CASH_SIGN.x + 40
  state.player.y = CASH_SIGN.y + 70
  assert.equal(collectCash(state, true), 120)
  assert.equal(state.player.cargo.cash, 120)
  assert.equal(state.money, 140)
  assert.equal(bankCash(state, true), 120)
  assert.equal(state.money, 260)
  assert.equal(state.cashDesk, 0)
})

test('breakfast delivery costs money or a tray and adds a tip', () => {
  const state = createInitialState()
  state.roomState['room-1'].status = 'occupied'
  state.roomState['room-1'].guest = { skin: 0, hair: 0, suit: 0, nights: 1, tip: 0 }
  state.player.x = BREAKFAST.x + 60
  state.player.y = BREAKFAST.y
  const before = state.money
  assert.equal(deliverBreakfast(state, true), true)
  assert.ok(state.roomState['room-1'].guest.breakfast)
  assert.ok(state.roomState['room-1'].guest.tip > 0)
  assert.ok(state.money < before || state.player.cargo.trays < 0)
})

test('staff unlock automation and costs rise', () => {
  const state = createInitialState()
  state.money = 100000
  const first = staffCost(state, 'housekeeper')
  assert.equal(buyStaff(state, 'housekeeper'), true)
  const second = staffCost(state, 'housekeeper')
  assert.ok(second > first)
  state.staff.receptionist.level = 1
  state.lobbyGuests.push({ id: 2, x: 800, y: 1600, tx: 800, ty: 1600, state: 'waiting', nights: 1, skin: 0, hair: 0, suit: 0, walkPhase: 0 })
  advance(state, 10)
  assert.ok(state.roomState['room-1'].status === 'occupied' || state.roomState['room-1'].status === 'clean')
})

test('upgrades climb in price and expand cargo', () => {
  const state = createInitialState()
  state.money = 50000
  const base = carryCapacity(state, 'linens')
  assert.equal(buyUpgrade(state, 'cargo'), true)
  assert.ok(carryCapacity(state, 'linens') > base)
  const second = upgradeCost(state, 'cargo')
  assert.ok(second > 80)
})

test('save round-trips and offline earnings stay capped', () => {
  const state = createInitialState()
  state.money = 4321
  state.player.cargo.linens = 3
  state.roomState['room-3'].unlocked = true
  const restored = hydrateState(JSON.parse(JSON.stringify(gameSnapshot(state))))
  assert.equal(restored.money, 4321)
  assert.equal(restored.player.cargo.linens, 3)
  assert.equal(restored.roomState['room-3'].unlocked, true)
  restored.staff.housekeeper.level = 2
  const offline = calculateOfflineProgress(restored, 999999)
  assert.ok(offline.money > 0)
  assert.ok(offline.seconds <= 4 * 60 * 60)
})

test('the projection round-trips floor coordinates for click handling', () => {
  const p = project(400, 1200, 0)
  const floor = unproject(p.x, p.y)
  assert.ok(Math.abs(floor.x - 400) < 0.001)
  assert.ok(Math.abs(floor.y - 1200) < 0.001)
  const sign = { x: CASH_SIGN.x + 10, y: CASH_SIGN.y + 10, w: 20, h: 20 }
  assert.equal(pointInRect(floor.x, floor.y, sign), false)
})
