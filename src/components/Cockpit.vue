<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useFlightStore } from '../stores/flightStore'
import { useATCStore } from '../stores/atcStore'
import { useMissionStore } from '../stores/missionStore'
import { FlightPhysics } from '../game/FlightPhysics'
import { ThreeScene } from '../game/ThreeScene'
import { ATCSystem } from '../game/ATCSystem'
import { MissionSystem } from '../game/MissionSystem'
import { ScoringSystem } from '../game/ScoringSystem'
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

const { position, pitch, roll, yaw, airspeed, verticalSpeed, groundSpeed, throttle, elevator, aileron, rudder, flaps, gear, brakes, phase } = storeToRefs(flightStore)
const { currentInstruction, instructionHistory, acknowledged } = storeToRefs(atcStore)
const { missionProgress, checkpointsPassed, score, missionComplete } = storeToRefs(missionStore)

const canvasContainer = ref<HTMLElement | null>(null)
let threeScene: ThreeScene | null = null
let animationFrameId: number = 0
let lastTime = 0
let flightHistory: FlightState[] = []
let touchdownOccurred = false

const physicsState = ref<FlightState>({
  position: { x: 0, y: 2, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  pitch: 0,
  roll: 0,
  yaw: 0,
  throttle: 0,
  elevator: 0,
  aileron: 0,
  rudder: 0,
  flaps: 0,
  gear: true,
})

const mousePosition = ref({ x: 0, y: 0 })
const touchdownData = ref<TouchdownData | null>(null)

const altitudeFeet = computed(() => FlightPhysics.metersToFeet(position.value.y))

const checkpointsForDisplay = computed(() => {
  return MissionSystem.checkpoints.map(cp => ({
    id: cp.id,
    name: cp.name,
    passed: checkpointsPassed.value.includes(cp.id),
  }))
})

const grade = computed(() => ScoringSystem.getGrade(score.value.total))

const keysPressed = ref<Set<string>>(new Set())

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
      flightStore.setSystems({ flaps: (flaps.value + 1) % 4 })
      break
    case 'KeyG':
      flightStore.setSystems({ gear: !gear.value })
      break
    case 'KeyB':
      flightStore.setSystems({ brakes: !brakes.value })
      break
    case 'Space':
      atcStore.acknowledgeInstruction()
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

  const elevatorInput = -mousePosition.value.y
  const aileronInput = mousePosition.value.x

  const prevState = { ...physicsState.value }
  physicsState.value.throttle = throttle.value / 100
  physicsState.value.elevator = elevatorInput
  physicsState.value.aileron = aileronInput
  physicsState.value.rudder = rudder.value
  physicsState.value.flaps = flaps.value
  physicsState.value.gear = gear.value

  const newState = FlightPhysics.update(physicsState.value, dt)
  physicsState.value = newState

  flightHistory.push({ ...newState })
  if (flightHistory.length > 60) flightHistory.shift()

  const newAirspeed = FlightPhysics.getAirspeedFromVelocity(newState.velocity)
  const newVerticalSpeed = FlightPhysics.getVerticalSpeed(newState.velocity)
  const newGroundSpeed = Math.sqrt(newState.velocity.x ** 2 + newState.velocity.z ** 2) * 1.94384

  flightStore.setPosition({
    x: newState.position.x,
    y: newState.position.y,
    z: newState.position.z,
  })
  flightStore.setAttitude({
    pitch: newState.pitch,
    roll: newState.roll,
    yaw: newState.yaw,
  })
  flightStore.setSpeeds({
    airspeed: newAirspeed,
    verticalSpeed: newVerticalSpeed,
    groundSpeed: newGroundSpeed,
  })
  flightStore.setControls({
    elevator: elevatorInput,
    aileron: aileronInput,
  })

  const newlyPassed = MissionSystem.checkCheckpoints(
    newState,
    checkpointsPassed.value,
    prevState
  )

  for (const cp of newlyPassed) {
    missionStore.addCheckpoint(cp.id)

    if (cp.id === 'touchdown') {
      touchdownOccurred = true
      touchdownData.value = {
        verticalSpeed: newVerticalSpeed,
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

  if (threeScene) {
    threeScene.update(newState.position, {
      pitch: newState.pitch,
      roll: newState.roll,
      yaw: newState.yaw,
    })
    threeScene.render()
  }

  if (touchdownOccurred && touchdownData.value) {
    const landingEval = ScoringSystem.evaluateLanding(newState, touchdownData.value)
    missionStore.setPhaseScore('landingScore', landingEval.score)
    missionStore.completeMission()
    touchdownOccurred = false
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

  physicsState.value = {
    position: { x: 0, y: 2, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttle: 0,
    elevator: 0,
    aileron: 0,
    rudder: 0,
    flaps: 0,
    gear: true,
  }

  flightHistory = []
  touchdownOccurred = false
  touchdownData.value = null
  lastTime = 0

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

    <div class="absolute bottom-0 left-0 right-0 flex justify-center items-end gap-4 pb-4 pointer-events-none z-10">
      <AirspeedIndicator :airspeed="airspeed" />
      <AttitudeIndicator :pitch="pitch" :roll="roll" />
      <Altimeter :altitude="altitudeFeet" />
      <HeadingIndicator :heading="yaw" />
      <VSI :vertical-speed="verticalSpeed" />
    </div>

    <div class="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-20">
      <ControlPanel
        :throttle="throttle"
        :flaps="flaps"
        :gear="gear"
        :brakes="brakes"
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
</style>
