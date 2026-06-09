<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-[#000814ee] backdrop-blur-md p-4">
    <div class="relative w-full max-w-2xl">
      <div class="absolute -inset-1 bg-gradient-to-r from-[#00ff4122] via-[#00ff8822] to-[#00ff4122] rounded-2xl blur-lg" />
      
      <div class="relative bg-[#0a1628] border border-[#00ff4133] rounded-2xl p-8 shadow-[0_0_40px_rgba(0,255,65,0.15)]">
        <div class="text-center mb-8">
          <h2 class="text-[#00ff41] text-sm font-bold tracking-[0.3em] uppercase mb-2">
            Flight Evaluation
          </h2>
          <div class="h-[1px] w-24 mx-auto bg-gradient-to-r from-transparent via-[#00ff41] to-transparent" />
        </div>

        <div class="flex items-center justify-center gap-8 mb-8">
          <div class="text-center">
            <div class="text-white text-7xl font-mono font-bold tracking-tighter mb-1">
              {{ score.total }}
            </div>
            <div class="text-[#00ff4188] text-xs tracking-widest uppercase">总得分</div>
          </div>
          <div class="w-[1px] h-20 bg-[#00ff4133]" />
          <div class="text-center">
            <div
              class="w-24 h-24 rounded-full flex items-center justify-center text-5xl font-bold border-4 transition-all duration-500"
              :class="gradeStyle"
            >
              {{ grade }}
            </div>
            <div class="text-[#00ff4188] text-xs tracking-widest uppercase mt-2">评级</div>
          </div>
        </div>

        <div class="space-y-4 mb-8">
          <div v-for="category in scoreCategories" :key="category.key" class="score-category">
            <div class="flex justify-between items-center mb-1.5">
              <span class="text-white text-sm">{{ category.label }}</span>
              <span class="text-[#00ff41] font-mono text-sm">{{ category.value }}/100</span>
            </div>
            <div class="relative h-2.5 bg-[#0d1f35] rounded-full overflow-hidden border border-[#00ff4122]">
              <div
                class="absolute left-0 top-0 h-full rounded-full transition-all duration-700 ease-out"
                :style="{
                  width: `${category.value}%`,
                  background: category.gradient,
                  boxShadow: `0 0 8px ${category.glow}`
                }"
              />
            </div>
          </div>
        </div>

        <div v-if="score.deductions.length > 0" class="mb-8">
          <div class="flex items-center gap-2 mb-3">
            <span class="text-[#ff6666] text-sm font-bold tracking-wider uppercase">扣分明细</span>
            <div class="flex-1 h-[1px] bg-[#ff666633]" />
          </div>
          <div class="bg-[#0d1f35] border border-[#ff333322] rounded-lg divide-y divide-[#ff333311]">
            <div
              v-for="(deduction, index) in score.deductions"
              :key="index"
              class="flex items-center justify-between px-4 py-2.5"
            >
              <div class="flex items-center gap-2">
                <span class="text-[#ff6666] text-sm">-</span>
                <span class="text-[#cccccc] text-sm">{{ deduction.reason }}</span>
              </div>
              <span class="text-[#ff6666] font-mono text-sm font-bold">-{{ deduction.points }}</span>
            </div>
          </div>
        </div>

        <button
          @click="emit('restart')"
          class="w-full py-4 rounded-xl font-bold text-lg tracking-widest uppercase transition-all duration-300 border-2 bg-[#00ff41] text-[#0a1628] border-[#00ff41] hover:shadow-[0_0_25px_rgba(0,255,65,0.6)] hover:bg-[#00ff55] hover:scale-[1.02] active:scale-[0.98]"
        >
          重新飞行
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Deduction {
  reason: string
  points: number
}

interface Score {
  total: number
  takeoffScore: number
  cruiseScore: number
  landingScore: number
  deductions: Deduction[]
}

const props = defineProps<{
  score: Score
  grade: string
}>()

const emit = defineEmits<{
  (e: 'restart'): void
}>()

const scoreCategories = computed(() => [
  {
    key: 'takeoff',
    label: '起飞得分',
    value: props.score.takeoffScore,
    gradient: 'linear-gradient(to right, #00ff41, #00ff88)',
    glow: 'rgba(0, 255, 65, 0.5)'
  },
  {
    key: 'cruise',
    label: '巡航得分',
    value: props.score.cruiseScore,
    gradient: 'linear-gradient(to right, #4488ff, #00ccff)',
    glow: 'rgba(68, 136, 255, 0.5)'
  },
  {
    key: 'landing',
    label: '降落得分',
    value: props.score.landingScore,
    gradient: 'linear-gradient(to right, #ff9900, #ffcc00)',
    glow: 'rgba(255, 153, 0, 0.5)'
  }
])

const gradeStyle = computed(() => {
  const g = props.grade.toUpperCase()
  switch (g) {
    case 'S':
      return 'bg-gradient-to-br from-[#ffcc00] to-[#ff9900] text-[#0a1628] border-[#ffcc00] shadow-[0_0_30px_rgba(255,204,0,0.6)]'
    case 'A':
      return 'bg-gradient-to-br from-[#00ff41] to-[#00cc33] text-[#0a1628] border-[#00ff41] shadow-[0_0_25px_rgba(0,255,65,0.5)]'
    case 'B':
      return 'bg-gradient-to-br from-[#4488ff] to-[#0066dd] text-white border-[#4488ff] shadow-[0_0_20px_rgba(68,136,255,0.5)]'
    case 'C':
      return 'bg-gradient-to-br from-[#ff9900] to-[#cc7700] text-white border-[#ff9900] shadow-[0_0_15px_rgba(255,153,0,0.4)]'
    case 'D':
      return 'bg-gradient-to-br from-[#ff3333] to-[#cc0000] text-white border-[#ff3333] shadow-[0_0_15px_rgba(255,51,51,0.4)]'
    default:
      return 'bg-[#1a1a1a] text-[#666666] border-[#333333]'
  }
})
</script>
