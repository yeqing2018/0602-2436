<template>
  <div class="mission-panel fixed top-4 left-4 w-80 bg-[#0a1628cc] backdrop-blur-sm border border-[#00ff4133] rounded-lg shadow-[0_0_20px_rgba(0,255,65,0.15)] overflow-hidden">
    <div class="px-4 py-2 bg-[#0a1628] border-b border-[#00ff4133]">
      <h3 class="text-[#00ff41] text-sm font-bold tracking-widest uppercase">
        任务进度
      </h3>
    </div>

    <div class="p-4">
      <div class="progress-section mb-4">
        <div class="flex justify-between items-center mb-2">
          <span class="text-[#00ff4188] text-xs tracking-wider uppercase">完成度</span>
          <span class="text-[#00ff41] font-mono text-lg font-bold">{{ Math.round(progress) }}%</span>
        </div>
        <div class="relative h-3 bg-[#0d1f35] rounded-full overflow-hidden border border-[#00ff4144]">
          <div
            class="absolute left-0 top-0 h-full bg-gradient-to-r from-[#00ff41] to-[#00ff88] rounded-full transition-all duration-500"
            :style="{
              width: `${Math.round(progress)}%`,
              boxShadow: '0 0 10px rgba(0, 255, 65, 0.6), 0 0 20px rgba(0, 255, 65, 0.3)'
            }"
          />
          <div class="absolute inset-0 flex items-center justify-between px-1">
            <div
              v-for="tick in 5"
              :key="tick"
              class="w-[1px] h-1 bg-[#0a162866]"
            />
          </div>
        </div>
      </div>

      <div class="checkpoints-section">
        <div class="text-[#00ff4188] text-xs tracking-wider uppercase mb-2">检查点</div>
        <div class="space-y-1.5">
          <div
            v-for="(checkpoint, index) in checkpoints"
            :key="checkpoint.id"
            class="flex items-center gap-3 p-2 rounded transition-all duration-300"
            :class="checkpoint.passed ? 'bg-[#00ff4111]' : 'bg-[#0d1f35]'"
          >
            <div
              class="w-6 h-6 rounded-full flex items-center justify-center border text-xs font-bold transition-all duration-300"
              :class="checkpoint.passed
                ? 'bg-[#00ff41] border-[#00ff41] text-[#0a1628] shadow-[0_0_8px_rgba(0,255,65,0.5)]'
                : 'bg-[#0d1f35] border-[#00ff4144] text-[#00ff4144]'"
            >
              <template v-if="checkpoint.passed">
                ✓
              </template>
              <template v-else>
                {{ index + 1 }}
              </template>
            </div>
            <div class="flex-1">
              <span
                class="text-sm transition-colors duration-300"
                :class="checkpoint.passed ? 'text-[#00ff41]' : 'text-[#666666]'"
              >
                {{ checkpoint.name }}
              </span>
            </div>
            <div
              class="w-2 h-2 rounded-full transition-all duration-300"
              :class="checkpoint.passed ? 'bg-[#00ff41] shadow-[0_0_6px_rgba(0,255,65,0.6)]' : 'bg-[#333333]'"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Checkpoint {
  id: string
  name: string
  passed: boolean
}

defineProps<{
  progress: number
  checkpoints: Checkpoint[]
}>()
</script>
