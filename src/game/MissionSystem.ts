import type { FlightState } from './types'
import type { FlightPhase } from '../stores/flightStore'

export interface Checkpoint {
  id: string
  name: string
  phase: FlightPhase
  condition: (state: FlightState, prevState?: FlightState, passedIds?: string[]) => boolean
}

export interface MissionState {
  passedCheckpoints: string[]
  currentPhase: FlightPhase
}

export class MissionSystem {
  static readonly checkpoints: Checkpoint[] = [
    {
      id: 'runway_entry',
      name: '进入跑道',
      phase: 'taxi',
      condition: (state: FlightState) => {
        const speed = Math.sqrt(
          state.velocity.x ** 2 + state.velocity.y ** 2 + state.velocity.z ** 2
        )
        const altitudeFeet = state.position.y * 3.28084
        return speed > 5 && speed < 80 && altitudeFeet < 50
      },
    },
    {
      id: 'liftoff',
      name: '离地',
      phase: 'takeoff',
      condition: (state: FlightState, _prev?: FlightState, passedIds?: string[]) => {
        if (!passedIds?.includes('runway_entry')) return false
        return state.position.y > 50 / 3.28084
      },
    },
    {
      id: 'climb_1000',
      name: '爬升至1000英尺',
      phase: 'climb',
      condition: (state: FlightState, _prev?: FlightState, passedIds?: string[]) => {
        if (!passedIds?.includes('liftoff')) return false
        return state.position.y > 1000 / 3.28084
      },
    },
    {
      id: 'cruise_altitude',
      name: '到达巡航高度',
      phase: 'cruise',
      condition: (state: FlightState, _prev?: FlightState, passedIds?: string[]) => {
        if (!passedIds?.includes('climb_1000')) return false
        const altitudeFeet = state.position.y * 3.28084
        return altitudeFeet > 9500 && altitudeFeet < 10500
      },
    },
    {
      id: 'descent_start',
      name: '开始下降',
      phase: 'descent',
      condition: (state: FlightState, prevState?: FlightState, passedIds?: string[]) => {
        if (!prevState || !passedIds?.includes('cruise_altitude')) return false
        const prevAltitudeFeet = prevState.position.y * 3.28084
        const currentAltitudeFeet = state.position.y * 3.28084
        return prevAltitudeFeet >= 8000 && currentAltitudeFeet < 8000
      },
    },
    {
      id: 'approach_altitude',
      name: '进近高度',
      phase: 'approach',
      condition: (state: FlightState, _prev?: FlightState, passedIds?: string[]) => {
        if (!passedIds?.includes('descent_start')) return false
        const altitudeFeet = state.position.y * 3.28084
        return altitudeFeet < 1500 && state.gear
      },
    },
    {
      id: 'touchdown',
      name: '接地',
      phase: 'landing',
      condition: (state: FlightState, prevState?: FlightState, passedIds?: string[]) => {
        if (!prevState || !passedIds?.includes('approach_altitude')) return false
        const prevAltitudeFeet = prevState.position.y * 3.28084
        const currentAltitudeFeet = state.position.y * 3.28084
        return prevAltitudeFeet > 20 && currentAltitudeFeet < 5 && currentAltitudeFeet >= 0
      },
    },
  ]

  static checkCheckpoints(
    state: FlightState,
    passedIds: string[],
    prevState?: FlightState
  ): Checkpoint[] {
    const newlyPassed: Checkpoint[] = []

    for (const checkpoint of MissionSystem.checkpoints) {
      if (passedIds.includes(checkpoint.id)) continue
      if (checkpoint.condition(state, prevState, passedIds)) {
        newlyPassed.push(checkpoint)
      }
    }

    return newlyPassed
  }

  static calculateProgress(passedIds: string[]): number {
    if (MissionSystem.checkpoints.length === 0) return 0
    const passedCount = passedIds.filter((id) =>
      MissionSystem.checkpoints.some((cp) => cp.id === id)
    ).length
    return Math.round((passedCount / MissionSystem.checkpoints.length) * 100)
  }
}
