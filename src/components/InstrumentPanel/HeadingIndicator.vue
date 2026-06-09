<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  heading: number
}>()

const cx = 80
const cy = 80
const radius = 68

const compassRotation = computed(() => {
  let h = props.heading % 360
  if (h < 0) h += 360
  return -h
})

const headingDisplay = computed(() => {
  let h = Math.round(props.heading) % 360
  if (h < 0) h += 360
  return h.toString().padStart(3, '0')
})

const getDirectionLabel = (deg: number): string => {
  const labels: Record<number, string> = {
    0: 'N',
    90: 'E',
    180: 'S',
    270: 'W'
  }
  return labels[deg] || ''
}

const ticks = []
for (let i = 0; i < 360; i += 10) {
  const rad = ((i - 90) * Math.PI) / 180
  const isMajor = i % 30 === 0
  const isCardinal = i % 90 === 0
  const innerR = isCardinal ? radius - 22 : isMajor ? radius - 14 : radius - 8
  const x1 = cx + Math.cos(rad) * innerR
  const y1 = cy + Math.sin(rad) * innerR
  const x2 = cx + Math.cos(rad) * radius
  const y2 = cy + Math.sin(rad) * radius
  const labelX = cx + Math.cos(rad) * (radius - 30)
  const labelY = cy + Math.sin(rad) * (radius - 30)
  const directionLabel = getDirectionLabel(i)
  const numberLabel = isMajor && !isCardinal ? (i / 10).toString() : ''
  ticks.push({ i, x1, y1, x2, y2, isMajor, isCardinal, labelX, labelY, directionLabel, numberLabel })
}
</script>

<template>
  <div class="gauge">
    <svg viewBox="0 0 160 160" class="svg">
      <defs>
        <radialGradient id="hi-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1a1a1a" />
          <stop offset="70%" stop-color="#0a0a0a" />
          <stop offset="100%" stop-color="#050505" />
        </radialGradient>
        <linearGradient id="hi-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.15)" />
          <stop offset="50%" stop-color="rgba(255,255,255,0.02)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.08)" />
        </linearGradient>
        <filter id="hi-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle :cx="cx" :cy="cy" r="76" fill="#000" stroke="#333" stroke-width="2" />
      <circle :cx="cx" :cy="cy" r="73" fill="url(#hi-bg)" />

      <g :transform="`rotate(${compassRotation}, ${cx}, ${cy})`" style="transition: transform 0.3s ease-out">
        <circle :cx="cx" :cy="cy" r="68" fill="none" stroke="#00ff88" stroke-width="0.5" opacity="0.3" />

        <g v-for="t in ticks" :key="t.i">
          <line
            :x1="t.x1"
            :y1="t.y1"
            :x2="t.x2"
            :y2="t.y2"
            stroke="#00ff88"
            :stroke-width="t.isCardinal ? 2.5 : t.isMajor ? 1.8 : 1"
            filter="url(#hi-glow)"
          />
          <text
            v-if="t.directionLabel"
            :x="t.labelX"
            :y="t.labelY"
            text-anchor="middle"
            dominant-baseline="middle"
            fill="#ffffff"
            font-size="12"
            font-family="monospace"
            font-weight="bold"
            filter="url(#hi-glow)"
          >
            {{ t.directionLabel }}
          </text>
          <text
            v-if="t.numberLabel"
            :x="t.labelX"
            :y="t.labelY"
            text-anchor="middle"
            dominant-baseline="middle"
            fill="#00ff88"
            font-size="10"
            font-family="monospace"
            font-weight="bold"
            filter="url(#hi-glow)"
          >
            {{ t.numberLabel }}
          </text>
        </g>
      </g>

      <polygon
        :points="`${cx - 7},${cy - radius + 2} ${cx + 7},${cy - radius + 2} ${cx},${cy - radius + 14}`"
        fill="#ffffff"
      />

      <circle :cx="cx" :cy="cy" r="22" fill="#0a0a0a" stroke="#00ff88" stroke-width="1" opacity="0.9" />
      <text
        :x="cx"
        :y="cy - 2"
        text-anchor="middle"
        dominant-baseline="middle"
        fill="#00ff88"
        font-size="14"
        font-family="monospace"
        font-weight="bold"
        filter="url(#hi-glow)"
      >
        {{ headingDisplay }}
      </text>
      <text
        :x="cx"
        :y="cy + 10"
        text-anchor="middle"
        dominant-baseline="middle"
        fill="#00ff88"
        font-size="8"
        font-family="monospace"
        opacity="0.7"
      >
        DEG
      </text>

      <circle :cx="cx" :cy="cy" r="73" fill="url(#hi-glass)" pointer-events="none" />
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
