export interface Vector3 {
  x: number
  y: number
  z: number
}

export interface FlightState {
  position: Vector3
  velocity: Vector3
  pitch: number
  roll: number
  yaw: number
  throttle: number
  elevator: number
  aileron: number
  rudder: number
  flaps: number
  gear: boolean
}

export interface Forces {
  lift: Vector3
  drag: Vector3
  thrust: Vector3
  gravity: Vector3
}

export interface TouchdownData {
  verticalSpeed: number
  lateralOffset: number
  pitch: number
  roll: number
}

export interface EvaluationResult {
  score: number
  details: { name: string; score: number; maxScore: number }[]
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'
