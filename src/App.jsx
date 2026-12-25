import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Armchair,
  BadgeDollarSign,
  BedDouble,
  Brush,
  Check,
  ChevronRight,
  CircleDollarSign,
  Coffee,
  ConciergeBell,
  Heart,
  Hotel,
  Info,
  Luggage,
  Package,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Star,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react'
import { drawScene } from './game/artwork'
import { Soundscape } from './game/audio'
import {
  BREAKFAST,
  CASH_SIGN,
  ELEVATOR,
  GUEST_SPOTS,
  LINEN_ROOM,
  LOBBY,
  RECEPTION,
  ROOM_PADS,
  ROOMS,
  UPGRADE_PADS,
  VIEW,
  pointInRect,
  project,
  unproject,
} from './game/layout'
import {
  MAX_GUESTS,
  STAFF_DEFS,
  STORAGE_KEY,
  UPGRADES,
  bankCash,
  buyStaff,
  buyUpgrade,
  calculateOfflineProgress,
  canReach,
  carryCapacity,
  checkInGuest,
  cleanRoom,
  collectCash,
  createInitialState,
  currentEquipment,
  deliverBreakfast,
  gameSnapshot,
  hydrateState,
  loadLinens,
  movePlayer,
  playerCargoCount,
  roomIncome,
  staffCost,
  stockLinens,
  totalCarryCapacity,
  totalStock,
  unlockCost,
  unlockRoom,
  updatePlayerActivity,
  updateSimulation,
  upgradeCost,
} from './game/simulation'

const ICONS = {
  Armchair,
  BedDouble,
  Brush,
  Coffee,
  ConciergeBell,
  Luggage,
  Package,
  TrendingUp,
  Wind,
}

const PANEL_TABS = [
  { id: 'hotel', label: 'Hotel', icon: Hotel },
  { id: 'staff', label: 'Team', icon: Users },
  { id: 'upgrades', label: 'Upgrades', icon: Star },
]

const RESOURCES = [
  { key: 'linens', label: 'Linens', icon: BedDouble, tone: 'teal' },
  { key: 'trays', label: 'Trays', icon: Coffee, tone: 'gold' },
  { key: 'cash', label: 'Cash', icon: CircleDollarSign, tone: 'green' },
]

const TUTORIAL_STEPS = [
  { key: 'clean', title: 'Walk into a messy room', copy: 'Move with WASD or drag. Walk into a dirty room with linens to turn it over for the next guest.', icon: Brush },
  { key: 'unlock', title: 'Open more rooms', copy: 'Stand at the UNLOCK square and click it, or click a locked room, to buy new floors of rooms.', icon: BedDouble },
  { key: 'checkin', title: 'Work the reception desk', copy: 'Guests wait in the lobby. Stand at reception and click to check them into a clean room.', icon: ConciergeBell },
  { key: 'breakfast', title: 'Serve breakfast', copy: 'Stand at the breakfast counter square and click to send a tray to an occupied room for a tip.', icon: Coffee },
  { key: 'collect', title: 'Collect the cash', copy: 'Checked-out rooms leave green notes at the CASH square. Click to carry them in your trolley.', icon: CircleDollarSign },
  { key: 'hire', title: 'Build your team', copy: 'Open Team and hire a Housekeeper, Porter or Front Clerk to run the hotel at your own pace.', icon: Users },
]

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { state: createInitialState(), offline: null }
    const saved = JSON.parse(raw)
    const state = hydrateState(saved)
    const offline = calculateOfflineProgress(state, (Date.now() - (saved.stats?.lastSavedAt || Date.now())) / 1000)
    if (offline.money > 0) {
      state.money += offline.money
      state.earned += offline.money
    }
    return { state, offline }
  } catch {
    return { state: createInitialState(), offline: null }
  }
}

function formatTime(seconds) {
  if (seconds < 60) return `${Math.floor(seconds)}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${mins}m`
}

export default function App() {
  const initial = useMemo(loadSavedState, [])
  const gameRef = useRef(initial.state)
  const canvasRef = useRef(null)
  const hoverRef = useRef(null)
  const cameraRef = useRef({ zoom: 1 })
  const keysRef = useRef(new Set())
  const dragTargetRef = useRef(null)
  const pointerRef = useRef({ down: false, moved: false, x: 0, y: 0 })
  const soundRef = useRef(null)
  const pausedRef = useRef(false)
  const settingsOpenRef = useRef(false)
  const [snapshot, setSnapshot] = useState(() => buildUiSnapshot(initial.state))
  const [tab, setTab] = useState('hotel')
  const [hover, setHover] = useState(null)
  const [paused, setPaused] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [soundOn, setSoundOn] = useState(initial.state.settings.sound)
  const [tutorialOpen, setTutorialOpen] = useState(() => !initial.state.tutorial.completed.clean)
  const [offlineReport, setOfflineReport] = useState(initial.offline?.money > 0 ? initial.offline : null)
  const [toast, setToast] = useState(null)
  const [zoom, setZoom] = useState(1)

  const showToast = useCallback((message) => {
    setToast(message)
  }, [])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    settingsOpenRef.current = settingsOpen
  }, [settingsOpen])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    soundRef.current = new Soundscape()
    soundRef.current.setEnabled(soundOn)
    return () => soundRef.current?.destroy()
  }, [])

  useEffect(() => {
    soundRef.current?.setEnabled(soundOn)
    gameRef.current.settings.sound = soundOn
  }, [soundOn])

  const playSound = useCallback((kind) => {
    if (!soundOn) return
    soundRef.current?.enable().then(() => soundRef.current?.play(kind))
  }, [soundOn])

  useEffect(() => {
    const onFirstGesture = () => playSound('harvest')
    window.addEventListener('pointerdown', onFirstGesture, { once: true })
    return () => window.removeEventListener('pointerdown', onFirstGesture)
  }, [playSound])

  const clearInput = useCallback(() => {
    keysRef.current.clear()
    dragTargetRef.current = null
    pointerRef.current.down = false
    pointerRef.current.moved = false
  }, [])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let uiTimer = 0
    let saveTimer = 0

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const state = gameRef.current
      const active = !pausedRef.current && !settingsOpenRef.current
      if (active) {
        updateSimulation(state, dt)
        let dx = 0
        let dy = 0
        const keys = keysRef.current
        if (keys.has('w') || keys.has('arrowup')) dy -= 1
        if (keys.has('s') || keys.has('arrowdown')) dy += 1
        if (keys.has('a') || keys.has('arrowleft')) dx -= 1
        if (keys.has('d') || keys.has('arrowright')) dx += 1
        if (dx || dy) movePlayer(state, dx, dy, dt)
        else if (dragTargetRef.current) {
          const tx = dragTargetRef.current.x - state.player.x
          const ty = dragTargetRef.current.y - state.player.y
          if (Math.hypot(tx, ty) > 5) movePlayer(state, tx, ty, dt)
          else {
            state.player.moving = false
            dragTargetRef.current = null
          }
        } else state.player.moving = false
        updatePlayerActivity(state, dt)
      }
      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) drawScene(ctx, state, now / 1000, hoverRef.current, null, { zoom: cameraRef.current.zoom })
      uiTimer += dt
      saveTimer += dt
      if (uiTimer >= 0.12) {
        uiTimer = 0
        setSnapshot(buildUiSnapshot(state))
      }
      if (saveTimer >= 4) {
        saveTimer = 0
        persist(state)
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const onBeforeUnload = () => persist(gameRef.current)
    document.addEventListener('visibilitychange', () => { if (document.hidden) persist(gameRef.current) })
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  useEffect(() => {
    const isEditable = (target) => target instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        clearInput()
        if (settingsOpenRef.current) setSettingsOpen(false)
        else setPaused((value) => !value)
        return
      }
      if (isEditable(event.target)) return
      const key = event.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault()
        keysRef.current.add(key)
        dragTargetRef.current = null
      }
    }
    const onKeyUp = (event) => keysRef.current.delete(event.key.toLowerCase())
    const onBlur = () => clearInput()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [clearInput])

  const canvasPoint = useCallback((event) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const state = gameRef.current
    const z = cameraRef.current.zoom
    // Screen pixel -> view space -> projected world -> floor plane (undoing the
    // same camera transform the renderer applies).
    const viewX = ((event.clientX - rect.left) / rect.width - 0.5) * (VIEW.w / z)
    const viewY = ((event.clientY - rect.top) / rect.height - 0.5) * (VIEW.h / z)
    const pProj = project(state.player.x, state.player.y, 22)
    const sx = pProj.x + viewX
    const sy = pProj.y - 30 + viewY
    const floor = unproject(sx, sy)
    return { x: floor.x, y: floor.y }
  }, [])

  const changeZoom = useCallback((next) => {
    const clamped = Math.max(0.72, Math.min(1.55, next))
    cameraRef.current.zoom = clamped
    setZoom(clamped)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      changeZoom(cameraRef.current.zoom + (event.deltaY < 0 ? 0.08 : -0.08))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [changeZoom])

  const hitTest = useCallback((point) => {
    const state = gameRef.current
    for (const pad of ROOM_PADS) {
      if (pointInRect(point.x, point.y, pad)) return { kind: 'roomPad', id: pad.id, pad }
    }
    for (const pad of UPGRADE_PADS) {
      if (pointInRect(point.x, point.y, pad)) return { kind: 'upgradePad', id: pad.id, pad }
    }
    if (pointInRect(point.x, point.y, CASH_SIGN)) return { kind: 'cash' }
    if (pointInRect(point.x, point.y, RECEPTION)) return { kind: 'reception' }
    if (pointInRect(point.x, point.y, BREAKFAST)) return { kind: 'breakfast' }
    if (pointInRect(point.x, point.y, LINEN_ROOM)) return { kind: 'linen' }
    for (const room of ROOMS) {
      if (pointInRect(point.x, point.y, room)) return { kind: 'room', id: room.id, room }
    }
    return null
  }, [])

  const interact = useCallback((point) => {
    const state = gameRef.current
    const target = hitTest(point)
    if (!target) return
    const finish = () => setSnapshot(buildUiSnapshot(state))

    if (target.kind === 'roomPad') {
      if (target.id === 'linen') {
        if (loadLinens(state, true)) {
          playSound('buy')
          showToast('Linens loaded into your trolley.')
        } else if (!canReach(state, LINEN_ROOM.x + LINEN_ROOM.w / 2, LINEN_ROOM.y + LINEN_ROOM.h + 40, 130)) {
          showToast('Walk to the LINENS square in the lobby.')
        } else showToast('Your trolley is full or the linen room is empty.')
      } else if (target.id === 'unlock') {
        const locked = ROOMS.find((room) => !state.roomState[room.id].unlocked)
        if (!locked) showToast('Every room in the hotel is already open.')
        else if (!canReach(state, target.pad.ax, target.pad.ay, 120)) showToast('Walk to the UNLOCK square in the lobby.')
        else if (unlockRoom(state, locked.id)) {
          playSound('buy')
          showToast(`Room ${locked.id.replace('room-', '#')} opened. Give it a quick clean.`)
        } else {
          playSound('deny')
          showToast(`That room needs $${locked.cost}. Keep the desk busy.`)
        }
      } else if (target.id === 'tray') {
        if (deliverBreakfast(state, true)) playSound('machine')
        else showToast('Walk to the TRAY square near breakfast or fund a tray.')
      } else if (target.id === 'cash') {
        const took = collectCash(state, true)
        const banked = took ? bankCash(state, true) : bankCash(state, true)
        if (banked) {
          playSound('coin')
          showToast(`$${banked} banked.`)
        } else if (!canReach(state, target.pad.ax, target.pad.ay, 120)) showToast('Walk to the CASH square in the lobby.')
        else showToast('No cash is waiting right now.')
      }
      finish()
      return
    }

    if (target.kind === 'upgradePad') {
      const map = { beds: 'comfort', linen: 'linen', kitchen: 'kitchen', lobby: 'lobby' }
      const id = map[target.id]
      if (!canReach(state, target.pad.ax, target.pad.ay, 120)) {
        showToast('Walk to the upgrade square to buy it.')
        return
      }
      const cost = upgradeCost(state, id)
      if (cost === null) showToast('That upgrade is already maxed.')
      else if (buyUpgrade(state, id)) {
        playSound('buy')
        showToast(`${UPGRADES.find((item) => item.id === id).name} upgraded.`)
      } else {
        playSound('deny')
        showToast(`That upgrade costs $${cost}.`)
      }
      finish()
      return
    }

    if (target.kind === 'room') {
      const data = state.roomState[target.id]
      if (!data.unlocked) {
        const cost = unlockCost(state, target.id)
        if (state.money >= cost) {
          if (unlockRoom(state, target.id)) {
            playSound('buy')
            showToast(`Room ${target.id.replace('room-', '#')} opened.`)
          }
        } else {
          playSound('deny')
          showToast(`Walk to the UNLOCK square and save $${cost} to open this room.`)
        }
        finish()
        return
      }
      if (data.status === 'dirty') {
        if (cleanRoom(state, target.id, true)) playSound('clean')
        else if (!canReach(state, target.room.bedX, target.room.bedY, 180)) showToast('Walk into the room to clean it.')
        else showToast('You need linens from the LINENS square first.')
      } else if (data.status === 'occupied') {
        showToast('A guest is staying here. The desk will collect payment at checkout.')
      } else {
        showToast('This room is clean and ready for check-in.')
      }
      finish()
      return
    }

    if (target.kind === 'cash') {
      const took = collectCash(state, true)
      const banked = bankCash(state, true)
      if (took || banked) playSound('coin')
      else if (!canReach(state, CASH_SIGN.x + CASH_SIGN.w / 2, CASH_SIGN.y + 60, 130)) showToast('Walk to the CASH square by reception.')
      else showToast('No cash is waiting right now.')
      finish()
      return
    }

    if (target.kind === 'reception') {
      if (checkInGuest(state, true)) playSound('coin')
      else if (!canReach(state, RECEPTION.x + 100, RECEPTION.y, 140)) showToast('Walk to the reception desk first.')
      else if (!state.lobbyGuests.length) showToast('No guests are waiting to check in.')
      else showToast('No clean room is ready. Clean a dirty room first.')
      finish()
      return
    }

    if (target.kind === 'breakfast') {
      if (deliverBreakfast(state, true)) playSound('machine')
      else if (!canReach(state, BREAKFAST.x + BREAKFAST.w / 2, BREAKFAST.y, 130)) showToast('Walk to the breakfast counter.')
      else showToast('No occupied room is waiting for breakfast, or you need $8 to prepare a tray.')
      finish()
      return
    }

    if (target.kind === 'linen') {
      if (stockLinens(state, true)) playSound('buy')
      else if (loadLinens(state, true)) playSound('buy')
      else showToast('Nothing to load into the trolley.')
      finish()
    }
  }, [hitTest, playSound, showToast])

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    pointerRef.current = { down: true, moved: false, x: event.clientX, y: event.clientY }
  }

  const onPointerMove = (event) => {
    const point = canvasPoint(event)
    const target = hitTest(point)
    setHover(target)
    hoverRef.current = target
    if (canvasRef.current) canvasRef.current.style.cursor = target ? 'pointer' : 'grab'
    if (!pointerRef.current.down) return
    const dist = Math.hypot(event.clientX - pointerRef.current.x, event.clientY - pointerRef.current.y)
    if (dist > 7) {
      pointerRef.current.moved = true
      dragTargetRef.current = point
      keysRef.current.clear()
    }
  }

  const onPointerUp = (event) => {
    if (!pointerRef.current.down) return
    const wasDrag = pointerRef.current.moved
    pointerRef.current.down = false
    pointerRef.current.moved = false
    dragTargetRef.current = null
    if (canvasRef.current) canvasRef.current.style.cursor = 'grab'
    if (!wasDrag) interact(canvasPoint(event))
  }

  const onPointerLeave = () => {
    setHover(null)
    hoverRef.current = null
    pointerRef.current.down = false
    dragTargetRef.current = null
  }

  const resetView = () => {
    cameraRef.current.zoom = 1
    setZoom(1)
  }

  const activeTutorial = TUTORIAL_STEPS.find((step) => !snapshot.tutorial[step.key])
  const tutorialIndex = activeTutorial ? TUTORIAL_STEPS.indexOf(activeTutorial) : TUTORIAL_STEPS.length

  const hoverTitle = useMemo(() => {
    if (!hover) return null
    if (hover.kind === 'roomPad') return hover.id === 'unlock' ? 'Open the next room' : hover.id === 'linen' ? 'Load linens into your trolley' : hover.id === 'tray' ? 'Send breakfast to a room' : 'Collect and bank cash'
    if (hover.kind === 'upgradePad') return 'Walk here and click to upgrade'
    if (hover.kind === 'room') return snapshot.rooms[hover.id]?.unlocked ? `${snapshot.rooms[hover.id].label} - ${snapshot.rooms[hover.id].status}` : `Unlock for $${hover.room.cost}`
    if (hover.kind === 'reception') return 'Check in the next waiting guest'
    if (hover.kind === 'breakfast') return 'Serve a breakfast tray to an occupied room'
    if (hover.kind === 'linen') return 'Fresh linens'
    if (hover.kind === 'cash') return snapshot.cashDesk > 0 ? 'Collect the green notes' : 'Room payments stack here'
    return null
  }, [hover, snapshot])

  const handleBuyStaff = (role) => {
    if (buyStaff(gameRef.current, role)) {
      playSound('buy')
      showToast(`${STAFF_DEFS.find((item) => item.id === role).name} joined the hotel.`)
    } else {
      playSound('deny')
      showToast('Not enough hotel money yet.')
    }
    setSnapshot(buildUiSnapshot(gameRef.current))
  }

  const handleBuyUpgrade = (id) => {
    if (buyUpgrade(gameRef.current, id)) {
      playSound('buy')
      showToast(`${UPGRADES.find((item) => item.id === id).name} improved.`)
    } else {
      playSound('deny')
      showToast('Not enough hotel money yet.')
    }
    setSnapshot(buildUiSnapshot(gameRef.current))
  }

  const handleReset = () => {
    localStorage.removeItem(STORAGE_KEY)
    gameRef.current = createInitialState()
    setSnapshot(buildUiSnapshot(gameRef.current))
    setSettingsOpen(false)
    setPaused(false)
    setTab('hotel')
    setTutorialOpen(true)
    clearInput()
    playSound('buy')
    showToast('A fresh hotel has been opened.')
  }

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSnapshot((current) => ({ ...current, soundOn: next }))
    if (next) soundRef.current?.enable().then(() => soundRef.current?.play('buy'))
  }

  const currentHint = getSmartHint(gameRef.current)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" role="img">
              <rect x="7" y="10" width="34" height="30" rx="7" fill="#3f8fc0" stroke="#173f5b" strokeWidth="2.5" />
              <rect x="12" y="20" width="24" height="17" rx="4" fill="#fff3cf" />
              <rect x="20" y="26" width="8" height="11" rx="2" fill="#f5c64f" stroke="#7a5a2a" strokeWidth="1.2" />
              <path d="M24 4l2.3 4.7 5.2.8-3.8 3.7.9 5.2L24 16l-4.6 2.4.9-5.2-3.8-3.7 5.2-.8Z" fill="#f5c64f" stroke="#7a5a2a" strokeWidth="1.2" />
            </svg>
          </div>
          <div>
            <h1>Everyday <span>Hotel</span></h1>
            <p>Idle manager</p>
          </div>
        </div>

        <div className="top-stats" aria-label="Hotel summary">
          <div className="money-pill">
            <CircleDollarSign size={19} strokeWidth={2.4} />
            <div>
              <small>HOTEL MONEY</small>
              <strong>${Math.floor(snapshot.money).toLocaleString('en-US')}</strong>
            </div>
          </div>
          <div className="stat-pill">
            <BadgeDollarSign size={18} />
            <div>
              <small>CHECKED OUT</small>
              <strong>{snapshot.checkedIn}</strong>
            </div>
          </div>
          <div className="stat-pill">
            <Users size={18} />
            <div>
              <small>WAITING</small>
              <strong>{snapshot.waiting}/{snapshot.maxGuests}</strong>
            </div>
          </div>
        </div>

        <div className="top-actions">
          <button className={`icon-button ${soundOn ? 'is-active' : ''}`} onClick={toggleSound} aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} title={soundOn ? 'Mute sound' : 'Turn sound on'}>
            {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="Open settings" title="Settings">
            <Settings size={19} />
          </button>
          <button className={`play-button ${paused ? 'is-paused' : ''}`} onClick={() => { clearInput(); setPaused((value) => !value) }} aria-label={paused ? 'Resume game' : 'Pause game'}>
            {paused ? <Play size={17} fill="currentColor" /> : <Pause size={17} fill="currentColor" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>
      </header>

      <main className="game-layout">
        <section className="world-column" aria-label="Hotel">
          <div className="world-card">
            <div className="world-toolbar">
              <div className="world-title">
                <span className="live-dot" />
                <span>{snapshot.soundOn ? 'A busy morning at the hotel' : 'Sound off'}</span>
                <span className="time-chip">{formatTime(snapshot.playSeconds)}</span>
              </div>
              <div className="view-controls" aria-label="Map zoom controls">
                <button onClick={() => changeZoom(zoom - 0.08)} aria-label="Zoom out" title="Zoom out">−</button>
                <button className="zoom-level" onClick={resetView} aria-label="Reset map view" title="Reset view">{Math.round(zoom * 100)}%</button>
                <button onClick={() => changeZoom(zoom + 0.08)} aria-label="Zoom in" title="Zoom in">+</button>
              </div>
            </div>
            <div className="canvas-wrap">
              <canvas
                ref={canvasRef}
                width={VIEW.w}
                height={VIEW.h}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerLeave}
                aria-label="Interactive hotel"
              />
              <div className="canvas-hud">
                <div className="hud-tool"><Hotel size={13} /> {snapshot.unlockedCount}/{ROOMS.length} rooms open</div>
                <div className="hud-cargo">Trolley {snapshot.cargoTotal}/{snapshot.cargoMax}</div>
              </div>
              <div className="canvas-controls" aria-hidden="true">WASD / drag to walk · Scroll to zoom · Esc for menu</div>
              {paused && (
                <button className="paused-overlay" onClick={() => setPaused(false)}>
                  <span><Play size={24} fill="currentColor" /></span>
                  <strong>Hotel paused</strong>
                  <small>Press Esc or click to continue</small>
                </button>
              )}
              {hoverTitle && <div className="canvas-tooltip">{hoverTitle}</div>}
            </div>
            <div className="world-footer">
              <div className="production-strip" aria-label="Hotel supplies">
                {RESOURCES.map((step) => {
                  const Icon = step.icon
                  const value = snapshot.inventory[step.key]
                  const cap = step.key === 'cash' ? 80 : 24
                  return (
                    <div className={`production-chip tone-${step.tone}`} key={step.key}>
                      <span className="chip-icon"><Icon size={17} /></span>
                      <div className="chip-copy">
                        <span>{step.label}</span>
                        <strong>{value}<small>/{cap}</small></strong>
                      </div>
                      <div className="mini-meter"><i style={{ width: `${Math.min(100, (value / cap) * 100)}%` }} /></div>
                    </div>
                  )
                })}
                <div className="production-chip tone-blue">
                  <span className="chip-icon"><BedDouble size={17} /></span>
                  <div className="chip-copy">
                    <span>Rooms</span>
                    <strong>{snapshot.cleanRooms}<small>/{snapshot.unlockedCount}</small></strong>
                  </div>
                  <div className="mini-meter"><i style={{ width: `${Math.min(100, (snapshot.cleanRooms / Math.max(1, snapshot.unlockedCount)) * 100)}%` }} /></div>
                </div>
              </div>
              <div className="cargo-strip">
                {['linens', 'trays', 'cash'].map((type) => (
                  <span key={type} className="cargo-pill">
                    <b>{type}</b> {snapshot.cargo[type]}/{snapshot.capacities[type]}
                  </span>
                ))}
                <span className="cargo-pill till-pill"><b>desk</b> ${snapshot.cashDesk}</span>
              </div>
              <div className="hint-strip">
                <Info size={16} />
                <span>{currentHint}</span>
              </div>
            </div>
          </div>

          {activeTutorial && (
            <div className="guide-card">
              <div className="guide-head">
                <div className="guide-kicker">
                  <CompassMark />
                  <span>HOTEL NOTES</span>
                  <strong>{tutorialIndex + 1} / {TUTORIAL_STEPS.length}</strong>
                </div>
                <button className="icon-button subtle" onClick={() => setTutorialOpen((value) => !value)} aria-label={tutorialOpen ? 'Hide hotel notes' : 'Show hotel notes'}>
                  {tutorialOpen ? <X size={16} /> : <ChevronRight size={16} />}
                </button>
              </div>
              {tutorialOpen && (
                <>
                  <div className="guide-body">
                    <span className="guide-icon"><activeTutorial.icon size={20} /></span>
                    <div>
                      <h2>{activeTutorial.title}</h2>
                      <p>{activeTutorial.copy}</p>
                    </div>
                  </div>
                  <div className="guide-progress">
                    {TUTORIAL_STEPS.map((step, index) => (
                      <span key={step.key} className={snapshot.tutorial[step.key] ? 'done' : index === tutorialIndex ? 'current' : ''} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {!activeTutorial && (
            <div className="guide-card complete-guide">
              <div className="guide-body">
                <span className="guide-icon done"><Check size={20} /></span>
                <div>
                  <h2>Your hotel is running smoothly</h2>
                  <p>Keep opening rooms, upgrading the floors and growing your team at your own pace.</p>
                </div>
              </div>
            </div>
          )}
        </section>

        <aside className="side-panel">
          <div className="panel-tabs" role="tablist" aria-label="Hotel management">
            {PANEL_TABS.map((item) => {
              const Icon = item.icon
              return (
                <button key={item.id} role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}>
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {item.id === 'staff' && snapshot.staffTotal > 0 && <em>{snapshot.staffTotal}</em>}
                </button>
              )
            })}
          </div>

          {tab === 'hotel' && (
            <div className="panel-content">
              <section className="panel-section">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">AT THE DESK</span>
                    <h2>Reception</h2>
                  </div>
                  <span className="section-badge">{Math.floor(snapshot.money).toLocaleString('en-US')} money</span>
                </div>
                <div className="order-spotlight">
                  {snapshot.waiting > 0 ? (
                    <>
                      <div className="order-avatar">
                        <CustomerAvatar guest={snapshot.nextGuest} />
                      </div>
                      <div className="order-main">
                        <span className="order-label">WAITING GUEST</span>
                        <div className="pizza-need">
                          <BedDouble size={20} strokeWidth={2.4} />
                          <strong>{snapshot.waiting}</strong>
                          <span>{snapshot.waiting === 1 ? 'guest' : 'guests'} in lobby</span>
                        </div>
                        <div className="order-meta">
                          <span>Clean room pays <b>${snapshot.nextIncome}</b>+</span>
                        </div>
                      </div>
                      <button
                        className="serve-button"
                        onClick={() => {
                          if (checkInGuest(gameRef.current, true)) playSound('coin')
                          else showToast('Walk to reception with a clean room ready.')
                          setSnapshot(buildUiSnapshot(gameRef.current))
                        }}
                        disabled={!snapshot.cleanRooms}
                      >
                        <ConciergeBell size={17} />
                        {snapshot.cleanRooms ? 'Check in' : 'No clean room'}
                      </button>
                    </>
                  ) : (
                    <div className="empty-order">
                      <Users size={23} />
                      <div>
                        <strong>A quiet moment in the lobby</strong>
                        <span>New guests arrive at the entrance shortly.</span>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="panel-section">
                <div className="section-heading compact">
                  <div>
                    <span className="eyebrow">FLOOR OVERVIEW</span>
                    <h2>Rooms at a glance</h2>
                  </div>
                </div>
                <div className="flow-list">
                  <FlowRow icon={<BedDouble size={17} />} title="Clean rooms" subtitle={snapshot.cleanRooms ? `${snapshot.cleanRooms} ready for check-in` : 'Walk into dirty rooms to clean them'} kind={snapshot.cleanRooms ? 'ready' : 'idle'} progress={1} />
                  <FlowRow icon={<ConciergeBell size={17} />} title="Occupied" subtitle={snapshot.occupiedRooms ? `${snapshot.occupiedRooms} guests staying` : 'No guests checked in yet'} kind={snapshot.occupiedRooms ? 'working' : 'idle'} progress={1} />
                  <FlowRow icon={<Brush size={17} />} title="Needs cleaning" subtitle={snapshot.dirtyRooms ? `${snapshot.dirtyRooms} rooms waiting for linens` : 'Every open room is spotless'} kind={snapshot.dirtyRooms ? 'alert' : 'ready'} progress={1} />
                </div>
              </section>

              <section className="panel-section">
                <div className="section-heading compact">
                  <div>
                    <span className="eyebrow">OPEN MORE ROOMS</span>
                    <h2>Hotel floors</h2>
                  </div>
                  <span className="section-badge">{snapshot.unlockedCount}/{ROOMS.length} open</span>
                </div>
                <div className="flow-list">
                  {ROOMS.filter((room) => !snapshot.rooms[room.id].unlocked).slice(0, 3).map((room) => (
                    <FlowRow
                      key={room.id}
                      icon={<BedDouble size={17} />}
                      title={`Room ${room.id.replace('room-', '#')} - ${snapshot.rooms[room.id].label}`}
                      subtitle={`Unlocks for $${room.cost}`}
                      kind={snapshot.money >= room.cost ? 'ready' : 'idle'}
                      progress={1}
                    />
                  ))}
                  {snapshot.unlockedCount === ROOMS.length && (
                    <div className="empty-order"><BedDouble size={20} /><div><strong>Every room is open</strong><span>Upgrade service to raise nightly rates.</span></div></div>
                  )}
                </div>
              </section>

              <section className="panel-section">
                <div className="section-heading compact">
                  <div>
                    <span className="eyebrow">HIRE ONCE, KEEP GROWING</span>
                    <h2>Quick team</h2>
                  </div>
                  <button className="text-button" onClick={() => setTab('staff')}>All staff <ChevronRight size={14} /></button>
                </div>
                <div className="quick-staff">
                  {STAFF_DEFS.map((def) => {
                    const Icon = ICONS[def.icon]
                    const cost = staffCost(snapshot, def.id)
                    const affordable = snapshot.money >= cost
                    return (
                      <button key={def.id} className="quick-staff-card" onClick={() => handleBuyStaff(def.id)}>
                        <span className={`staff-avatar role-${def.id}`}><Icon size={19} /></span>
                        <span className="quick-staff-copy">
                          <strong>{def.name}</strong>
                          <small>{snapshot.staff[def.id] > 0 ? `${snapshot.staff[def.id]} hired` : 'Hire now'}</small>
                        </span>
                        <span className={`price-tag ${affordable ? '' : 'disabled'}`}>${cost}</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            </div>
          )}

          {tab === 'staff' && (
            <div className="panel-content">
              <section className="panel-section">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">YOUR CREW</span>
                    <h2>Hire & grow</h2>
                  </div>
                  <span className="section-badge">{snapshot.staffTotal} on team</span>
                </div>
                <p className="section-intro">Hired staff keep the hotel running on their own. Each new hire costs more than the last.</p>
                <div className="staff-list">
                  {STAFF_DEFS.map((def) => {
                    const Icon = ICONS[def.icon]
                    const level = snapshot.staff[def.id]
                    const cost = staffCost(snapshot, def.id)
                    const affordable = snapshot.money >= cost
                    return (
                      <article className="staff-card" key={def.id}>
                        <div className={`staff-portrait role-${def.id}`}>
                          <Icon size={24} />
                          {level > 0 && <span>{level}</span>}
                        </div>
                        <div className="staff-copy">
                          <div className="staff-name-row">
                            <h3>{def.name}</h3>
                            <span>{level > 0 ? `Level ${level}` : 'Not hired'}</span>
                          </div>
                          <p>{def.description}</p>
                          <div className="staff-duty"><Heart size={12} fill="currentColor" /> {def.role}</div>
                        </div>
                        <button className={`hire-button ${affordable ? '' : 'disabled'}`} onClick={() => handleBuyStaff(def.id)}>
                          {level > 0 ? 'Hire more' : 'Hire'}
                          <strong>${cost}</strong>
                        </button>
                      </article>
                    )
                  })}
                </div>
              </section>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="panel-content">
              <section className="panel-section">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">MAKE EVERYTHING BETTER</span>
                    <h2>Hotel upgrades</h2>
                  </div>
                  <span className="section-badge">{snapshot.upgradeTotal} installed</span>
                </div>
                <p className="section-intro">Each upgrade gets stronger and more expensive. They stay with your hotel permanently.</p>
                <div className="upgrade-list">
                  {UPGRADES.map((upgrade) => {
                    const Icon = ICONS[upgrade.icon] || SparkleIcon
                    const level = snapshot.upgrades[upgrade.id]
                    const cost = upgradeCost(snapshot, upgrade.id)
                    const maxed = cost === null
                    const affordable = !maxed && snapshot.money >= cost
                    return (
                      <article className="upgrade-card" key={upgrade.id}>
                        <span className="upgrade-icon"><Icon size={20} /></span>
                        <div className="upgrade-copy">
                          <div className="upgrade-top">
                            <h3>{upgrade.name}</h3>
                            {level > 0 && <span>Lv. {level}</span>}
                          </div>
                          <p>{upgrade.desc}</p>
                        </div>
                        <button className={`upgrade-button ${maxed ? 'maxed' : affordable ? '' : 'disabled'}`} onClick={() => handleBuyUpgrade(upgrade.id)} disabled={maxed}>
                          {maxed ? 'Max' : `$${cost}`}
                        </button>
                      </article>
                    )
                  })}
                </div>
              </section>
            </div>
          )}
        </aside>
      </main>

      {settingsOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSettingsOpen(false)}>
          <div className="settings-modal" role="dialog" aria-modal="true" aria-label="Hotel settings">
            <div className="modal-header">
              <div>
                <span className="eyebrow">PAUSE & OPTIONS</span>
                <h2>Hotel settings</h2>
              </div>
              <button className="modal-close" onClick={() => setSettingsOpen(false)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="settings-list">
              <button className="settings-row" onClick={toggleSound}>
                <span className="settings-icon">{soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}</span>
                <span><strong>Gentle soundscape</strong><small>{soundOn ? 'Music and interaction sounds are on' : 'All sound is muted'}</small></span>
                <span className={`toggle ${soundOn ? 'on' : ''}`}><i /></span>
              </button>
              <div className="settings-summary">
                <div><small>HOTEL MONEY</small><strong>${Math.floor(snapshot.money).toLocaleString('en-US')}</strong></div>
                <div><small>CHECKED OUT</small><strong>{snapshot.checkedIn}</strong></div>
                <div><small>STAFF</small><strong>{snapshot.staffTotal}</strong></div>
                <div><small>OPEN ROOMS</small><strong>{snapshot.unlockedCount}/{ROOMS.length}</strong></div>
              </div>
              <div className="settings-actions">
                <button className="secondary-button" onClick={() => { persist(gameRef.current); showToast('Progress saved locally.'); setSettingsOpen(false) }}><Check size={17} /> Save & close</button>
                <button className="danger-button" onClick={handleReset}><RotateCcw size={17} /> Start over</button>
              </div>
              <p className="save-note">Your hotel saves automatically in this browser. Reset cannot be undone.</p>
            </div>
          </div>
        </div>
      )}

      {offlineReport && (
        <div className="welcome-toast">
          <span className="welcome-icon"><Star size={19} fill="currentColor" /></span>
          <div>
            <strong>Welcome back</strong>
            <span>Your team earned ${offlineReport.money} while you were away.</span>
          </div>
          <button onClick={() => setOfflineReport(null)} aria-label="Dismiss"><X size={16} /></button>
        </div>
      )}

      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>
  )
}

function persist(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameSnapshot(state)))
  } catch {
    // Storage may be unavailable; the in-memory hotel still runs.
  }
}

function buildUiSnapshot(state) {
  const rooms = Object.fromEntries(ROOMS.map((room) => {
    const data = state.roomState[room.id]
    return [room.id, { unlocked: data.unlocked, status: data.status === 'occupied' ? 'occupied' : data.status, label: snapshotRoomLabel(room.kind) }]
  }))
  const unlocked = ROOMS.filter((room) => state.roomState[room.id].unlocked)
  const cleanRooms = unlocked.filter((room) => state.roomState[room.id].status === 'clean').length
  const occupiedRooms = unlocked.filter((room) => state.roomState[room.id].status === 'occupied').length
  const dirtyRooms = unlocked.filter((room) => state.roomState[room.id].status === 'dirty').length
  const waiting = state.lobbyGuests.length
  const cleanRoom = unlocked.find((room) => state.roomState[room.id].status === 'clean')
  const staffTotal = Object.values(state.staff).reduce((sum, item) => sum + (item.level || 0), 0)
  const upgradeTotal = Object.values(state.upgrades).reduce((sum, level) => sum + level, 0)
  const cargo = { ...state.player.cargo }
  return {
    money: state.money,
    cashDesk: Math.floor(state.cashDesk || 0),
    checkedIn: state.checkedIn,
    served: state.checkedIn,
    inventory: { linens: totalStock(state, 'linens'), trays: totalStock(state, 'trays'), cash: totalStock(state, 'cash') },
    cargo,
    cargoTotal: playerCargoCount(state),
    cargoMax: totalCarryCapacity(state),
    capacities: Object.fromEntries(['linens', 'trays', 'cash'].map((type) => [type, carryCapacity(state, type)])),
    rooms,
    unlockedCount: unlocked.length,
    cleanRooms,
    occupiedRooms,
    dirtyRooms,
    waiting,
    maxGuests: MAX_GUESTS,
    nextGuest: state.lobbyGuests[0] || { skin: 0, hair: 0, suit: 0 },
    nextIncome: cleanRoom ? roomIncome(state, cleanRoom) : 0,
    staff: Object.fromEntries(Object.entries(state.staff).map(([role, data]) => [role, data.level])),
    upgrades: state.upgrades,
    tutorial: state.tutorial.completed,
    soundOn: state.settings.sound,
    playSeconds: state.stats.playSeconds,
    staffTotal,
    upgradeTotal,
  }
}

function snapshotRoomLabel(kind) {
  return kind === 'suite' ? 'Suite' : kind === 'double' ? 'Double' : 'Standard'
}

function getSmartHint(state) {
  if ((state.cashDesk || 0) > 0) return 'Payments are stacking as green notes at the CASH square. Walk over and click to collect and bank them.'
  if (state.lobbyGuests.length > 0) {
    const clean = ROOMS.find((room) => state.roomState[room.id].unlocked && state.roomState[room.id].status === 'clean')
    const dirty = ROOMS.find((room) => state.roomState[room.id].unlocked && state.roomState[room.id].status === 'dirty')
    if (clean) return 'Guests are waiting in the lobby. Walk to reception and click to check one into a clean room.'
    if (dirty) return 'No clean room yet. Walk into a messy room with linens to turn it over.'
  }
  const dirty = ROOMS.find((room) => state.roomState[room.id].unlocked && state.roomState[room.id].status === 'dirty')
  if (dirty && totalStock(state, 'linens') === 0) return 'Your trolley has no linens. Walk to the LINENS square and click to load up.'
  if (dirty) return 'A room needs cleaning. Walk into it to freshen it up for the next guest.'
  const locked = ROOMS.find((room) => !state.roomState[room.id].unlocked)
  if (locked && state.money >= locked.cost) return 'You can open a new room. Walk to the UNLOCK square or click the locked room.'
  const occupied = ROOMS.find((room) => state.roomState[room.id].unlocked && state.roomState[room.id].status === 'occupied' && !state.roomState[room.id].guest?.breakfast)
  if (occupied) return 'A guest is in their room. Stand at the breakfast counter and click to deliver a tray for a tip.'
  if (!state.staff.housekeeper.level && state.money >= staffCost(state, 'housekeeper')) return 'You can afford your first Housekeeper. Open Team and hire help.'
  return 'Take your time: clean rooms, check guests in, serve breakfast and grow the hotel.'
}

function FlowRow({ icon, title, subtitle, kind, progress }) {
  return (
    <div className={`flow-row flow-${kind}`}>
      <span className="flow-icon">{icon}</span>
      <div className="flow-copy">
        <strong>{title}</strong>
        <span>{subtitle}</span>
      </div>
      {kind === 'working' && (
        <div className="flow-progress"><i style={{ width: `${Math.max(4, Math.min(100, progress * 100))}%` }} /></div>
      )}
      {kind === 'ready' && <span className="flow-status"><Check size={13} /></span>}
      {kind === 'alert' && <span className="flow-status alert">!</span>}
      {kind === 'idle' && <span className="flow-status muted">—</span>}
    </div>
  )
}

function CustomerAvatar({ guest }) {
  const skins = ['#f2c49d', '#d79b72', '#a96f4d', '#f6d4b4', '#7f513c']
  const suits = ['#d76547', '#3e8b82', '#e1a746', '#776a9d', '#4f7e5a']
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill={suits[(guest?.suit || 0) % 5]} />
      <rect x="13" y="31" width="22" height="17" rx="8" fill={suits[(guest?.suit || 0) % 5]} />
      <circle cx="24" cy="22" r="11" fill={skins[(guest?.skin || 0) % 5]} />
    </svg>
  )
}

function CompassMark() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="m12.8 7.2-1.9 4-4 1.6 1.9-4 4-1.6Z" fill="currentColor" />
    </svg>
  )
}

function SparkleIcon({ size = 20 }) {
  return <Star size={size} />
}
