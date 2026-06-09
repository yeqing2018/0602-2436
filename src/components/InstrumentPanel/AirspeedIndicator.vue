<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  airspeed: number
}>()

const cx = 80
const cy = 80
const radius = 70

const startAngle = -90
const endAngle = 90
const angleRange = endAngle - startAngle

const needleAngle = computed(() => {
  const clamped = Math.max(0, Math.min(400, props.airspeed))
  return startAngle + (clamped / 400) * angleRange
})

const majorTicks = []
for (let i = 0; i <= 400; i += 20) {
  const angle = startAngle + (i / 400) * angleRange
  const rad = (angle * Math.PI) / 180
  const isLabeled = i % 40 === 0
  const innerR = isLabeled ? radius - 14 : radius - 8
  const x1 = cx + Math.cos(rad) * innerR
  const y1 = cy + Math.sin(rad) * innerR
  const x2 = cx + Math.cos(rad) * radius
  const y2 = cy + Math.sin(rad) * radius
  const labelX = cx + Math.cos(rad) * (radius - 24)
  const labelY = cy + Math.sin(rad) * (radius - 24)
  majorTicks.push({ i, x1, y1, x2, y2, isLabeled, labelX, labelY })
}
</script>

<template>
  <div class="gauge">
    <svg viewBox="0 0 160 160" class="svg">
      <defs>
        <radialGradient id="as-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1a1a1a" />
          <stop offset="70%" stop-color="#0a0a0a" />
          <stop offset="100%" stop-color="#050505" />
        </radialGradient>
        <linearGradient id="as-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.15)" />
          <stop offset="50%" stop-color="rgba(255,255,255,0.02)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.08)" />
        </linearGradient>
        <filter id="as-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle :cx="cx" :cy="cy" r="76" fill="#000" stroke="#333" stroke-width="2" />
      <circle :cx="cx" :cy="cy" r="73" fill="url(#as-bg)" />

      <path
        d="M 10 80 A 70 70 0 0 1 150 80"
        fill="none"
        stroke="#00ff88"
        stroke-width="1"
        opacity="0.3"
      />

      <g v-for="t in majorTicks" :key="t.i">
        <line
          :x1="t.x1"
          :y1="t.y1"
          :x2="t.x2"
          :y2="t.y2"
          stroke="#00ff88"
          :stroke-width="t.isLabeled ? 2 : 1"
          filter="url(#as-glow)"
        />
        <text
          v-if="t.isLabeled"
          :x="t.labelX"
          :y="t.labelY"
          text-anchor="middle"
          dominant-baseline="middle"
          fill="#00ff88"
          font-size="10"
          font-family="monospace"
          font-weight="bold"
          filter="url(#as-glow)"
        >
          {{ t.i }}
        </text>
      </g>

      <g :transform="`rotate(${needleAngle}, ${cx}, ${cy})`" style="transition: transform 0.3s ease-out">
        <polygon
          :points="`${cx},${cy - 55} ${cx - 4},${cy + 8} ${cx},${cy + 14} ${cx + 4},${cy + 8}`"
          fill="#ffffff"
          stroke="#cccccc"
          stroke-width="0.5"
        />
        <circle :cx="cx" :cy="cy" r="5" fill="#ffffff" />
      </g>

      <rect x="55" y="95" width="50" height="22" rx="3" fill="#000" stroke="#00ff88" stroke-width="1" opacity="0.8" />
      <text
        x="80"
        y="111"
        text-anchor="middle"
        dominant-baseline="middle"
        fill="#00ff88"
        font-size="14"
        font-family="monospace"
        font-weight="bold"
        filter="url(#as-glow)"
      >
        {{ Math.round(airspeed).toString().padStart(3, '0') }}
      </text>
      <text
        x="80"
        y="140"
        text-anchor="middle"
        fill="#00ff88"
        font-size="8"
        font-family="monospace"
        opacity="0.7"
      >
        KNOTS
      </text>

      <circle :cx="cx" :cy="cy" r="73" fill="url(#as-glass)" pointer-events="none" />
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
