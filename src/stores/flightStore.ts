import { defineStore } from 'pinia'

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

export const useFlightStore = defineStore('flight', {
  state: () => ({
    position: {
      x: 0,
      y: 2,
      z: 0,
    } as Position,
    pitch: 0,
    roll: 0,
    yaw: 0,
    airspeed: 0,
    verticalSpeed: 0,
    groundSpeed: 0,
    throttle: 0,
    elevator: 0,
    aileron: 0,
    rudder: 0,
    flaps: 0,
    gear: true,
    brakes: true,
    phase: 'parked' as FlightPhase,
  }),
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
    setPhase(phase: FlightPhase) {
      this.phase = phase
    },
    resetFlight() {
      this.position = { x: 0, y: 2, z: 0 }
      this.pitch = 0
      this.roll = 0
      this.yaw = 0
      this.airspeed = 0
      this.verticalSpeed = 0
      this.groundSpeed = 0
      this.throttle = 0
      this.elevator = 0
      this.aileron = 0
      this.rudder = 0
      this.flaps = 0
      this.gear = true
      this.brakes = true
      this.phase = 'parked'
    },
  },
})
