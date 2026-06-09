import { defineStore } from 'pinia'

export type InstructionType =
  | 'altitude'
  | 'speed'
  | 'heading'
  | 'taxi'
  | 'takeoff'
  | 'landing'
  | 'info'
  | 'parked'
  | 'climb'
  | 'cruise'
  | 'descent'
  | 'approach'
  | 'complete'

export interface InstructionTarget {
  altitude?: number
  speed?: number
  heading?: number
}

export interface ATCInstruction {
  id: string
  text: string
  type: InstructionType
  target?: InstructionTarget
}

export const useATCStore = defineStore('atc', {
  state: () => ({
    currentInstruction: null as ATCInstruction | null,
    instructionHistory: [] as ATCInstruction[],
    acknowledged: false,
  }),
  actions: {
    addInstruction(instruction: Omit<ATCInstruction, 'id'>) {
      const newInstruction: ATCInstruction = {
        ...instruction,
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      }
      if (this.currentInstruction) {
        this.instructionHistory.push(this.currentInstruction)
      }
      this.currentInstruction = newInstruction
      this.acknowledged = false
    },
    acknowledgeInstruction() {
      this.acknowledged = true
    },
    clearCurrent() {
      if (this.currentInstruction) {
        this.instructionHistory.push(this.currentInstruction)
      }
      this.currentInstruction = null
      this.acknowledged = false
    },
    resetATC() {
      this.currentInstruction = null
      this.instructionHistory = []
      this.acknowledged = false
    },
  },
})
