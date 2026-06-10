<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useFlightStore } from '../stores/flightStore'
import { useATCStore } from '../stores/atcStore'
import { useMissionStore } from '../stores/missionStore'
import { AdvancedFlightPhysics } from '../game/AdvancedFlightPhysics'
import { WeatherSystem, WEATHER_PRESETS } from '../game/WeatherSystem'
import { FaultSystem } from '../game/FaultSystem'
import { TrainingSystem } from '../game/TrainingSystem'
import { ThreeScene } from '../game/ThreeScene'
import { ATCSystem } from '../game/ATCSystem'
import { MissionSystem } from '../game/MissionSystem'
import { ScoringSystem } from '../game/ScoringSystem'
import { getAirportById, getAirportList } from '../game/AirportDatabase'
import type { FlightState, Vector3, TouchdownData } from '../game/types'
import type { FlightPhase } from '../stores/flightStore'
import AirspeedIndicator from './InstrumentPanel/AirspeedIndicator.vue'
import Altimeter from './InstrumentPanel/Altimeter.vue'
import AttitudeIndicator from './InstrumentPanel/AttitudeIndicator.vue'
import HeadingIndicator from './InstrumentPanel/HeadingIndicator.vue'
import VSI from './InstrumentPanel/VSI.vue'
import ControlPanel from './ControlPanel.vue'
import ATCPanel from './ATCPanel.vue'
import MissionPanel from './MissionPanel.vue'
import ResultScreen from './ResultScreen.vue'

const flightStore = useFlightStore()
const atcStore = useATCStore()
const missionStore = useMissionStore()

const {
  position, pitch, roll, yaw, airspeed, verticalSpeed, groundSpeed, mach, angleOfAttack, gForce,
  throttle, elevator, aileron, rudder, flaps, gear, brakes, phase, stalled, spinning,
  selectedAircraftId, selectedAirportId, selectedWeatherId, selectedMissionId,
  systemsState, activeFaults, weatherState
} = storeToRefs(flightStore)
const { currentInstruction, instructionHistory, acknowledged } = storeToRefs(atcStore)
const { missionProgress, checkpointsPassed, score, missionComplete } = storeToRefs(missionStore)

const canvasContainer = ref<HTMLElement | null>(null)
let threeScene: ThreeScene | null = null
let animationFrameId: number = 0
let lastTime = 0
let flightHistory: FlightState[] = []
let touchdownOccurred = false
let gameStartTime = 0

let physicsEngine: AdvancedFlightPhysics | null = null
let weatherSystem: WeatherSystem | null = null
let faultSystem: FaultSystem | null = null
let trainingSystem: TrainingSystem | null = null

const physicsState = ref<FlightState>({
  position: { x: 0, y: 2, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  angularVelocity: { x: 0, y: 0, z: 0 },
  pitch: 0,
  roll: 0,
  yaw: 0,
  throttle: 0,
  elevator: 0,
  aileron: 0,
  rudder: 0,
  flaps: 0,
  gear: true,
  angleOfAttack: 0,
  sideslipAngle: 0,
  dynamicPressure: 0,
  mach: 0,
  gForce: 0,
  stalled: false,
  spinning: false,
})

const mousePosition = ref({ x: 0, y: 0 })
const touchdownData = ref<TouchdownData | null>(null)
const faultNotifications = ref<{ id: string; message: string; severity: string }[]>([])
const trainingObjectives = ref<{ name: string; status: string; score: number; max: number }[]>([])
const showWarningOverlay = ref(false)
const stallWarningActive = ref(false)
const gpwsWarningText = ref('')

const altitudeFeet = computed(() => (position.value.y * 3.28084).toFixed(0))
const fuelRemaining = computed(() => {
  if (!systemsState.value) return 0
  return Math.round(systemsState.value.fuel.total)
})

const checkpointsForDisplay = computed(() => {
  return MissionSystem.checkpoints.map(cp => ({
    id: cp.id,
    name: cp.name,
    passed: checkpointsPassed.value.includes(cp.id),
  }))
})

const grade = computed(() => ScoringSystem.getGrade(score.value.total))

const keysPressed = ref<Set<string>>(new Set())

function initSystems() {
  physicsEngine = new AdvancedFlightPhysics(selectedAircraftId.value)
  weatherSystem = new WeatherSystem(selectedWeatherId.value)
  faultSystem = new FaultSystem(selectedAircraftId.value)
  trainingSystem = new TrainingSystem()

  faultSystem.setOnFaultCallback((fault) => {
    faultNotifications.value.push({
      id: fault.id,
      message: `${fault.name}: ${fault.description}`,
      severity: fault.severity,
    })
    setTimeout(() => {
      faultNotifications.value = faultNotifications.value.filter(f => f.id !== fault.id)
    }, 8000)
  })

  if (selectedMissionId.value) {
    trainingSystem.startMission(selectedMissionId.value)
  }

  const airport = getAirportById(selectedAirportId.value)
  if (airport) {
    const runway = airport.runways[0]
    physicsState.value.position = { ...runway.position }
    physicsState.value.position.y += 2
  }
}

function handleKeyDown(e: KeyboardEvent) {
  if (keysPressed.value.has(e.code)) return
  keysPressed.value.add(e.code)

  switch (e.code) {
    case 'KeyW':
      flightStore.setControls({ throttle: Math.min(100, throttle.value + 2) })
      break
    case 'KeyS':
      flightStore.setControls({ throttle: Math.max(0, throttle.value - 2) })
      break
    case 'KeyA':
      flightStore.setControls({ rudder: -1 })
      break
    case 'KeyD':
      flightStore.setControls({ rudder: 1 })
      break
    case 'KeyF':
      if (systemsState.value?.flightControls.flapsOperational !== false) {
        const totalFlaps = physicsEngine?.getAircraftSpec().flapsLiftFactor.length || 4
        flightStore.setSystems({ flaps: (flaps.value + 1) % totalFlaps })
      }
      break
    case 'KeyG':
      if (systemsState.value?.flightControls.gearOperational !== false) {
        flightStore.setSystems({ gear: !gear.value })
      }
      break
    case 'KeyB':
      if (systemsState.value?.flightControls.brakesOperational !== false) {
        flightStore.setSystems({ brakes: !brakes.value })
      }
      break
    case 'Space':
      atcStore.acknowledgeInstruction()
      break
    case 'KeyP':
      if (faultSystem) {
        const types: Array<'engine_failure' | 'bird_strike' | 'fuel_leak' | 'hydraulic_leak' | 'electrical_failure' | 'flap_failure' | 'gear_failure' | 'pitot_blockage' | 'gyro_failure'> =
          ['engine_failure', 'bird_strike', 'fuel_leak', 'hydraulic_leak', 'electrical_failure', 'flap_failure', 'gear_failure', 'pitot_blockage', 'gyro_failure']
        const randomType = types[Math.floor(Math.random() * types.length)]
        faultSystem.addManualFault(randomType, 0)
      }
      break
    case 'KeyL':
      if (faultSystem) {
        const list = faultSystem.getActiveFaults()
        if (list.length > 0) faultSystem.deactivateFault(list[0].id)
      }
      break
  }
}

function handleKeyUp(e: KeyboardEvent) {
  keysPressed.value.delete(e.code)

  if (e.code === 'KeyA' || e.code === 'KeyD') {
    flightStore.setControls({ rudder: 0 })
  }
}

function handleMouseMove(e: MouseEvent) {
  const container = canvasContainer.value
  if (!container) return

  const rect = container.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2

  mousePosition.value = {
    x: Math.max(-1, Math.min(1, ((e.clientX - centerX) / (rect.width / 2)))),
    y: Math.max(-1, Math.min(1, ((e.clientY - centerY) / (rect.height / 2)))),
  }
}

function determinePhase(state: FlightState, passedIds: string[]): FlightPhase {
  if (passedIds.includes('touchdown')) return 'landing'
  if (passedIds.includes('approach_altitude')) return 'approach'
  if (passedIds.includes('descent_start')) return 'descent'
  if (passedIds.includes('cruise_altitude')) return 'cruise'
  if (passedIds.includes('climb_1000')) return 'climb'
  if (passedIds.includes('liftoff')) return 'takeoff'
  if (passedIds.includes('runway_entry')) return 'taxi'
  return 'parked'
}

function gameLoop(currentTime: number) {
  if (!lastTime) lastTime = currentTime
  const dt = Math.min(0.05, (currentTime - lastTime) / 1000)
  lastTime = currentTime
  if (!gameStartTime) gameStartTime = currentTime
  const elapsedSeconds = (currentTime - gameStartTime) / 1000

  if (!physicsEngine || !weatherSystem || !faultSystem) {
    animationFrameId = requestAnimationFrame(gameLoop)
    return
  }

  const elevatorInput = systemsState.value?.flightControls.elevatorOperational === false
    ? -mousePosition.value.y * 0.2
    : -mousePosition.value.y
  const aileronInput = systemsState.value?.flightControls.aileronOperational === false
    ? mousePosition.value.x * 0.2
    : mousePosition.value.x
  const rudderInput = systemsState.value?.flightControls.rudderOperational === false
    ? rudder.value * 0.2
    : rudder.value

  const prevState = { ...physicsState.value }
  physicsState.value.throttle = throttle.value / 100
  physicsState.value.elevator = elevatorInput
  physicsState.value.aileron = aileronInput
  physicsState.value.rudder = rudderInput
  physicsState.value.flaps = flaps.value
  physicsState.value.gear = gear.value

  const currentWeather = weatherSystem.update(dt)
  flightStore.setWeatherState(currentWeather)

  const faultCtx = {
    altitude: physicsState.value.position.y,
    airspeed: Math.sqrt(physicsState.value.velocity.x ** 2 + physicsState.value.velocity.y ** 2 + physicsState.value.velocity.z ** 2),
    mach: physicsState.value.mach,
    phase: phase.value,
    elapsedTime: elapsedSeconds,
    weatherId: selectedWeatherId.value,
    fuelLevel: systemsState.value ? systemsState.value.fuel.total / physicsEngine.getAircraftSpec().maxFuel : 1,
    gForce: physicsState.value.gForce,
    aoa: physicsState.value.angleOfAttack,
  }

  const faultResult = faultSystem.update(
    dt,
    faultCtx,
    selectedWeatherId.value,
    throttle.value / 100
  )
  faultSystem.updateIcing(dt, currentWeather.icingSeverity, physicsState.value.position.y, currentWeather.temperature)
  flightStore.setSystemsState(faultResult.systems)
  flightStore.setActiveFaults(faultSystem.getActiveFaults())

  const newState = physicsEngine.update(
    physicsState.value,
    currentWeather,
    faultResult.systems,
    elapsedSeconds,
    dt
  )
  physicsState.value = newState

  stallWarningActive.value = faultResult.systems.warnings.stallWarning && !faultResult.systems.instruments.airspeedOperational === false
  gpwsWarningText.value = faultResult.systems.warnings.gpwsWarning || ''
  showWarningOverlay.value = stallWarningActive.value || !!gpwsWarningText.value

  flightHistory.push({ ...newState })
  if (flightHistory.length > 120) flightHistory.shift()

  const indicatedAS = faultResult.systems.instruments.airspeedOperational
    ? physicsEngine.getIndicatedAirspeed(newState.velocity, newState.position.y)
    : airspeed.value + (Math.random() - 0.5) * 5
  const tas = physicsEngine.getTrueAirspeed(newState.velocity)
  const vs = faultResult.systems.instruments.vsiOperational
    ? physicsEngine.getVerticalSpeed(newState.velocity)
    : verticalSpeed.value + (Math.random() - 0.5) * 50
  const gs = physicsEngine.getGroundSpeed(newState.velocity)

  const displayedAlt = faultResult.systems.instruments.altimeterOperational
    ? newState.position.y * 3.28084
    : altitudeFeet.value + (Math.random() - 0.5) * 30

  flightStore.setPosition({
    x: newState.position.x,
    y: faultResult.systems.instruments.altimeterOperational ? newState.position.y : position.value.y,
    z: newState.position.z,
  })
  flightStore.setAttitude({
    pitch: faultResult.systems.instruments.attitudeOperational ? newState.pitch : pitch.value + (Math.random() - 0.5) * 1,
    roll: faultResult.systems.instruments.attitudeOperational ? newState.roll : roll.value + (Math.random() - 0.5) * 1,
    yaw: faultResult.systems.instruments.headingOperational ? newState.yaw : yaw.value + (Math.random() - 0.5) * 1,
  })
  flightStore.setSpeeds({
    airspeed: indicatedAS,
    trueAirspeed: tas,
    verticalSpeed: vs,
    groundSpeed: gs,
    mach: newState.mach,
    angleOfAttack: newState.angleOfAttack,
    gForce: newState.gForce,
  })
  flightStore.setControls({
    elevator: elevatorInput,
    aileron: aileronInput,
  })
  flightStore.setAdvancedState({
    stalled: newState.stalled,
    spinning: newState.spinning,
    sideslipAngle: newState.sideslipAngle,
  })

  const newlyPassed = MissionSystem.checkCheckpoints(
    newState,
    checkpointsPassed.value,
    prevState
  )

  let landedNow = false
  for (const cp of newlyPassed) {
    missionStore.addCheckpoint(cp.id)

    if (cp.id === 'touchdown') {
      touchdownOccurred = true
      landedNow = true
      touchdownData.value = {
        verticalSpeed: vs,
        lateralOffset: Math.abs(newState.position.x) * 3.28084,
        pitch: newState.pitch,
        roll: newState.roll,
      }
    }
  }

  const progress = Math.round(MissionSystem.calculateProgress(checkpointsPassed.value))
  missionStore.updateProgress(progress)

  const newPhase = determinePhase(newState, checkpointsPassed.value)
  if (newPhase !== phase.value) {
    flightStore.setPhase(newPhase)
    const instructionText = ATCSystem.getInstructionForPhase(newPhase)
    if (instructionText) {
      atcStore.addInstruction({
        text: instructionText,
        type: ATCSystem.getInstructionTypeForPhase(newPhase),
      })
    }

    if (newPhase === 'climb' || newPhase === 'takeoff') {
      const takeoffEval = ScoringSystem.evaluateTakeoff(newState, flightHistory)
      missionStore.setPhaseScore('takeoffScore', takeoffEval.score)
    }
  }

  if (phase.value === 'cruise') {
    const cruiseEval = ScoringSystem.evaluateCruise(newState, flightHistory)
    missionStore.setPhaseScore('cruiseScore', cruiseEval.score)
  }

  if (trainingSystem && selectedMissionId.value) {
    const activeFaultIds = faultSystem.getActiveFaults().map(f => f.type)
    const landingsCount = landedNow ? 1 : 0
    const totalLandings = (missionStore as any).totalLandings || 0
    const trainingResult = trainingSystem.update(newState, faultResult.systems, {
      elapsedTime: elapsedSeconds,
      altitude: displayedAlt,
      airspeed: indicatedAS,
      heading: newState.yaw,
      phase: newPhase,
      checkpoints: checkpointsPassed.value,
      faults: activeFaultIds,
      landings: totalLandings + landingsCount,
      totalFlightTime: elapsedSeconds / 3600,
    })
    trainingObjectives.value = trainingResult.updatedObjectives.map(o => ({
      name: o.name,
      status: o.status,
      score: o.currentScore,
      max: o.passingScore,
    }))
  }

  if (threeScene) {
    threeScene.update(
      newState.position,
      {
        pitch: newState.pitch,
        roll: newState.roll,
        yaw: newState.yaw,
      },
      {
        fogDensity: weatherSystem.getFogDensity(),
        weatherId: selectedWeatherId.value,
        precipitation: currentWeather.precipitation,
      }
    )
    threeScene.render()
  }

  if (touchdownOccurred && touchdownData.value) {
    const landingEval = ScoringSystem.evaluateLanding(newState, touchdownData.value)
    missionStore.setPhaseScore('landingScore', landingEval.score)
    missionStore.completeMission()
    touchdownOccurred = false
    ;(missionStore as any).totalLandings = ((missionStore as any).totalLandings || 0) + 1
  }

  if (!missionComplete.value) {
    animationFrameId = requestAnimationFrame(gameLoop)
  }
}

function handleRestart() {
  cancelAnimationFrame(animationFrameId)
  flightStore.resetFlight()
  atcStore.resetATC()
  missionStore.resetMission()

  initSystems()

  physicsState.value = {
    position: { x: 0, y: 2, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttle: 0,
    elevator: 0,
    aileron: 0,
    rudder: 0,
    flaps: 0,
    gear: true,
    angleOfAttack: 0,
    sideslipAngle: 0,
    dynamicPressure: 0,
    mach: 0,
    gForce: 0,
    stalled: false,
    spinning: false,
  }

  flightHistory = []
  touchdownOccurred = false
  touchdownData.value = null
  lastTime = 0
  gameStartTime = 0
  faultNotifications.value = []

  const firstInstruction = ATCSystem.getInstructionForPhase('parked')
  if (firstInstruction) {
    atcStore.addInstruction({
      text: firstInstruction,
      type: ATCSystem.getInstructionTypeForPhase('parked'),
    })
  }

  animationFrameId = requestAnimationFrame(gameLoop)
}

watch([throttle, flaps, gear, brakes], () => {
  physicsState.value.throttle = throttle.value / 100
  physicsState.value.flaps = flaps.value
  physicsState.value.gear = gear.value
})

onMounted(() => {
  if (canvasContainer.value) {
    threeScene = new ThreeScene(canvasContainer.value)
    threeScene.init()
  }

  initSystems()

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  window.addEventListener('mousemove', handleMouseMove)

  const firstInstruction = ATCSystem.getInstructionForPhase('parked')
  if (firstInstruction) {
    atcStore.addInstruction({
      text: firstInstruction,
      type: ATCSystem.getInstructionTypeForPhase('parked'),
    })
  }

  animationFrameId = requestAnimationFrame(gameLoop)
})

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId)
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  window.removeEventListener('mousemove', handleMouseMove)

  if (threeScene) {
    threeScene.dispose()
    threeScene = null
  }
})
</script>

<template>
  <div class="cockpit-container relative w-screen h-screen overflow-hidden bg-black">
    <div ref="canvasContainer" class="absolute inset-0 w-full h-full" />

    <!-- 警告叠层 -->
    <Transition name="warning">
      <div v-if="showWarningOverlay" class="warning-overlay">
        <div v-if="stallWarningActive" class="stall-warning">
          <span class="warning-text">⚠ 失速 ⚠</span>
          <span class="warning-sub">推杆！减小攻角！</span>
        </div>
        <div v-if="gpwsWarningText" class="gpws-warning">
          <span class="warning-text">🚨 {{ gpwsWarningText }} 🚨</span>
        </div>
      </div>
    </Transition>

    <!-- 故障通知 -->
    <div class="fault-notifications">
      <TransitionGroup name="fault">
        <div
          v-for="nf in faultNotifications"
          :key="nf.id"
          class="fault-alert"
          :class="nf.severity"
        >
          <strong>{{ nf.severity === 'catastrophic' ? '🔴' : nf.severity === 'critical' ? '🟠' : nf.severity === 'major' ? '🟡' : '🔵' }}</strong>
          <span>{{ nf.message }}</span>
        </div>
      </TransitionGroup>
    </div>

    <!-- 训练目标面板 -->
    <div v-if="trainingObjectives.length > 0" class="training-panel">
      <h4>🎯 训练目标</h4>
      <div v-for="(obj, i) in trainingObjectives.slice(0, 4)" :key="i" class="objective-item" :class="obj.status">
        <span class="obj-name">{{ obj.name }}</span>
        <span class="obj-status">
          {{ obj.status === 'completed' ? '✓' : obj.status === 'failed' ? '✗' : obj.status === 'in_progress' ? '⏳' : '○' }}
          {{ obj.score }}/{{ obj.max }}
        </span>
      </div>
    </div>

    <!-- 高级仪表显示 -->
    <div class="advanced-instruments">
      <div class="adv-item">
        <span class="adv-label">M数</span>
        <span class="adv-value">{{ mach.toFixed(2) }}</span>
      </div>
      <div class="adv-item">
        <span class="adv-label">攻角</span>
        <span class="adv-value" :class="{ warn: Math.abs(angleOfAttack) > 12 }">
          {{ angleOfAttack.toFixed(1) }}°
        </span>
      </div>
      <div class="adv-item">
        <span class="adv-label">过载</span>
        <span class="adv-value" :class="{ danger: gForce > 5 }">
          {{ gForce.toFixed(1) }}G
        </span>
      </div>
      <div class="adv-item">
        <span class="adv-label">燃油</span>
        <span class="adv-value">{{ fuelRemaining }} kg</span>
      </div>
      <div class="adv-item status-badges">
        <span v-if="stalled" class="badge danger">失速</span>
        <span v-if="spinning" class="badge critical">螺旋</span>
        <span v-if="activeFaults.length > 0" class="badge warning">
          {{ activeFaults.length }}个故障
        </span>
      </div>
    </div>

    <!-- 底部主要仪表 -->
    <div class="absolute bottom-0 left-0 right-0 flex justify-center items-end gap-4 pb-4 pointer-events-none z-10">
      <AirspeedIndicator :airspeed="airspeed" />
      <AttitudeIndicator :pitch="pitch" :roll="roll" />
      <Altimeter :altitude="Number(altitudeFeet)" />
      <HeadingIndicator :heading="yaw" />
      <VSI :vertical-speed="verticalSpeed" />
    </div>

    <!-- 控制面板 -->
    <div class="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-20">
      <ControlPanel
        :throttle="throttle"
        :flaps="flaps"
        :gear="gear"
        :brakes="brakes"
        :max-flaps="physicsEngine?.getAircraftSpec().flapsLiftFactor.length || 4"
        @update:throttle="(v) => flightStore.setControls({ throttle: v })"
        @update:flaps="(v) => flightStore.setSystems({ flaps: v })"
        @update:gear="(v) => flightStore.setSystems({ gear: v })"
        @update:brakes="(v) => flightStore.setSystems({ brakes: v })"
      />
    </div>

    <ATCPanel
      :instruction="currentInstruction"
      :acknowledged="acknowledged"
      :history="instructionHistory"
      @acknowledge="atcStore.acknowledgeInstruction()"
    />

    <MissionPanel
      :progress="missionProgress"
      :checkpoints="checkpointsForDisplay"
    />

    <ResultScreen
      v-if="missionComplete"
      :score="score"
      :grade="grade"
      @restart="handleRestart"
    />
  </div>
</template>

<style scoped>
.cockpit-container {
  cursor: crosshair;
}

.warning-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 50;
  text-align: center;
  pointer-events: none;
  animation: pulse 0.5s infinite;
}

.stall-warning,
.gpws-warning {
  background: rgba(255, 0, 0, 0.25);
  border: 2px solid #ff4444;
  border-radius: 8px;
  padding: 1.5rem 3rem;
  margin: 1rem;
  backdrop-filter: blur(4px);
}

.warning-text {
  display: block;
  font-size: 2.5rem;
  font-weight: 900;
  color: #ff4444;
  text-shadow: 0 0 20px rgba(255, 0, 0, 0.8);
  letter-spacing: 0.3em;
}

.warning-sub {
  display: block;
  font-size: 1.2rem;
  color: #ffaaaa;
  margin-top: 0.5rem;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.fault-notifications {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: 420px;
}

.fault-alert {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.8rem 1.2rem;
  border-radius: 6px;
  font-size: 0.9rem;
  backdrop-filter: blur(8px);
  border-left: 4px solid;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

.fault-alert.catastrophic {
  background: rgba(127, 0, 0, 0.85);
  border-color: #ff0000;
  color: #ffcccc;
}

.fault-alert.critical {
  background: rgba(160, 80, 0, 0.85);
  border-color: #ff8800;
  color: #ffddaa;
}

.fault-alert.major {
  background: rgba(160, 160, 0, 0.8);
  border-color: #ffdd00;
  color: #ffffcc;
}

.fault-alert.minor {
  background: rgba(30, 60, 120, 0.85);
  border-color: #3388ff;
  color: #ccddff;
}

.fault-enter-active,
.fault-leave-active {
  transition: all 0.4s ease;
}

.fault-enter-from {
  opacity: 0;
  transform: translateX(100px);
}

.fault-leave-to {
  opacity: 0;
  transform: translateX(100px);
}

.training-panel {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 30;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(96, 165, 250, 0.3);
  border-radius: 8px;
  padding: 1rem 1.25rem;
  min-width: 280px;
  backdrop-filter: blur(8px);
}

.training-panel h4 {
  margin: 0 0 0.75rem 0;
  font-size: 1rem;
  color: #93c5fd;
  letter-spacing: 0.1em;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(96, 165, 250, 0.2);
}

.objective-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
  font-size: 0.85rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.objective-item:last-child {
  border-bottom: none;
}

.objective-item.completed .obj-name { color: #4ade80; }
.objective-item.in_progress .obj-name { color: #fbbf24; }
.objective-item.failed .obj-name { color: #f87171; }
.objective-item.pending .obj-name { color: #94a3b8; }

.obj-status {
  font-family: monospace;
  color: #cbd5e1;
  font-size: 0.8rem;
}

.advanced-instruments {
  position: absolute;
  top: 1rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 25;
  display: flex;
  gap: 1.25rem;
  padding: 0.75rem 1.5rem;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(96, 165, 250, 0.2);
  border-radius: 8px;
  backdrop-filter: blur(8px);
}

.adv-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 70px;
}

.adv-label {
  font-size: 0.7rem;
  color: #64748b;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.adv-value {
  font-size: 1.1rem;
  font-weight: 700;
  color: #e2e8f0;
  font-family: 'Consolas', monospace;
}

.adv-value.warn { color: #fbbf24; }
.adv-value.danger { color: #f87171; }

.status-badges {
  flex-direction: row;
  align-items: center;
  gap: 0.4rem;
}

.badge {
  padding: 0.25rem 0.6rem;
  border-radius: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.badge.danger {
  background: rgba(239, 68, 68, 0.25);
  color: #fca5a5;
  border: 1px solid #ef4444;
  animation: pulse-badge 1s infinite;
}

.badge.critical {
  background: rgba(249, 115, 22, 0.25);
  color: #fdba74;
  border: 1px solid #f97316;
  animation: pulse-badge 0.8s infinite;
}

.badge.warning {
  background: rgba(234, 179, 8, 0.2);
  color: #fde047;
  border: 1px solid #eab308;
}

@keyframes pulse-badge {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.warning-enter-active,
.warning-leave-active {
  transition: opacity 0.3s ease;
}

.warning-enter-from,
.warning-leave-to {
  opacity: 0;
}
</style>
