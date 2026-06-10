import { defineStore } from 'pinia'

export interface Deduction {
  reason: string
  points: number
}

export interface Score {
  total: number
  takeoffScore: number
  cruiseScore: number
  landingScore: number
  deductions: Deduction[]
}

export type ScorePhase = 'takeoffScore' | 'cruiseScore' | 'landingScore'

export const useMissionStore = defineStore('mission', {
  state: () => ({
    missionProgress: 0,
    checkpointsPassed: [] as string[],
    score: {
      total: 100,
      takeoffScore: 0,
      cruiseScore: 0,
      landingScore: 0,
      deductions: [] as Deduction[],
    } as Score,
    missionComplete: false,
  }),
  actions: {
    addCheckpoint(checkpointId: string) {
      if (!this.checkpointsPassed.includes(checkpointId)) {
        this.checkpointsPassed.push(checkpointId)
      }
    },
    updateProgress(progress: number) {
      this.missionProgress = Math.max(0, Math.min(100, Math.round(progress)))
    },
    addDeduction(deduction: Deduction) {
      this.score.deductions.push(deduction)
      this.score.total = Math.max(0, this.score.total - deduction.points)
    },
    setPhaseScore(phase: ScorePhase, value: number) {
      this.score[phase] = Math.max(0, Math.min(100, value))
    },
    completeMission() {
      this.missionProgress = 100
      this.missionComplete = true
    },
    resetMission() {
      this.missionProgress = 0
      this.checkpointsPassed = []
      this.score = {
        total: 100,
        takeoffScore: 0,
        cruiseScore: 0,
        landingScore: 0,
        deductions: [],
      }
      this.missionComplete = false
    },
  },
})
