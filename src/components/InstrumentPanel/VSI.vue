<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  verticalSpeed: number
}>()

const cx = 80
const cy = 80
const radius = 70

const startAngle = 180
const endAngle = 0
const angleRange = 90

const needleAngle = computed(() => {
  const clamped = Math.max(-2000, Math.min(2000, props.verticalSpeed))
  if (clamped >= 0) {
    return 180 - (clamped / 2000) * angleRange
  } else {
    return 180 + (Math.abs(clamped) / 2000) * angleRange
  }
})

const ticks = []
const values = [-2000, -1500, -1000, -500, 0, 500, 1000, 1500, 2000]
for (const v of values) {
  let angle: number
  if (v >= 0) {
    angle = 180 - (v / 2000) * angleRange
  } else {
    angle = 180 + (Math.abs(v) / 2000) * angleRange
  }
  const rad = (angle * Math.PI) / 180
  const isMajor = v % 1000 === 0
  const isZero = v === 0
  const innerR = isZero ? radius - 6 : isMajor ? radius - 16 : radius - 10
  const x1 = cx + Math.cos(rad) * innerR
  const y1 = cy + Math.sin(rad) * innerR
  const x2 = cx + Math.cos(rad) * radius
  const y2 = cy + Math.sin(rad) * radius
  const labelR = radius - 28
  const labelX = cx + Math.cos(rad) * labelR
  const labelY = cy + Math.sin(rad) * labelR
  const label = isMajor ? (v / 1000).toString() : isZero ? '' : (v / 1000).toFixed(1)
  ticks.push({ v, x1, y1, x2, y2, isMajor, isZero, labelX, labelY, label })
}

const vsiDisplay = computed(() => {
  const vs = Math.round(props.verticalSpeed)
  const sign = vs >= 0 ? '+' : '-'
  return `${sign}${Math.abs(vs).toString().padStart(4, '0')}`
})
</script>

<template>
  <div class="gauge">
    <svg viewBox="0 0 160 160" class="svg">
      <defs>
        <radialGradient id="vsi-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1a1a1a" />
          <stop offset="70%" stop-color="#0a0a0a" />
          <stop offset="100%" stop-color="#050505" />
        </radialGradient>
        <linearGradient id="vsi-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.15)" />
          <stop offset="50%" stop-color="rgba(255,255,255,0.02)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.08)" />
        </linearGradient>
        <filter id="vsi-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle :cx="cx" :cy="cy" r="76" fill="#000" stroke="#333" stroke-width="2" />
      <circle :cx="cx" :cy="cy" r="73" fill="url(#vsi-bg)" />

      <path
        d="M 10 80 A 70 70 0 0 1 150 80"
        fill="none"
        stroke="#00ff88"
        stroke-width="1"
        opacity="0.3"
      />

      <line x1="10" y1="80" x2="150" y2="80" stroke="#00ff88" stroke-width="0.5" opacity="0.3" />

      <g v-for="t in ticks" :key="t.v">
        <line
          :x1="t.x1"
          :y1="t.y1"
          :x2="t.x2"
          :y2="t.y2"
          stroke="#00ff88"
          :stroke-width="t.isZero ? 2.5 : t.isMajor ? 2 : 1.2"
          filter="url(#vsi-glow)"
        />
        <text
          v-if="t.label"
          :x="t.labelX"
          :y="t.labelY"
          text-anchor="middle"
          dominant-baseline="middle"
          fill="#00ff88"
          font-size="10"
          font-family="monospace"
          font-weight="bold"
          filter="url(#vsi-glow)"
        >
          {{ t.label }}
        </text>
      </g>

      <text
        x="80"
        y="35"
        text-anchor="middle"
        fill="#00ff88"
        font-size="9"
        font-family="monospace"
        opacity="0.8"
      >
        UP
      </text>
      <text
        x="20"
        y="86"
        text-anchor="middle"
        fill="#00ff88"
        font-size="9"
        font-family="monospace"
        opacity="0.8"
      >
        -2
      </text>
      <text
        x="140"
        y="86"
        text-anchor="middle"
        fill="#00ff88"
        font-size="9"
        font-family="monospace"
        opacity="0.8"
      >
        +2
      </text>

      <g :transform="`rotate(${needleAngle}, ${cx}, ${cy})`" style="transition: transform 0.3s ease-out">
        <polygon
          :points="`${cx},${cy - 58} ${cx - 4},${cy + 8} ${cx},${cy + 14} ${cx + 4},${cy + 8}`"
          fill="#ffffff"
          stroke="#cccccc"
          stroke-width="0.5"
        />
        <circle :cx="cx" :cy="cy" r="6" fill="#ffffff" />
      </g>

      <rect x="50" y="95" width="60" height="22" rx="3" fill="#000" stroke="#00ff88" stroke-width="1" opacity="0.8" />
      <text
        x="80"
        y="111"
        text-anchor="middle"
        dominant-baseline="middle"
        fill="#00ff88"
        font-size="13"
        font-family="monospace"
        font-weight="bold"
        filter="url(#vsi-glow)"
      >
        {{ vsiDisplay }}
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
        FT/MIN
      </text>

      <circle :cx="cx" :cy="cy" r="73" fill="url(#vsi-glass)" pointer-events="none" />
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
