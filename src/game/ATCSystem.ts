import type { FlightPhase } from '../stores/flightStore'
import type { InstructionType } from '../stores/atcStore'

export { FlightPhase }

export interface ATCTarget {
  altitude?: number
  speed?: number
  heading?: number
}

export interface ComplianceResult {
  altitudeOk: boolean
  speedOk: boolean
  headingOk: boolean
  allOk: boolean
}

export class ATCSystem {
  private static readonly INSTRUCTIONS: Record<FlightPhase, string> = {
    parked: '欢迎乘坐本次航班，滑行至跑道后准备起飞',
    taxi: '请滑行至跑道36L，准备起飞',
    takeoff: '允许起飞，爬升并保持航向360度',
    climb: '爬升至3000英尺，保持空速200节',
    cruise: '到达巡航高度，请保持高度10000英尺，航向090',
    descent: '开始下降，降至5000英尺，减速至180节',
    approach: '进入进近阶段，放下起落架和襟翼，对准跑道',
    landing: '可以降落，祝你好运',
  }

  private static readonly ALTITUDE_TOLERANCE = 200
  private static readonly SPEED_TOLERANCE = 15
  private static readonly HEADING_TOLERANCE = 10

  static getInstructionForPhase(phase: FlightPhase): string {
    return ATCSystem.INSTRUCTIONS[phase] || ''
  }

  static getInstructionTypeForPhase(phase: FlightPhase): InstructionType {
    const mapping: Record<FlightPhase, InstructionType> = {
      parked: 'info',
      taxi: 'taxi',
      takeoff: 'takeoff',
      climb: 'climb',
      cruise: 'cruise',
      descent: 'descent',
      approach: 'approach',
      landing: 'landing',
      complete: 'info',
    }
    return mapping[phase] || 'info'
  }

  static checkCompliance(
    state: { altitude: number; speed: number; heading: number },
    target: ATCTarget
  ): ComplianceResult {
    const altitudeOk =
      target.altitude === undefined ||
      Math.abs(state.altitude - target.altitude) <= ATCSystem.ALTITUDE_TOLERANCE

    const speedOk =
      target.speed === undefined ||
      Math.abs(state.speed - target.speed) <= ATCSystem.SPEED_TOLERANCE

    const headingOk =
      target.heading === undefined ||
      Math.abs(
        ATCSystem.normalizeHeading(state.heading) -
          ATCSystem.normalizeHeading(target.heading)
      ) <= ATCSystem.HEADING_TOLERANCE

    return {
      altitudeOk,
      speedOk,
      headingOk,
      allOk: altitudeOk && speedOk && headingOk,
    }
  }

  private static normalizeHeading(heading: number): number {
    let normalized = heading % 360
    if (normalized < 0) normalized += 360
    if (normalized > 180) normalized = 360 - normalized
    return normalized
  }
}
