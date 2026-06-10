<template>
  <div class="control-panel bg-[#0a1628] border border-[#00ff4133] rounded-lg p-4 shadow-[0_0_20px_rgba(0,255,65,0.15)]">
    <h3 class="text-[#00ff41] text-sm font-bold mb-4 tracking-widest uppercase text-center border-b border-[#00ff4133] pb-2">
      Flight Control
    </h3>
    <div class="flex gap-6 items-start">
      <div class="throttle-section flex flex-col items-center">
        <span class="text-[#00ff41] text-xs mb-2 tracking-wider">THROTTLE</span>
        <div class="relative w-16 h-64 bg-[#0d1f35] border border-[#00ff4144] rounded-md overflow-hidden">
          <div
            class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#00ff41] to-[#00ff4166] transition-all duration-150"
            :style="{ height: `${throttle}%` }"
          />
          <div
            v-for="tick in 11"
            :key="tick"
            class="absolute left-1 w-2 h-[1px] bg-[#00ff4144]"
            :style="{ bottom: `${(tick - 1) * 10}%` }"
          />
          <div
            v-for="tick in 5"
            :key="`label-${tick}`"
            class="absolute -left-6 text-[10px] text-[#00ff4188]"
            :style="{ bottom: `${(tick - 1) * 25}%`, transform: 'translateY(50%)' }"
          >
            {{ (tick - 1) * 25 }}
          </div>
          <input
            type="range"
            min="0"
            max="100"
            :value="throttle"
            @input="(e) => emit('update:throttle', Number((e.target as HTMLInputElement).value))"
            class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            style="writing-mode: bt-lr; -webkit-appearance: slider-vertical;"
          />
        </div>
        <div class="mt-2 text-[#00ff41] text-xl font-mono font-bold">
          {{ throttle }}%
        </div>
      </div>

      <div class="flex flex-col gap-5">
        <div class="flaps-section">
          <span class="text-[#00ff41] text-xs tracking-wider block mb-2">FLAPS</span>
          <div class="flex gap-1">
            <button
              v-for="level in flapLevels"
              :key="level"
              @click="emit('update:flaps', level)"
              class="w-12 h-10 text-sm font-mono rounded transition-all duration-150 border"
              :class="flaps === level
                ? 'bg-[#00ff41] text-[#0a1628] border-[#00ff41] shadow-[0_0_10px_rgba(0,255,65,0.5)]'
                : 'bg-[#0d1f35] text-[#00ff41] border-[#00ff4144] hover:border-[#00ff41] hover:bg-[#0d1f35]'"
            >
              {{ getFlapLabel(level) }}
            </button>
          </div>
        </div>

        <div class="gear-section">
          <span class="text-[#00ff41] text-xs tracking-wider block mb-2">LANDING GEAR</span>
          <button
            @click="emit('update:gear', !gear)"
            class="relative w-24 h-12 bg-[#0d1f35] rounded-md border border-[#00ff4144] overflow-hidden transition-all duration-300"
          >
            <div
              class="absolute top-1 w-10 h-10 rounded transition-all duration-300 flex items-center justify-center text-[10px] font-bold tracking-wider"
              :class="gear
                ? 'left-1 bg-[#00ff41] text-[#0a1628] shadow-[0_0_8px_rgba(0,255,65,0.5)]'
                : 'right-1 bg-[#ff3333] text-white shadow-[0_0_8px_rgba(255,51,51,0.5)]'"
            >
              {{ gear ? 'DOWN' : 'UP' }}
            </div>
            <span class="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-[#00ff4166]">GEAR</span>
          </button>
        </div>

        <div class="brakes-section">
          <span class="text-[#00ff41] text-xs tracking-wider block mb-2">BRAKES</span>
          <button
            @click="emit('update:brakes', !brakes)"
            class="w-24 h-12 rounded-md font-bold text-sm tracking-wider border-2 transition-all duration-150"
            :class="brakes
              ? 'bg-[#ff3333] text-white border-[#ff6666] shadow-[0_0_15px_rgba(255,51,51,0.6)] animate-pulse'
              : 'bg-[#1a1a1a] text-[#ff6666] border-[#ff333366] hover:bg-[#2a1a1a]'"
          >
            {{ brakes ? 'BRAKE ON' : 'BRAKE' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  throttle: number
  flaps: number
  gear: boolean
  brakes: boolean
  maxFlaps?: number
  flapLabels?: string[]
}>(), {
  maxFlaps: 4,
  flapLabels: () => []
})

const flapLevels = computed(() => {
  const levels: number[] = []
  for (let i = 0; i < props.maxFlaps; i++) {
    levels.push(i)
  }
  return levels
})

const getFlapLabel = (level: number): string => {
  if (props.flapLabels && props.flapLabels[level] !== undefined) {
    return props.flapLabels[level]
  }
  return String(level)
}

const emit = defineEmits<{
  (e: 'update:throttle', value: number): void
  (e: 'update:flaps', value: number): void
  (e: 'update:gear', value: boolean): void
  (e: 'update:brakes', value: boolean): void
}>()
</script>

<style scoped>
input[type="range"][style*="slider-vertical"] {
  -webkit-appearance: slider-vertical;
  writing-mode: bt-lr;
}
</style>
