import type { Vector3, FlightState, Forces } from './types'

export { Vector3, FlightState, Forces }

export class FlightPhysics {
  static readonly GRAVITY = 9.81
  static readonly AIR_DENSITY = 1.225
  static readonly WING_AREA = 120
  static readonly MASS = 50000
  static readonly MAX_THRUST = 200000
  static readonly LIFT_COEFFICIENT = 0.5
  static readonly DRAG_COEFFICIENT = 0.025

  static calculateForces(state: FlightState, dt: number): Forces {
    const speed = Math.sqrt(
      state.velocity.x ** 2 +
      state.velocity.y ** 2 +
      state.velocity.z ** 2
    )

    const gravity: Vector3 = {
      x: 0,
      y: -FlightPhysics.MASS * FlightPhysics.GRAVITY,
      z: 0,
    }

    const dynamicPressure = 0.5 * FlightPhysics.AIR_DENSITY * speed ** 2
    const flapsLiftFactor = 1 + state.flaps * 0.3
    const liftMagnitude =
      dynamicPressure *
      FlightPhysics.WING_AREA *
      FlightPhysics.LIFT_COEFFICIENT *
      flapsLiftFactor

    const lift: Vector3 = {
      x: 0,
      y: liftMagnitude,
      z: 0,
    }

    const flapsDragFactor = 1 + state.flaps * 0.5
    const gearDragFactor = state.gear ? 1.5 : 1
    const dragMagnitude =
      dynamicPressure *
      FlightPhysics.WING_AREA *
      FlightPhysics.DRAG_COEFFICIENT *
      flapsDragFactor *
      gearDragFactor

    let dragDirection: Vector3 = { x: 0, y: 0, z: 0 }
    if (speed > 0) {
      dragDirection = {
        x: -state.velocity.x / speed,
        y: -state.velocity.y / speed,
        z: -state.velocity.z / speed,
      }
    }
    const drag: Vector3 = {
      x: dragDirection.x * dragMagnitude,
      y: dragDirection.y * dragMagnitude,
      z: dragDirection.z * dragMagnitude,
    }

    const thrustMagnitude = state.throttle * FlightPhysics.MAX_THRUST
    const pitchRad = FlightPhysics.degreesToRadians(state.pitch)
    const yawRad = FlightPhysics.degreesToRadians(state.yaw)
    const thrust: Vector3 = {
      x: thrustMagnitude * Math.sin(yawRad) * Math.cos(pitchRad),
      y: thrustMagnitude * Math.sin(pitchRad),
      z: thrustMagnitude * Math.cos(yawRad) * Math.cos(pitchRad),
    }

    return { lift, drag, thrust, gravity }
  }

  static update(state: FlightState, dt: number): FlightState {
    const forces = FlightPhysics.calculateForces(state, dt)

    const totalForce: Vector3 = {
      x: forces.lift.x + forces.drag.x + forces.thrust.x + forces.gravity.x,
      y: forces.lift.y + forces.drag.y + forces.thrust.y + forces.gravity.y,
      z: forces.lift.z + forces.drag.z + forces.thrust.z + forces.gravity.z,
    }

    const acceleration: Vector3 = {
      x: totalForce.x / FlightPhysics.MASS,
      y: totalForce.y / FlightPhysics.MASS,
      z: totalForce.z / FlightPhysics.MASS,
    }

    const newVelocity: Vector3 = {
      x: state.velocity.x + acceleration.x * dt,
      y: state.velocity.y + acceleration.y * dt,
      z: state.velocity.z + acceleration.z * dt,
    }

    const newPosition: Vector3 = {
      x: state.position.x + newVelocity.x * dt,
      y: Math.max(0, state.position.y + newVelocity.y * dt),
      z: state.position.z + newVelocity.z * dt,
    }

    const pitchChange = state.elevator * 30 * dt
    const rollChange = state.aileron * 45 * dt
    const yawChange = state.rudder * 20 * dt

    return {
      ...state,
      position: newPosition,
      velocity: newVelocity,
      pitch: FlightPhysics.normalizeAngle(state.pitch + pitchChange),
      roll: FlightPhysics.normalizeAngle(state.roll + rollChange),
      yaw: FlightPhysics.normalizeAngle(state.yaw + yawChange),
    }
  }

  static getAirspeedFromVelocity(velocity: Vector3): number {
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
    return speed * 1.94384
  }

  static getVerticalSpeed(velocity: Vector3): number {
    return velocity.y * 196.85
  }

  static metersToFeet(m: number): number {
    return m * 3.28084
  }

  static radiansToDegrees(r: number): number {
    return (r * 180) / Math.PI
  }

  static degreesToRadians(d: number): number {
    return (d * Math.PI) / 180
  }

  static normalizeAngle(angle: number): number {
    let normalized = angle % 360
    if (normalized > 180) normalized -= 360
    if (normalized <= -180) normalized += 360
    return normalized
  }
}
