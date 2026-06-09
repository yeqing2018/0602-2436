<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  pitch: number
  roll: number
}>()

const cx = 80
const cy = 80
const radius = 68

const pitchOffset = computed(() => {
  const clamped = Math.max(-90, Math.min(90, props.pitch))
  return clamped * 1.2
})

const pitchLines = []
for (let p = -60; p <= 60; p += 10) {
  if (p === 0) continue
  const width = Math.abs(p) % 20 === 0 ? 40 : 24
  pitchLines.push({ p, width })
}

const rollMarkers = []
for (let r = -60; r <= 60; r += 10) {
  if (r === 0) continue
  const angle = (r * Math.PI) / 180
  const isMajor = Math.abs(r) % 30 === 0
  const x1 = cx + Math.sin(angle) * (radius - 2)
  const y1 = cy - Math.cos(angle) * (radius - 2)
  const x2 = cx + Math.sin(angle) * (radius - (isMajor ? 14 : 8))
  const y2 = cy - Math.cos(angle) * (radius - (isMajor ? 14 : 8))
  rollMarkers.push({ r, x1, y1, x2, y2, isMajor })
}
</script>

<template>
  <div class="gauge">
    <svg viewBox="0 0 160 160" class="svg">
      <defs>
        <radialGradient id="ai-outer" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1a1a1a" />
          <stop offset="100%" stop-color="#050505" />
        </radialGradient>
        <linearGradient id="ai-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.15)" />
          <stop offset="50%" stop-color="rgba(255,255,255,0.02)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.08)" />
        </linearGradient>
        <clipPath id="ai-clip">
          <circle :cx="cx" :cy="cy" :r="radius" />
        </clipPath>
      </defs>

      <circle :cx="cx" :cy="cy" r="76" fill="#000" stroke="#333" stroke-width="2" />
      <circle :cx="cx" :cy="cy" r="73" fill="url(#ai-outer)" />

      <g clip-path="url(#ai-clip)">
        <g
          :transform="`rotate(${roll}, ${cx}, ${cy}) translate(0, ${pitchOffset})`"
          style="transition: transform 0.2s ease-out"
        >
          <rect :x="cx - 200" :y="cy - 200" width="400" height="200" fill="#1e5a8a" />
          <rect :x="cx - 200" :y="cy" width="400" height="200" fill="#5c3a1e" />

          <line
            :x1="cx - 200"
            :y1="cy"
            :x2="cx + 200"
            :y2="cy"
            stroke="#ffffff"
            stroke-width="2"
          />

          <g v-for="line in pitchLines" :key="line.p">
            <line
              :x1="cx - line.width / 2"
              :y1="cy - line.p * 1.2"
              :x2="cx + line.width / 2"
              :y2="cy - line.p * 1.2"
              stroke="#ffffff"
              stroke-width="1.5"
            />
            <text
              v-if="line.p % 20 === 0"
              :x="cx - line.width / 2 - 8"
              :y="cy - line.p * 1.2 + 3"
              text-anchor="end"
              fill="#ffffff"
              font-size="8"
              font-family="monospace"
              font-weight="bold"
            >
              {{ Math.abs(line.p) }}
            </text>
            <text
              v-if="line.p % 20 === 0"
              :x="cx + line.width / 2 + 8"
              :y="cy - line.p * 1.2 + 3"
              text-anchor="start"
              fill="#ffffff"
              font-size="8"
              font-family="monospace"
              font-weight="bold"
            >
              {{ Math.abs(line.p) }}
            </text>
          </g>
        </g>
      </g>

      <g v-for="m in rollMarkers" :key="m.r">
        <line
          :x1="m.x1"
          :y1="m.y1"
          :x2="m.x2"
          :y2="m.y2"
          stroke="#00ff88"
          :stroke-width="m.isMajor ? 2 : 1.2"
        />
      </g>

      <polygon
        :points="`${cx - 8},${cy - radius + 10} ${cx + 8},${cy - radius + 10} ${cx},${cy - radius + 18}`"
        fill="#ffff00"
      />

      <g>
        <rect :x="cx - 50" :y="cy - 3" width="20" height="6" fill="#ffff00" />
        <rect :x="cx + 30" :y="cy - 3" width="20" height="6" fill="#ffff00" />
        <rect :x="cx - 6" :y="cy - 25" width="12" height="6" fill="#ffff00" />
        <circle :cx="cx" :cy="cy" r="4" fill="#0a0a0a" stroke="#ffff00" stroke-width="2" />
      </g>

      <circle :cx="cx" :cy="cy" r="73" fill="url(#ai-glass)" pointer-events="none" />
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
