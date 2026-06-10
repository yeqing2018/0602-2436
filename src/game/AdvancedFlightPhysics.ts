import type { Vector3, FlightState, Forces, Moments, AircraftSpec, WindState, WeatherCondition, AircraftSystemsState } from './types'
import { getAircraftById } from './AircraftDatabase'

export class AdvancedFlightPhysics {
  private aircraftId: string
  private aircraftSpec: AircraftSpec
  private GRAVITY = 9.81
  private SPEED_OF_SOUND = 340.29
  private lastWindGustTime = 0
  private currentGustFactor = 1
  private turbulenceSeed = Math.random() * 1000

  constructor(aircraftId: string) {
    this.aircraftId = aircraftId
    const spec = getAircraftById(aircraftId)
    if (!spec) throw new Error(`Aircraft ${aircraftId} not found`)
    this.aircraftSpec = spec
  }

  getAircraftSpec(): AircraftSpec {
    return this.aircraftSpec
  }

  setAircraft(aircraftId: string) {
    const spec = getAircraftById(aircraftId)
    if (spec) {
      this.aircraftId = aircraftId
      this.aircraftSpec = spec
    }
  }

  private getAirDensity(altitude: number): number {
    const temp = 288.15 - 0.0065 * Math.min(altitude, 11000)
    const pressure = 101325 * Math.pow(1 - 0.0065 * Math.min(altitude, 11000) / 288.15, 5.25588)
    return pressure / (287.058 * temp)
  }

  private getSpeedOfSound(altitude: number): number {
    const temp = 288.15 - 0.0065 * Math.min(altitude, 11000)
    return Math.sqrt(1.4 * 287.058 * temp)
  }

  calculateAngleOfAttack(state: FlightState): number {
    const speed = Math.sqrt(state.velocity.x ** 2 + state.velocity.y ** 2 + state.velocity.z ** 2)
    if (speed < 1) return state.pitch

    const pitchRad = (state.pitch * Math.PI) / 180
    const horizontalSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2)
    const flightPathAngle = Math.atan2(state.velocity.y, horizontalSpeed)
    const aoaRad = pitchRad - flightPathAngle
    return (aoaRad * 180) / Math.PI
  }

  calculateSideslipAngle(state: FlightState): number {
    const yawRad = (state.yaw * Math.PI) / 180
    const forwardX = Math.sin(yawRad)
    const forwardZ = Math.cos(yawRad)
    const rightX = forwardZ
    const rightZ = -forwardX

    const lateralVelocity = state.velocity.x * rightX + state.velocity.z * rightZ
    const forwardVelocity = state.velocity.x * forwardX + state.velocity.z * forwardZ

    if (Math.abs(forwardVelocity) < 1) return 0
    return Math.atan2(lateralVelocity, forwardVelocity) * (180 / Math.PI)
  }

  private calculateLiftCoefficient(aoa: number, mach: number, flaps: number): number {
    const spec = this.aircraftSpec
    const aoaRad = (aoa * Math.PI) / 180
    const criticalAoa = 16
    const stallAngle = 22

    let cl = spec.maxLiftCoeff * Math.min(1, aoaRad / ((criticalAoa * Math.PI) / 180))

    if (aoa > criticalAoa) {
      const excessAoa = aoa - criticalAoa
      const stallFraction = Math.min(1, excessAoa / (stallAngle - criticalAoa))
      cl = cl * (1 - stallFraction * 0.7) + spec.maxLiftCoeff * 0.3 * stallFraction
    }

    if (aoa < -10) {
      cl = cl * Math.max(0.2, 1 + (aoa + 10) / 20)
    }

    const machCorrection = Math.min(1.15, 1 + mach * 0.1)
    cl *= machCorrection

    const flapIndex = Math.min(Math.floor(flaps), spec.flapsLiftFactor.length - 1)
    cl *= spec.flapsLiftFactor[flapIndex] || 1

    return cl
  }

  private calculateDragCoefficient(cl: number, aoa: number, mach: number, flaps: number, gear: boolean): number {
    const spec = this.aircraftSpec
    const inducedDrag = (cl * cl * spec.inducedDragFactor) / (Math.PI * spec.aspectRatio * spec.oswaldEfficiency)
    let parasiteDrag = spec.zeroLiftDragCoeff * (1 + Math.abs(aoa) * 0.005)

    const flapIndex = Math.min(Math.floor(flaps), spec.flapsDragFactor.length - 1)
    parasiteDrag *= spec.flapsDragFactor[flapIndex] || 1

    if (gear) {
      parasiteDrag *= spec.gearDragFactor
    }

    let cd = inducedDrag + parasiteDrag

    const criticalMach = spec.category === 'fighter' ? 1.2 : 0.82
    if (mach > criticalMach * 0.95) {
      const machOver = mach - criticalMach * 0.95
      const waveDrag = Math.max(0, machOver) * 0.3
      cd *= (1 + waveDrag)
    }

    return cd
  }

  private getWindVector(wind: WindState, altitude: number, time: number): Vector3 {
    let windDir = wind.direction
    let windSpeed = wind.speed

    if (wind.shearLayerAltitude && wind.shearWindDelta) {
      const shearFactor = Math.max(0, Math.min(1, (altitude - (wind.shearLayerAltitude - 500)) / 1000))
      windDir += wind.shearWindDelta.direction * shearFactor
      windSpeed += wind.shearWindDelta.speed * shearFactor
    }

    if (time - this.lastWindGustTime > 5 + Math.random() * 10) {
      this.currentGustFactor = 1 + (Math.random() - 0.5) * wind.gustSpeed * 0.4 / Math.max(1, wind.speed)
      this.lastWindGustTime = time
    }
    windSpeed *= this.currentGustFactor

    const windRad = (windDir * Math.PI) / 180
    return {
      x: Math.sin(windRad) * windSpeed,
      y: 0,
      z: Math.cos(windRad) * windSpeed,
    }
  }

  private getTurbulenceForces(state: FlightState, weather: WeatherCondition, time: number): { forces: Forces; moments: Moments } {
    const intensityMap: Record<string, number> = {
      'none': 0,
      'light': 0.3,
      'moderate': 0.8,
      'severe': 1.5,
      'extreme': 2.5,
    }
    const intensity = intensityMap[weather.turbulenceSeverity] || 0
    if (intensity === 0) {
      return {
        forces: { lift: { x: 0, y: 0, z: 0 }, drag: { x: 0, y: 0, z: 0 }, thrust: { x: 0, y: 0, z: 0 }, gravity: { x: 0, y: 0, z: 0 } },
        moments: { pitch: 0, roll: 0, yaw: 0 },
      }
    }

    const dynamicPressure = state.dynamicPressure
    const wingArea = this.aircraftSpec.wingArea
    const seed = this.turbulenceSeed + time * 2

    const noise = (freq: number, phase: number): number => {
      return Math.sin(seed * freq + phase) * Math.cos(seed * freq * 0.7 + phase * 2)
    }

    const turbFactor = intensity * 0.0005 * dynamicPressure * wingArea

    return {
      forces: {
        lift: { x: noise(0.1, 0) * turbFactor * 0.5, y: noise(0.15, 1.2) * turbFactor, z: noise(0.12, 2.4) * turbFactor * 0.5 },
        drag: { x: 0, y: 0, z: 0 },
        thrust: { x: 0, y: 0, z: 0 },
        gravity: { x: 0, y: 0, z: 0 },
      },
      moments: {
        pitch: noise(0.08, 3.6) * turbFactor * this.aircraftSpec.elevatorAuthority * 0.003,
        roll: noise(0.1, 4.8) * turbFactor * this.aircraftSpec.aileronAuthority * 0.003,
        yaw: noise(0.07, 6.0) * turbFactor * this.aircraftSpec.rudderAuthority * 0.003,
      },
    }
  }

  calculateForces(
    state: FlightState,
    weather: WeatherCondition,
    systems: AircraftSystemsState,
    time: number,
    dt: number
  ): { forces: Forces; moments: Moments; isStalled: boolean; isSpinning: boolean } {
    const spec = this.aircraftSpec
    const altitude = state.position.y
    const airDensity = this.getAirDensity(altitude)
    const sos = this.getSpeedOfSound(altitude)

    const windVector = this.getWindVector(weather.wind, altitude, time)
    const trueAirspeedVector: Vector3 = {
      x: state.velocity.x - windVector.x,
      y: state.velocity.y - windVector.y,
      z: state.velocity.z - windVector.z,
    }

    const trueAirspeed = Math.sqrt(trueAirspeedVector.x ** 2 + trueAirspeedVector.y ** 2 + trueAirspeedVector.z ** 2)
    const mach = trueAirspeed / sos
    const dynamicPressure = 0.5 * airDensity * trueAirspeed ** 2

    const aoa = this.calculateAngleOfAttack({ ...state, velocity: trueAirspeedVector })
    const sideslip = this.calculateSideslipAngle({ ...state, velocity: trueAirspeedVector })
    const isStalled = aoa > 16 || aoa < -10

    const cl = this.calculateLiftCoefficient(aoa, mach, state.flaps)
    const cd = this.calculateDragCoefficient(cl, aoa, mach, state.flaps, state.gear)

    const liftMagnitude = dynamicPressure * spec.wingArea * cl
    const dragMagnitude = dynamicPressure * spec.wingArea * cd

    const yawRad = (state.yaw * Math.PI) / 180
    const pitchRad = (state.pitch * Math.PI) / 180
    const rollRad = (state.roll * Math.PI) / 180

    const liftDirection: Vector3 = { x: 0, y: 1, z: 0 }
    const pitchRot = new EulerRotation(pitchRad, 0, 0)
    const rollRot = new EulerRotation(0, rollRad, 0)
    pitchRot.applyTo(liftDirection)
    rollRot.applyTo(liftDirection)

    let trueAirspeedNorm = { x: 0, y: 0, z: 0 }
    if (trueAirspeed > 0.1) {
      trueAirspeedNorm = {
        x: trueAirspeedVector.x / trueAirspeed,
        y: trueAirspeedVector.y / trueAirspeed,
        z: trueAirspeedVector.z / trueAirspeed,
      }
    }

    const lift: Vector3 = {
      x: liftDirection.x * liftMagnitude,
      y: liftDirection.y * liftMagnitude,
      z: liftDirection.z * liftMagnitude,
    }

    const drag: Vector3 = {
      x: -trueAirspeedNorm.x * dragMagnitude,
      y: -trueAirspeedNorm.y * dragMagnitude,
      z: -trueAirspeedNorm.z * dragMagnitude,
    }

    const gravity: Vector3 = {
      x: 0,
      y: -spec.mass * this.GRAVITY,
      z: 0,
    }

    let totalThrust = 0
    for (let i = 0; i < spec.engineCount; i++) {
      if (systems.engines.failed[i]) continue
      totalThrust += state.throttle * spec.maxThrustPerEngine * systems.engines.thrust[i]
    }

    const icingDragReduction = 1 - systems.icing.wingLevel * 0.15
    const icingLiftReduction = 1 - systems.icing.wingLevel * 0.1

    lift.x *= icingLiftReduction
    lift.y *= icingLiftReduction
    lift.z *= icingLiftReduction
    drag.x /= icingDragReduction
    drag.y /= icingDragReduction
    drag.z /= icingDragReduction

    const thrustDirection = {
      x: Math.sin(yawRad) * Math.cos(pitchRad),
      y: Math.sin(pitchRad),
      z: Math.cos(yawRad) * Math.cos(pitchRad),
    }

    const thrust: Vector3 = {
      x: thrustDirection.x * totalThrust,
      y: thrustDirection.y * totalThrust,
      z: thrustDirection.z * totalThrust,
    }

    const controlMoments = this.calculateControlMoments(state, systems, dynamicPressure, aoa, sideslip)
    const aerodynamicMoments = this.calculateAerodynamicMoments(state, dynamicPressure, aoa, sideslip)
    const dampingMoments = this.calculateDampingMoments(state, dynamicPressure)

    let moments: Moments = {
      pitch: controlMoments.pitch + aerodynamicMoments.pitch + dampingMoments.pitch,
      roll: controlMoments.roll + aerodynamicMoments.roll + dampingMoments.roll,
      yaw: controlMoments.yaw + aerodynamicMoments.yaw + dampingMoments.yaw,
    }

    const turbResult = this.getTurbulenceForces({ ...state, dynamicPressure, mach }, weather, time)
    lift.x += turbResult.forces.lift.x
    lift.y += turbResult.forces.lift.y
    lift.z += turbResult.forces.lift.z
    moments.pitch += turbResult.moments.pitch
    moments.roll += turbResult.moments.roll
    moments.yaw += turbResult.moments.yaw

    let isSpinning = false
    if (isStalled && Math.abs(state.roll) > 30) {
      isSpinning = true
      const spinFactor = Math.min(1, (Math.abs(state.roll) - 30) / 30)
      moments.roll += Math.sign(state.roll) * dynamicPressure * spec.wingArea * spec.wingSpan * 0.05 * spinFactor
      moments.yaw += Math.sign(state.roll) * dynamicPressure * spec.wingArea * spec.wingSpan * 0.08 * spinFactor
      moments.pitch -= dynamicPressure * spec.wingArea * spec.wingSpan * 0.04 * spinFactor
    }

    const onGround = altitude < 0.5
    if (onGround) {
      const groundSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2)
      if (groundSpeed > 0.1) {
        const groundFriction = state.gear ? (systems.flightControls.brakesOperational && spec.brakeForce > 0 ? 0.3 : 0.02) : 0.001
        const frictionForce = spec.mass * this.GRAVITY * groundFriction
        const gsNorm = { x: state.velocity.x / groundSpeed, z: state.velocity.z / groundSpeed }
        drag.x -= gsNorm.x * frictionForce
        drag.z -= gsNorm.z * frictionForce
      }
      if (state.position.y < 0.1) {
        lift.y = Math.max(lift.y, spec.mass * this.GRAVITY * 0.5)
      }
    }

    return {
      forces: { lift, drag, thrust, gravity },
      moments,
      isStalled,
      isSpinning,
    }
  }

  private calculateControlMoments(
    state: FlightState,
    systems: AircraftSystemsState,
    dynamicPressure: number,
    aoa: number,
    sideslip: number
  ): Moments {
    const spec = this.aircraftSpec
    const q = dynamicPressure * spec.wingArea

    const elevatorEffectiveness = systems.flightControls.elevatorOperational ? 1 : 0.15
    const aileronEffectiveness = systems.flightControls.aileronOperational ? 1 : 0.15
    const rudderEffectiveness = systems.flightControls.rudderOperational ? 1 : 0.15

    const aoaBlowdown = Math.max(0, 1 - Math.abs(aoa) / 25)

    return {
      pitch: state.elevator * spec.elevatorAuthority * q * spec.wingChord * elevatorEffectiveness * aoaBlowdown,
      roll: state.aileron * spec.aileronAuthority * q * spec.wingSpan * aileronEffectiveness * aoaBlowdown,
      yaw: state.rudder * spec.rudderAuthority * q * spec.wingSpan * rudderEffectiveness * aoaBlowdown,
    }
  }

  private calculateAerodynamicMoments(
    state: FlightState,
    dynamicPressure: number,
    aoa: number,
    sideslip: number
  ): Moments {
    const spec = this.aircraftSpec
    const q = dynamicPressure * spec.wingArea
    const aoaRad = (aoa * Math.PI) / 180
    const betaRad = (sideslip * Math.PI) / 180

    return {
      pitch: spec.pitchMomentCoeff * aoaRad * q * spec.wingChord,
      roll: spec.rollMomentCoeff * betaRad * q * spec.wingSpan,
      yaw: spec.yawMomentCoeff * betaRad * q * spec.wingSpan,
    }
  }

  private calculateDampingMoments(state: FlightState, dynamicPressure: number): Moments {
    const spec = this.aircraftSpec
    const q = dynamicPressure * spec.wingArea

    const pitchDamping = -state.angularVelocity.y * spec.pitchDamping * q * spec.wingChord * spec.wingChord
    const rollDamping = -state.angularVelocity.x * spec.rollDamping * q * spec.wingSpan * spec.wingSpan * 0.1
    const yawDamping = -state.angularVelocity.z * spec.yawDamping * q * spec.wingSpan * spec.wingSpan * 0.1

    return { pitch: pitchDamping, roll: rollDamping, yaw: yawDamping }
  }

  update(
    state: FlightState,
    weather: WeatherCondition,
    systems: AircraftSystemsState,
    time: number,
    dt: number
  ): FlightState {
    const spec = this.aircraftSpec
    const result = this.calculateForces(state, weather, systems, time, dt)
    const { forces, moments } = result

    const totalForce: Vector3 = {
      x: forces.lift.x + forces.drag.x + forces.thrust.x + forces.gravity.x,
      y: forces.lift.y + forces.drag.y + forces.thrust.y + forces.gravity.y,
      z: forces.lift.z + forces.drag.z + forces.thrust.z + forces.gravity.z,
    }

    const acceleration: Vector3 = {
      x: totalForce.x / spec.mass,
      y: totalForce.y / spec.mass,
      z: totalForce.z / spec.mass,
    }

    const velocity: Vector3 = {
      x: state.velocity.x + acceleration.x * dt,
      y: state.velocity.y + acceleration.y * dt,
      z: state.velocity.z + acceleration.z * dt,
    }

    const position: Vector3 = {
      x: state.position.x + (state.velocity.x + velocity.x) * 0.5 * dt,
      y: Math.max(0, state.position.y + (state.velocity.y + velocity.y) * 0.5 * dt),
      z: state.position.z + (state.velocity.z + velocity.z) * 0.5 * dt,
    }

    const angularAccel: Vector3 = {
      x: moments.roll / spec.momentOfInertia.roll,
      y: moments.pitch / spec.momentOfInertia.pitch,
      z: moments.yaw / spec.momentOfInertia.yaw,
    }

    const angularVelocity: Vector3 = {
      x: state.angularVelocity.x + angularAccel.x * dt,
      y: state.angularVelocity.y + angularAccel.y * dt,
      z: state.angularVelocity.z + angularAccel.z * dt,
    }

    const pitch = this.normalizeAngle(state.pitch + (angularVelocity.y * 180 / Math.PI) * dt)
    const roll = this.normalizeAngle(state.roll + (angularVelocity.x * 180 / Math.PI) * dt)
    const yaw = this.normalizeAngle(state.yaw + (angularVelocity.z * 180 / Math.PI) * dt)

    const newAoa = this.calculateAngleOfAttack({ ...state, position, velocity, pitch, roll, yaw })
    const newSideslip = this.calculateSideslipAngle({ ...state, position, velocity, pitch, roll, yaw })
    const trueAirspeed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
    const sos = this.getSpeedOfSound(position.y)
    const newMach = trueAirspeed / sos
    const newDynamicPressure = 0.5 * this.getAirDensity(position.y) * trueAirspeed ** 2
    const newGForce = Math.sqrt(acceleration.x ** 2 + (acceleration.y + this.GRAVITY) ** 2 + acceleration.z ** 2) / this.GRAVITY

    return {
      position,
      velocity,
      angularVelocity,
      pitch,
      roll,
      yaw,
      throttle: state.throttle,
      elevator: state.elevator,
      aileron: state.aileron,
      rudder: state.rudder,
      flaps: state.flaps,
      gear: state.gear,
      angleOfAttack: newAoa,
      sideslipAngle: newSideslip,
      dynamicPressure: newDynamicPressure,
      mach: newMach,
      gForce: newGForce,
      stalled: result.isStalled,
      spinning: result.isSpinning,
    }
  }

  getIndicatedAirspeed(velocity: Vector3, altitude: number): number {
    const trueAirspeed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
    const seaLevelDensity = 1.225
    const currentDensity = this.getAirDensity(altitude)
    return trueAirspeed * Math.sqrt(currentDensity / seaLevelDensity) * 1.94384
  }

  getTrueAirspeed(velocity: Vector3): number {
    return Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2) * 1.94384
  }

  getVerticalSpeed(velocity: Vector3): number {
    return velocity.y * 196.85
  }

  getGroundSpeed(velocity: Vector3): number {
    return Math.sqrt(velocity.x ** 2 + velocity.z ** 2) * 1.94384
  }

  metersToFeet(m: number): number {
    return m * 3.28084
  }

  normalizeAngle(angle: number): number {
    let normalized = angle % 360
    if (normalized > 180) normalized -= 360
    if (normalized <= -180) normalized += 360
    return normalized
  }
}

class EulerRotation {
  private pitch: number
  private yaw: number
  private roll: number

  constructor(pitch: number, roll: number, yaw: number) {
    this.pitch = pitch
    this.roll = roll
    this.yaw = yaw
  }

  applyTo(vec: Vector3) {
    const cosP = Math.cos(this.pitch), sinP = Math.sin(this.pitch)
    const cosR = Math.cos(this.roll), sinR = Math.sin(this.roll)
    const cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw)

    let x = vec.x, y = vec.y, z = vec.z

    const y1 = y * cosP - z * sinP
    const z1 = y * sinP + z * cosP
    y = y1; z = z1

    const x2 = x * cosR + z * sinR
    const z2 = -x * sinR + z * cosR
    x = x2; z = z2

    const x3 = x * cosY - y * sinY
    const y3 = x * sinY + y * cosY
    x = x3; y = y3

    vec.x = x; vec.y = y; vec.z = z
  }
}
