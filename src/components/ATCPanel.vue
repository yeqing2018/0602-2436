<template>
  <div class="atc-panel fixed top-4 right-4 w-96 bg-[#0a1628cc] backdrop-blur-sm border border-[#00ff4133] rounded-lg shadow-[0_0_20px_rgba(0,255,65,0.15)] overflow-hidden">
    <div class="flex items-center justify-between px-4 py-2 bg-[#0a1628] border-b border-[#00ff4133]">
      <h3 class="text-[#00ff41] text-sm font-bold tracking-widest uppercase">
        ATC - 空中交通管制
      </h3>
      <div class="flex gap-1">
        <span class="w-2 h-2 rounded-full bg-[#00ff41] animate-pulse" />
      </div>
    </div>

    <div class="p-4">
      <div class="current-instruction mb-4">
        <div class="text-[#00ff4188] text-xs tracking-wider mb-2 uppercase">当前指令</div>
        <div v-if="instruction" class="bg-[#0d1f35] border border-[#00ff4144] rounded-md p-3">
          <div class="flex items-start gap-2">
            <span
              class="text-xs font-bold px-2 py-0.5 rounded mt-0.5"
              :class="typeColorClass"
            >
              {{ instruction.type }}
            </span>
          </div>
          <p class="text-white text-lg font-mono mt-2 leading-relaxed min-h-[3rem]">
            {{ displayedText }}<span v-if="!isTypingComplete" class="inline-block w-[2px] h-5 bg-[#00ff41] ml-0.5 animate-pulse align-middle" />
          </p>
        </div>
        <div v-else class="bg-[#0d1f35] border border-dashed border-[#00ff4144] rounded-md p-6 text-center">
          <p class="text-[#00ff4166] text-sm">等待指令...</p>
        </div>
      </div>

      <button
        @click="handleAcknowledge"
        :disabled="acknowledged || !instruction || !isTypingComplete"
        class="w-full py-3 rounded-md font-bold text-sm tracking-wider transition-all duration-200 border"
        :class="acknowledged
          ? 'bg-[#1a2a1a] text-[#00ff4166] border-[#00ff4133] cursor-not-allowed'
          : 'bg-[#00ff41] text-[#0a1628] border-[#00ff41] hover:shadow-[0_0_15px_rgba(0,255,65,0.5)] hover:bg-[#00ff55] active:scale-[0.98]'"
      >
        {{ acknowledged ? '✓ 已确认' : '确认收到' }}
      </button>

      <div v-if="history.length > 0" class="mt-4">
        <button
          @click="showHistory = !showHistory"
          class="flex items-center justify-between w-full text-[#00ff4188] text-xs tracking-wider uppercase hover:text-[#00ff41] transition-colors"
        >
          <span>历史指令 ({{ history.length }})</span>
          <span class="transition-transform duration-200" :class="{ 'rotate-180': showHistory }">▼</span>
        </button>
        <div
          class="overflow-hidden transition-all duration-300"
          :style="{ maxHeight: showHistory ? `${history.length * 60}px` : '0px' }"
        >
          <div class="mt-2 space-y-2">
            <div
              v-for="(item, index) in history"
              :key="index"
              class="bg-[#0d1f3588] border border-[#00ff4122] rounded px-3 py-2"
            >
              <div class="flex items-center gap-2 mb-1">
                <span class="text-[10px] text-[#00ff4166]">{{ item.type }}</span>
                <span class="text-[10px] text-[#00ff4144]">●</span>
                <span class="text-[10px] text-[#00ff4188]">已确认</span>
              </div>
              <p class="text-[#cccccc] text-xs">{{ item.text }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'

interface Instruction {
  text: string
  type: string
}

const props = defineProps<{
  instruction: Instruction | null
  acknowledged: boolean
  history: Instruction[]
}>()

const emit = defineEmits<{
  (e: 'acknowledge'): void
}>()

const showHistory = ref(false)
const displayedText = ref('')
const isTypingComplete = ref(false)
let typingInterval: ReturnType<typeof setInterval> | null = null

const typeColorClass = computed(() => {
  const type = props.instruction?.type.toLowerCase() || ''
  if (type.includes('takeoff') || type.includes('起飞')) return 'bg-[#00ff4122] text-[#00ff41]'
  if (type.includes('landing') || type.includes('降落')) return 'bg-[#ff990022] text-[#ff9900]'
  if (type.includes('warning') || type.includes('警告')) return 'bg-[#ff333322] text-[#ff3333]'
  return 'bg-[#4488ff22] text-[#4488ff]'
})

function startTyping(text: string) {
  if (typingInterval) clearInterval(typingInterval)
  displayedText.value = ''
  isTypingComplete.value = false
  let i = 0
  typingInterval = setInterval(() => {
    if (i < text.length) {
      displayedText.value += text[i]
      i++
    } else {
      if (typingInterval) clearInterval(typingInterval)
      typingInterval = null
      isTypingComplete.value = true
    }
  }, 40)
}

watch(() => props.instruction?.text, (newText) => {
  if (newText) {
    startTyping(newText)
  } else {
    displayedText.value = ''
    isTypingComplete.value = false
  }
}, { immediate: true })

function handleAcknowledge() {
  emit('acknowledge')
}
</script>
