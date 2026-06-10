import { defineStore } from 'pinia'
import type { AircraftSystemsState, SystemFault, WeatherCondition } from '../game/types'

export type FlightPhase =
  | 'parked'
  | 'taxi'
  | 'takeoff'
  | 'climb'
  | 'cruise'
  | 'descent'
  | 'approach'
  | 'landing'
  | 'complete'

export interface Position {
  x: number
  y: number
  z: number
}

export interface Attitude {
  pitch: number
  roll: number
  yaw: number
}

export interface Speeds {
  airspeed: number
  verticalSpeed: number
  groundSpeed: number
  trueAirspeed: number
  mach: number
  angleOfAttack: number
  gForce: number
}

export interface Controls {
  throttle: number
  elevator: number
  aileron: number
  rudder: number
}

export interface Systems {
  flaps: number
  gear: boolean
  brakes: boolean
}

export interface AdvancedState {
  stalled: boolean
  spinning: boolean
  sideslipAngle: number
}

export const useFlightStore = defineStore('flight', {
  state: () => ({
    // 基本飞行状态
    position: { x: 0, y: 2, z: 0 } as Position,
    pitch: 0,
    roll: 0,
    yaw: 0,
    airspeed: 0,
    verticalSpeed: 0,
    groundSpeed: 0,
    trueAirspeed: 0,
    mach: 0,
    angleOfAttack: 0,
    gForce: 0,
    throttle: 0,
    elevator: 0,
    aileron: 0,
    rudder: 0,
    flaps: 0,
    gear: true,
    brakes: true,
    phase: 'parked' as FlightPhase,

    // 高级状态
    stalled: false,
    spinning: false,
    sideslipAngle: 0,

    // 配置
    selectedAircraftId: 'cessna172',
    selectedAirportId: 'ZBAA',
    selectedRunwayId: 'rwy18L',
    selectedWeatherId: 'clear',
    selectedMissionId: null as string | null,

    // 系统状态
    systemsState: null as AircraftSystemsState | null,
    activeFaults: [] as SystemFault[],
    weatherState: null as WeatherCondition | null,

    // 虚拟航空和网络
    selectedAirlineId: null as string | null,
    selectedRouteId: null as string | null,
    networkConnected: false,
    networkCallsign: '',
  }),

  getters: {
    isLanding: (state) => state.phase === 'landing' || state.phase === 'approach',
    isInAir: (state) => state.position.y > 50 / 3.28,
    isStalled: (state) => state.stalled,
    isSpinning: (state) => state.spinning,
  },

  actions: {
    setPosition(position: Partial<Position>) {
      this.position = { ...this.position, ...position }
    },
    setAttitude(attitude: Partial<Attitude>) {
      if (attitude.pitch !== undefined) this.pitch = attitude.pitch
      if (attitude.roll !== undefined) this.roll = attitude.roll
      if (attitude.yaw !== undefined) this.yaw = attitude.yaw
    },
    setSpeeds(speeds: Partial<Speeds>) {
      if (speeds.airspeed !== undefined) this.airspeed = speeds.airspeed
      if (speeds.verticalSpeed !== undefined) this.verticalSpeed = speeds.verticalSpeed
      if (speeds.groundSpeed !== undefined) this.groundSpeed = speeds.groundSpeed
      if (speeds.trueAirspeed !== undefined) this.trueAirspeed = speeds.trueAirspeed
      if (speeds.mach !== undefined) this.mach = speeds.mach
      if (speeds.angleOfAttack !== undefined) this.angleOfAttack = speeds.angleOfAttack
      if (speeds.gForce !== undefined) this.gForce = speeds.gForce
    },
    setControls(controls: Partial<Controls>) {
      if (controls.throttle !== undefined) this.throttle = controls.throttle
      if (controls.elevator !== undefined) this.elevator = controls.elevator
      if (controls.aileron !== undefined) this.aileron = controls.aileron
      if (controls.rudder !== undefined) this.rudder = controls.rudder
    },
    setSystems(systems: Partial<Systems>) {
      if (systems.flaps !== undefined) this.flaps = systems.flaps
      if (systems.gear !== undefined) this.gear = systems.gear
      if (systems.brakes !== undefined) this.brakes = systems.brakes
    },
    setAdvancedState(state: Partial<AdvancedState>) {
      if (state.stalled !== undefined) this.stalled = state.stalled
      if (state.spinning !== undefined) this.spinning = state.spinning
      if (state.sideslipAngle !== undefined) this.sideslipAngle = state.sideslipAngle
    },
    setPhase(phase: FlightPhase) {
      this.phase = phase
    },
    setAircraft(aircraftId: string) {
      this.selectedAircraftId = aircraftId
    },
    setAirport(airportId: string, runwayId?: string) {
      this.selectedAirportId = airportId
      if (runwayId) this.selectedRunwayId = runwayId
    },
    setWeather(weatherId: string) {
      this.selectedWeatherId = weatherId
    },
    setMission(missionId: string | null) {
      this.selectedMissionId = missionId
    },
    setSystemsState(systems: AircraftSystemsState) {
      this.systemsState = JSON.parse(JSON.stringify(systems))
    },
    setActiveFaults(faults: SystemFault[]) {
      this.activeFaults = [...faults]
    },
    setWeatherState(weather: WeatherCondition) {
      this.weatherState = weather
    },
    setAirline(airlineId: string | null) {
      this.selectedAirlineId = airlineId
    },
    setRoute(routeId: string | null) {
      this.selectedRouteId = routeId
    },
    setNetwork(connected: boolean, callsign: string = '') {
      this.networkConnected = connected
      this.networkCallsign = callsign
    },
    resetFlight() {
      this.position = { x: 0, y: 2, z: 0 }
      this.pitch = 0
      this.roll = 0
      this.yaw = 0
      this.airspeed = 0
      this.verticalSpeed = 0
      this.groundSpeed = 0
      this.trueAirspeed = 0
      this.mach = 0
      this.angleOfAttack = 0
      this.gForce = 0
      this.throttle = 0
      this.elevator = 0
      this.aileron = 0
      this.rudder = 0
      this.flaps = 0
      this.gear = true
      this.brakes = true
      this.phase = 'parked'
      this.stalled = false
      this.spinning = false
      this.sideslipAngle = 0
      this.activeFaults = []
    },
    resetAll() {
      this.resetFlight()
      this.selectedMissionId = null
      this.systemsState = null
      this.weatherState = null
    },
  },
})
