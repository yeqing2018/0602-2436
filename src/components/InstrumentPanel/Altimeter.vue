<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  altitude: number
}>()

const cx = 80
const cy = 80
const radius = 70

const longNeedleAngle = computed(() => {
  const mod = ((props.altitude % 1000) + 1000) % 1000
  return (mod / 1000) * 360
})

const shortNeedleAngle = computed(() => {
  const mod = ((props.altitude % 10000) + 10000) % 10000
  return (mod / 10000) * 360
})

const altitudeDisplay = computed(() => {
  const ft = Math.round(Math.max(0, props.altitude))
  return ft.toString().padStart(5, '0')
})

const ticks = []
for (let i = 0; i < 10; i++) {
  for (let j = 0; j < 10; j++) {
    const tick = i + j / 10
    const angle = (tick / 10) * 360 - 90
    const rad = (angle * Math.PI) / 180
    const isMajor = j === 0
    const isMinor = j === 5
    const innerR = isMajor ? radius - 16 : isMinor ? radius - 10 : radius - 6
    const x1 = cx + Math.cos(rad) * innerR
    const y1 = cy + Math.sin(rad) * innerR
    const x2 = cx + Math.cos(rad) * radius
    const y2 = cy + Math.sin(rad) * radius
    const labelX = cx + Math.cos(rad) * (radius - 28)
    const labelY = cy + Math.sin(rad) * (radius - 28)
    ticks.push({ tick, i, j, x1, y1, x2, y2, isMajor, labelX, labelY })
  }
}
</script>

<template>
  <div class="gauge">
    <svg viewBox="0 0 160 160" class="svg">
      <defs>
        <radialGradient id="alt-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1a1a1a" />
          <stop offset="70%" stop-color="#0a0a0a" />
          <stop offset="100%" stop-color="#050505" />
        </radialGradient>
        <linearGradient id="alt-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.15)" />
          <stop offset="50%" stop-color="rgba(255,255,255,0.02)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.08)" />
        </linearGradient>
        <filter id="alt-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle :cx="cx" :cy="cy" r="76" fill="#000" stroke="#333" stroke-width="2" />
      <circle :cx="cx" :cy="cy" r="73" fill="url(#alt-bg)" />
      <circle :cx="cx" :cy="cy" r="70" fill="none" stroke="#00ff88" stroke-width="0.5" opacity="0.3" />

      <g v-for="t in ticks" :key="`${t.i}-${t.j}`">
        <line
          :x1="t.x1"
          :y1="t.y1"
          :x2="t.x2"
          :y2="t.y2"
          stroke="#00ff88"
          :stroke-width="t.isMajor ? 2.5 : t.j === 5 ? 1.5 : 0.8"
          filter="url(#alt-glow)"
        />
        <text
          v-if="t.isMajor"
          :x="t.labelX"
          :y="t.labelY"
          text-anchor="middle"
          dominant-baseline="middle"
          fill="#00ff88"
          font-size="13"
          font-family="monospace"
          font-weight="bold"
          filter="url(#alt-glow)"
        >
          {{ t.i }}
        </text>
      </g>

      <g :transform="`rotate(${shortNeedleAngle}, ${cx}, ${cy})`" style="transition: transform 0.3s ease-out">
        <polygon
          :points="`${cx},${cy - 35} ${cx - 5},${cy + 8} ${cx},${cy + 14} ${cx + 5},${cy + 8}`"
          fill="#ffffff"
          stroke="#cccccc"
          stroke-width="0.5"
        />
      </g>

      <g :transform="`rotate(${longNeedleAngle}, ${cx}, ${cy})`" style="transition: transform 0.3s ease-out">
        <polygon
          :points="`${cx},${cy - 58} ${cx - 4},${cy + 10} ${cx},${cy + 16} ${cx + 4},${cy + 10}`"
          fill="#ffffff"
          stroke="#cccccc"
          stroke-width="0.5"
        />
      </g>

      <circle :cx="cx" :cy="cy" r="7" fill="#ffffff" />
      <circle :cx="cx" :cy="cy" r="4" fill="#0a0a0a" />

      <rect x="50" y="55" width="60" height="22" rx="3" fill="#000" stroke="#00ff88" stroke-width="1" opacity="0.9" />
      <text
        x="80"
        y="71"
        text-anchor="middle"
        dominant-baseline="middle"
        fill="#00ff88"
        font-size="15"
        font-family="monospace"
        font-weight="bold"
        letter-spacing="2"
        filter="url(#alt-glow)"
      >
        {{ altitudeDisplay }}
      </text>

      <text
        x="80"
        y="142"
        text-anchor="middle"
        fill="#00ff88"
        font-size="8"
        font-family="monospace"
        opacity="0.7"
      >
        FEET
      </text>

      <circle :cx="cx" :cy="cy" r="73" fill="url(#alt-glass)" pointer-events="none" />
    </svg>
  </div>
</template>

<style scoped>
.gauge {
  width: 160px;
  height: 160px;
  display: inline-block;
}
.svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 0 8px rgba(0, 255, 136, 0.15));
}
</style>
