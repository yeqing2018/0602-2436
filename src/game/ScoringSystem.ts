import { FlightPhysics } from './FlightPhysics'
import type { FlightState, TouchdownData, EvaluationResult, Grade } from './types'

export { TouchdownData, EvaluationResult, Grade }

export class ScoringSystem {
  static evaluateTakeoff(
    state: FlightState,
    history: FlightState[]
  ): EvaluationResult {
    const details: { name: string; score: number; maxScore: number }[] = []
    let totalScore = 0

    const airspeed = FlightPhysics.getAirspeedFromVelocity(state.velocity)
    const speedOk = airspeed >= 140
    details.push({
      name: '起飞速度达标',
      score: speedOk ? 10 : 0,
      maxScore: 10,
    })
    totalScore += speedOk ? 10 : 0

    let climbRateStable = false
    if (history.length >= 5) {
      const recent = history.slice(-5)
      const climbRates = recent.map((s) =>
        FlightPhysics.getVerticalSpeed(s.velocity)
      )
      const avgClimbRate =
        climbRates.reduce((a, b) => a + b, 0) / climbRates.length
      const variance =
        climbRates.reduce((sum, rate) => sum + (rate - avgClimbRate) ** 2, 0) /
        climbRates.length
      climbRateStable = avgClimbRate > 500 && Math.sqrt(variance) < 200
    }
    details.push({
      name: '爬升率稳定',
      score: climbRateStable ? 10 : 0,
      maxScore: 10,
    })
    totalScore += climbRateStable ? 10 : 0

    let attitudeStable = false
    if (history.length >= 5) {
      const recent = history.slice(-5)
      const pitches = recent.map((s) => s.pitch)
      const rolls = recent.map((s) => s.roll)
      const pitchVariance =
        pitches.reduce((sum, p) => sum + p ** 2, 0) / pitches.length
      const rollVariance =
        rolls.reduce((sum, r) => sum + r ** 2, 0) / rolls.length
      attitudeStable = pitchVariance < 25 && rollVariance < 25
    }
    details.push({
      name: '姿态平稳',
      score: attitudeStable ? 10 : 0,
      maxScore: 10,
    })
    totalScore += attitudeStable ? 10 : 0

    return { score: totalScore, details }
  }

  static evaluateCruise(
    state: FlightState,
    history: FlightState[]
  ): EvaluationResult {
    const details: { name: string; score: number; maxScore: number }[] = []
    let totalScore = 0

    let altitudeHoldOk = false
    if (history.length >= 10) {
      const recent = history.slice(-10)
      const altitudes = recent.map((s) => s.position.y * 3.28084)
      const avgAltitude =
        altitudes.reduce((a, b) => a + b, 0) / altitudes.length
      altitudeHoldOk = altitudes.every(
        (alt) => Math.abs(alt - avgAltitude) <= 100
      )
    }
    details.push({
      name: '高度保持稳定',
      score: altitudeHoldOk ? 10 : 0,
      maxScore: 10,
    })
    totalScore += altitudeHoldOk ? 10 : 0

    let speedHoldOk = false
    if (history.length >= 10) {
      const recent = history.slice(-10)
      const speeds = recent.map((s) =>
        FlightPhysics.getAirspeedFromVelocity(s.velocity)
      )
      const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length
      speedHoldOk = speeds.every(
        (speed) => Math.abs(speed - avgSpeed) <= 10
      )
    }
    details.push({
      name: '速度保持稳定',
      score: speedHoldOk ? 10 : 0,
      maxScore: 10,
    })
    totalScore += speedHoldOk ? 10 : 0

    let attitudeStable = false
    if (history.length >= 10) {
      const recent = history.slice(-10)
      const pitches = recent.map((s) => s.pitch)
      const rolls = recent.map((s) => s.roll)
      const pitchVariance =
        pitches.reduce((sum, p) => sum + p ** 2, 0) / pitches.length
      const rollVariance =
        rolls.reduce((sum, r) => sum + r ** 2, 0) / rolls.length
      attitudeStable = pitchVariance < 9 && rollVariance < 9
    }
    details.push({
      name: '姿态稳定',
      score: attitudeStable ? 10 : 0,
      maxScore: 10,
    })
    totalScore += attitudeStable ? 10 : 0

    return { score: totalScore, details }
  }

  static evaluateLanding(
    state: FlightState,
    touchdownData: TouchdownData
  ): EvaluationResult {
    const details: { name: string; score: number; maxScore: number }[] = []
    let totalScore = 0

    const verticalSpeedOk = Math.abs(touchdownData.verticalSpeed) < 300
    details.push({
      name: '垂直速度柔和',
      score: verticalSpeedOk ? 15 : 0,
      maxScore: 15,
    })
    totalScore += verticalSpeedOk ? 15 : 0

    const lateralOffsetOk = Math.abs(touchdownData.lateralOffset) < 30
    details.push({
      name: '跑道中心线偏移小',
      score: lateralOffsetOk ? 15 : 0,
      maxScore: 15,
    })
    totalScore += lateralOffsetOk ? 15 : 0

    const attitudeOk =
      Math.abs(touchdownData.pitch) < 10 && Math.abs(touchdownData.roll) < 5
    details.push({
      name: '接地姿态平稳',
      score: attitudeOk ? 10 : 0,
      maxScore: 10,
    })
    totalScore += attitudeOk ? 10 : 0

    return { score: totalScore, details }
  }

  static getGrade(totalScore: number): Grade {
    if (totalScore >= 95) return 'S'
    if (totalScore >= 85) return 'A'
    if (totalScore >= 70) return 'B'
    if (totalScore >= 60) return 'C'
    return 'D'
  }
}
