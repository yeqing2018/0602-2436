<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useFlightStore } from '../stores/flightStore'
import { getAircraftList } from '../game/AircraftDatabase'
import { getAirportList } from '../game/AirportDatabase'
import { WeatherSystem } from '../game/WeatherSystem'
import { TrainingSystem } from '../game/TrainingSystem'
import { VIRTUAL_AIRLINES, SAMPLE_ROUTES, VirtualAirlineSystem, OnlineNetworkSystem } from '../game/VirtualAirlineSystem'
import type { AircraftSpec, Airport } from '../game/types'

const router = useRouter()
const flightStore = useFlightStore()
const { selectedAircraftId, selectedAirportId, selectedWeatherId, selectedMissionId } = storeToRefs(flightStore)

type TabKey = 'quick' | 'aircraft' | 'airport' | 'weather' | 'training' | 'airline' | 'network'

const activeTab = ref<TabKey>('quick')
const selectedRegion = ref<string>('all')

const aircraftList = ref<AircraftSpec[]>([])
const airportList = ref<Airport[]>([])
const weatherList = WeatherSystem.getWeatherList()
const phaseList = TrainingSystem.getPhaseInfo()
const missionList = TrainingSystem.getAllMissions()

const virtualAirlineSystem = ref(new VirtualAirlineSystem())
const onlineNetworkSystem = ref(new OnlineNetworkSystem())
const availableAirlines = VIRTUAL_AIRLINES
const availableRoutes = SAMPLE_ROUTES
const availableServers = onlineNetworkSystem.value.getServers()

const networkCallsign = ref('N12345')
const selectedServer = ref('hub.cn.ivao.aero')

const difficultyColors = {
  beginner: 'bg-green-500',
  intermediate: 'bg-blue-500',
  advanced: 'bg-orange-500',
  expert: 'bg-red-500',
}

const difficultyNames = {
  beginner: '入门',
  intermediate: '中级',
  advanced: '高级',
  expert: '专家',
}

const filteredAirports = computed(() => {
  if (selectedRegion.value === 'all') return airportList.value
  return airportList.value.filter(a => a.region === selectedRegion.value)
})

const regionOptions = [
  { value: 'all', label: '全部地区' },
  { value: 'asia', label: '亚洲' },
  { value: 'europe', label: '欧洲' },
  { value: 'north_america', label: '北美' },
  { value: 'south_america', label: '南美' },
  { value: 'africa', label: '非洲' },
  { value: 'oceania', label: '大洋洲' },
]

function selectAircraft(id: string) {
  flightStore.setAircraft(id)
}

function selectAirport(id: string) {
  const airport = airportList.value.find(a => a.id === id)
  if (airport) {
    flightStore.setAirport(id, airport.runways[0]?.id)
  }
}

function selectWeather(id: string) {
  flightStore.setWeather(id)
}

function selectMission(id: string | null) {
  flightStore.setMission(id)
}

function selectAirline(id: string) {
  virtualAirlineSystem.value.joinAirline(id)
  flightStore.setAirline(id)
}

function selectRoute(id: string) {
  virtualAirlineSystem.value.selectRoute(id)
  flightStore.setRoute(id)
  const route = SAMPLE_ROUTES.find(r => r.id === id)
  if (route) {
    selectAirport(route.departure)
  }
}

function toggleNetwork() {
  if (onlineNetworkSystem.value.isConnected()) {
    onlineNetworkSystem.value.disconnect()
    flightStore.setNetwork(false)
  } else {
    onlineNetworkSystem.value.connect(networkCallsign.value, selectedServer.value)
    flightStore.setNetwork(true, networkCallsign.value)
  }
}

const handleStart = () => {
  router.push('/cockpit')
}

const controls = [
  { key: '鼠标移动', desc: '控制驾驶杆（俯仰/横滚）' },
  { key: 'W / S', desc: '增加/减小油门' },
  { key: 'A / D', desc: '方向舵' },
  { key: 'F', desc: '襟翼' },
  { key: 'G', desc: '起落架' },
  { key: 'B', desc: '刹车' },
  { key: '空格', desc: '确认ATC指令' },
  { key: 'P', desc: '触发随机故障' },
  { key: 'L', desc: '清除激活故障' },
]

onMounted(() => {
  aircraftList.value = getAircraftList()
  airportList.value = getAirportList()
})

function difficultyWeight(d: string): number {
  const weights: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2, expert: 3 }
  return weights[d] || 0
}
</script>

<template>
  <div class="main-menu">
    <div class="clouds">
      <div class="cloud cloud-1"></div>
      <div class="cloud cloud-2"></div>
      <div class="cloud cloud-3"></div>
      <div class="cloud cloud-4"></div>
      <div class="cloud cloud-5"></div>
    </div>

    <div class="menu-content">
      <div class="title-section">
        <h1 class="main-title">FLIGHT SIMULATOR</h1>
        <p class="subtitle">专业飞行训练系统 v2.0</p>
      </div>

      <!-- 标签页导航 -->
      <div class="tabs-nav">
        <button
          v-for="tab in [
            { k: 'quick', label: '快速飞行', icon: '✈️' },
            { k: 'aircraft', label: '机型选择', icon: '🛩️' },
            { k: 'airport', label: '机场选择', icon: '🗺️' },
            { k: 'weather', label: '天气系统', icon: '🌤️' },
            { k: 'training', label: '训练任务', icon: '🎓' },
            { k: 'airline', label: '虚拟航空', icon: '🏢' },
            { k: 'network', label: '在线连飞', icon: '🌐' },
          ]"
          :key="tab.k"
          class="tab-btn"
          :class="{ active: activeTab === tab.k }"
          @click="activeTab = tab.k as TabKey"
        >
          <span class="tab-icon">{{ tab.icon }}</span>
          <span class="tab-label">{{ tab.label }}</span>
        </button>
      </div>

      <!-- 标签页内容 -->
      <div class="tabs-content">
        <!-- 快速飞行 -->
        <div v-if="activeTab === 'quick'" class="quick-panel">
          <div class="summary-cards">
            <div class="summary-card">
              <span class="card-icon">🛩️</span>
              <div class="card-info">
                <span class="card-label">当前机型</span>
                <span class="card-value">
                  {{ aircraftList.find(a => a.id === selectedAircraftId)?.name || '塞斯纳172' }}
                </span>
              </div>
            </div>
            <div class="summary-card">
              <span class="card-icon">🗺️</span>
              <div class="card-info">
                <span class="card-label">出发机场</span>
                <span class="card-value">
                  {{ airportList.find(a => a.id === selectedAirportId)?.name || '北京首都' }}
                </span>
              </div>
            </div>
            <div class="summary-card">
              <span class="card-icon">🌤️</span>
              <div class="card-info">
                <span class="card-label">天气状况</span>
                <span class="card-value">
                  {{ weatherList.find(w => w.id === selectedWeatherId)?.name || '晴空万里' }}
                </span>
              </div>
            </div>
            <div class="summary-card" v-if="selectedMissionId">
              <span class="card-icon">🎓</span>
              <div class="card-info">
                <span class="card-label">训练任务</span>
                <span class="card-value">
                  {{ missionList.find(m => m.id === selectedMissionId)?.name || '无' }}
                </span>
              </div>
            </div>
          </div>

          <div class="controls-card">
            <h3 class="card-title">操作说明</h3>
            <div class="controls-grid">
              <div v-for="(item, index) in controls" :key="index" class="control-item">
                <span class="key-badge">{{ item.key }}</span>
                <span class="control-desc">{{ item.desc }}</span>
              </div>
            </div>
          </div>

          <button class="start-btn big" @click="handleStart">
            <span class="btn-text">🚀 立即起飞</span>
            <span class="btn-glow"></span>
          </button>
        </div>

        <!-- 机型选择 -->
        <div v-if="activeTab === 'aircraft'" class="list-panel">
          <div class="card-grid aircraft-grid">
            <div
              v-for="ac in aircraftList"
              :key="ac.id"
              class="selector-card aircraft-card"
              :class="{ selected: selectedAircraftId === ac.id }"
              @click="selectAircraft(ac.id)"
            >
              <div class="card-header">
                <span class="card-title">{{ ac.name }}</span>
                <span class="diff-badge" :class="difficultyColors[ac.difficulty]">
                  {{ difficultyNames[ac.difficulty] }}
                </span>
              </div>
              <div class="card-icao">{{ ac.icaoCode }}</div>
              <div class="card-desc">{{ ac.description }}</div>
              <div class="card-stats">
                <div class="stat"><span class="stat-label">重量</span><span class="stat-val">{{ (ac.mass/1000).toFixed(0) }}t</span></div>
                <div class="stat"><span class="stat-label">最大推力</span><span class="stat-val">{{ (ac.maxThrustPerEngine*ac.engineCount/1000).toFixed(0) }}kN</span></div>
                <div class="stat"><span class="stat-label">失速速度</span><span class="stat-val">{{ Math.round(ac.stallSpeed*1.94) }}kt</span></div>
                <div class="stat"><span class="stat-label">最大高度</span><span class="stat-val">{{ Math.round(ac.maxAltitude/3.28/1000) }}km</span></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 机场选择 -->
        <div v-if="activeTab === 'airport'" class="list-panel">
          <div class="filter-bar">
            <select v-model="selectedRegion" class="region-select">
              <option v-for="r in regionOptions" :key="r.value" :value="r.value">{{ r.label }}</option>
            </select>
            <span class="result-count">共 {{ filteredAirports.length }} 个机场</span>
          </div>
          <div class="card-grid airport-grid">
            <div
              v-for="ap in filteredAirports"
              :key="ap.id"
              class="selector-card airport-card"
              :class="{ selected: selectedAirportId === ap.id }"
              @click="selectAirport(ap.id)"
            >
              <div class="card-header">
                <span class="card-title">{{ ap.name }}</span>
                <span class="icao-badge">{{ ap.icao }}</span>
              </div>
              <div class="card-location">{{ ap.city }}, {{ ap.country }}</div>
              <div class="card-info-row">
                <span>🏔️ 海拔 {{ ap.position.elevation }}m</span>
                <span>🛫 {{ ap.runways.length }}条跑道</span>
              </div>
              <div class="runway-list">
                <div v-for="rwy in ap.runways.slice(0,3)" :key="rwy.id" class="runway-chip">
                  {{ rwy.number }} · {{ Math.round(rwy.length) }}m
                  <span v-if="rwy.ilsCategory" class="ils-tag">ILS CAT{{ rwy.ilsCategory }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 天气选择 -->
        <div v-if="activeTab === 'weather'" class="list-panel">
          <div class="card-grid weather-grid">
            <div
              v-for="w in weatherList"
              :key="w.id"
              class="selector-card weather-card"
              :class="{ selected: selectedWeatherId === w.id }"
              @click="selectWeather(w.id)"
            >
              <div class="weather-icon">
                {{ w.id === 'clear' ? '☀️' : w.id === 'light_wind' ? '🌤️' : w.id === 'crosswind' ? '💨' : w.id === 'cloudy' ? '☁️' : w.id === 'rain' ? '🌧️' : w.id === 'storm' ? '⛈️' : w.id === 'fog' ? '🌫️' : w.id === 'icing' ? '❄️' : '🌪️' }}
              </div>
              <div class="card-title">{{ w.name }}</div>
              <div class="difficulty-row">
                <span class="diff-label">难度:</span>
                <span class="diff-text">{{ w.difficulty }}</span>
              </div>
              <div class="weather-details">
                <div class="detail-item">
                  <span class="detail-label">能见度</span>
                  <span class="detail-val">
                    {{ w.id === 'clear' || w.id === 'clear_air_turbulence' ? '10km+' : w.id === 'fog' ? '<500m' : w.id === 'storm' ? '2km' : w.id === 'rain' ? '4km' : '8km+' }}
                  </span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">颠簸强度</span>
                  <span class="detail-val">
                    {{ w.id === 'clear_air_turbulence' ? '极端' : w.id === 'storm' ? '强烈' : w.id === 'crosswind' || w.id === 'cloudy' || w.id === 'icing' ? '轻度' : '无' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 训练任务 -->
        <div v-if="activeTab === 'training'" class="list-panel">
          <div class="phase-timeline">
            <div
              v-for="(phase, i) in phaseList"
              :key="phase.phase"
              class="phase-step"
            >
              <div class="phase-badge">{{ i + 1 }}</div>
              <div class="phase-info">
                <div class="phase-name">{{ phase.name }}</div>
                <div class="phase-desc">{{ phase.description }}</div>
                <div class="phase-min">最低 {{ phase.minHours }} 飞行小时</div>
              </div>
            </div>
          </div>

          <div class="mission-list">
            <div
              v-for="m in missionList"
              :key="m.id"
              class="selector-card mission-card"
              :class="{ selected: selectedMissionId === m.id }"
              @click="selectMission(selectedMissionId === m.id ? null : m.id)"
            >
              <div class="mission-header">
                <span class="mission-phase">{{ phaseList.find(p => p.phase === m.phase)?.name }}</span>
                <span class="mission-duration">⏱ {{ m.duration }}分钟</span>
              </div>
              <div class="mission-name">{{ m.name }}</div>
              <div class="mission-desc">{{ m.description }}</div>
              <div class="mission-footer">
                <div class="mission-objectives">
                  🎯 {{ m.objectives.length }}个目标
                </div>
                <div class="mission-pass">
                  分数线 {{ m.requiredScore }}/{{ m.maxScore }}
                </div>
                <div class="mission-reward">
                  奖励 +{{ m.reward.hours }}h
                  <span v-if="m.reward.rating" class="rating-badge">🏅 {{ m.reward.rating }}</span>
                </div>
              </div>
              <div class="mission-recs">
                推荐机型:
                <span v-for="(rec, i) in m.recommended.slice(0, 3)" :key="i" class="rec-chip">
                  {{ aircraftList.find(a => a.id === rec)?.icaoCode }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 虚拟航空 -->
        <div v-if="activeTab === 'airline'" class="list-panel">
          <div class="two-column">
            <div class="column">
              <h3 class="section-title">选择虚拟航空公司</h3>
              <div class="airline-list">
                <div
                  v-for="al in availableAirlines"
                  :key="al.id"
                  class="selector-card airline-card"
                  :class="{ selected: flightStore.selectedAirlineId === al.id }"
                  @click="selectAirline(al.id)"
                >
                  <div class="airline-header">
                    <div class="airline-logo">{{ al.icao }}</div>
                    <div class="airline-info">
                      <div class="airline-name">{{ al.name }}</div>
                      <div class="airline-alliance">{{ al.alliance }}</div>
                    </div>
                  </div>
                  <div class="airline-rank">当前军衔: <strong>{{ al.rank }}</strong></div>
                </div>
              </div>

              <div v-if="virtualAirlineSystem.getCurrentAirline()" class="stats-card">
                <h4>📊 飞行统计</h4>
                <div class="stats-grid">
                  <div class="stat-item">
                    <span class="stat-num">{{ virtualAirlineSystem.getStats().totalFlights }}</span>
                    <span class="stat-name">总航班</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-num">{{ virtualAirlineSystem.getStats().totalHours.toFixed(1) }}</span>
                    <span class="stat-name">总小时</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-num">{{ virtualAirlineSystem.getStats().avgScore.toFixed(0) }}</span>
                    <span class="stat-name">平均分</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-num">{{ virtualAirlineSystem.getStats().pirepRate.toFixed(0) }}%</span>
                    <span class="stat-name">PIREP通过率</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="column">
              <h3 class="section-title">可用航线</h3>
              <div class="route-list">
                <div
                  v-for="r in availableRoutes"
                  :key="r.id"
                  class="selector-card route-card"
                  :class="{ selected: flightStore.selectedRouteId === r.id }"
                  @click="selectRoute(r.id)"
                >
                  <div class="route-header">
                    <span class="flight-number">{{ r.flightNumber }}</span>
                    <span class="route-time">{{ Math.floor(r.duration/60) }}h{{ r.duration%60 }}m</span>
                  </div>
                  <div class="route-path">
                    <span class="ap-code">{{ r.departure }}</span>
                    <div class="route-line">
                      <span class="route-distance">{{ r.distance }}km</span>
                      <div class="plane-icon">✈</div>
                    </div>
                    <span class="ap-code">{{ r.arrival }}</span>
                  </div>
                  <div class="route-details">
                    <span>🛰️ FL{{ Math.round(r.altitude/100) }}</span>
                    <span>📦 {{ (r.payload/1000).toFixed(0) }}吨</span>
                    <span v-if="r.alternate">备降: {{ r.alternate }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 在线连飞 -->
        <div v-if="activeTab === 'network'" class="list-panel">
          <div class="two-column">
            <div class="column">
              <h3 class="section-title">连接设置</h3>
              <div class="connect-form">
                <div class="form-group">
                  <label>呼号 (Callsign)</label>
                  <input v-model="networkCallsign" type="text" class="form-input" placeholder="例如: CCA1234" />
                </div>
                <div class="form-group">
                  <label>服务器</label>
                  <div class="server-list">
                    <div
                      v-for="s in availableServers"
                      :key="s.id"
                      class="selector-card server-card"
                      :class="{ selected: selectedServer === s.id }"
                      @click="selectedServer = s.id"
                    >
                      <div class="server-header">
                        <span class="server-name">{{ s.name }}</span>
                        <span class="server-loc">📍 {{ s.location }}</span>
                      </div>
                      <div class="server-stats">
                        <span class="server-load">负载: {{ s.load }}%</span>
                        <span class="server-players">👥 {{ s.players }}人在线</span>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  class="connect-btn"
                  :class="{ connected: onlineNetworkSystem.isConnected() }"
                  @click="toggleNetwork"
                >
                  {{ onlineNetworkSystem.isConnected() ? '🔴 断开连接' : '🟢 连接到网络' }}
                </button>
                <div v-if="onlineNetworkSystem.isConnected()" class="connection-status success">
                  ✅ 已连接到 {{ selectedServer }}
                  <br />呼号: {{ networkCallsign }}
                  <br />附近飞机: {{ onlineNetworkSystem.getNearbyUsers({ x:0, y:0, z:0 }, 200).length }} 架
                </div>
              </div>
            </div>

            <div class="column">
              <h3 class="section-title">📡 网络信息</h3>
              <div class="info-card">
                <h4>关于在线连飞网络</h4>
                <ul class="info-list">
                  <li>🎙️ 实时语音通信 (模拟)</li>
                  <li>✈️ 显示其他连线飞机</li>
                  <li>📋 递交和管理飞行计划</li>
                  <li>🎯 真实ATC指令模拟</li>
                  <li>🏆 在线飞行员排名</li>
                  <li>📊 PIREP 飞行报告</li>
                </ul>
              </div>
              <div class="info-card">
                <h4>💡 使用提示</h4>
                <ul class="info-list">
                  <li>连接后选择呼号，例如 CCA1234</li>
                  <li>根据飞行员等级选择合适的服务器</li>
                  <li>遵守连飞网络规则，保持专业态度</li>
                  <li>正确设置应答机编码 (Squawk)</li>
                  <li>起飞前递交飞行计划</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button v-if="activeTab !== 'quick'" class="start-btn" @click="handleStart">
        <span class="btn-text">✈ 开始飞行</span>
        <span class="btn-glow"></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.main-menu {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  background: linear-gradient(180deg, #000814 0%, #001d3d 50%, #001226 100%);
  overflow: hidden;
  overflow-y: auto;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
  padding: 2rem 1rem;
}

.clouds {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.cloud {
  position: absolute;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 70%);
  border-radius: 50%;
  filter: blur(40px);
}

.cloud::before,
.cloud::after {
  content: '';
  position: absolute;
  background: inherit;
  border-radius: 50%;
}

.cloud-1 {
  width: 600px;
  height: 200px;
  top: 15%;
  left: -600px;
  animation: drift1 45s linear infinite;
}

.cloud-1::before {
  width: 300px;
  height: 150px;
  top: -50px;
  left: 80px;
}

.cloud-1::after {
  width: 250px;
  height: 120px;
  top: -30px;
  right: 60px;
}

.cloud-2 {
  width: 500px;
  height: 180px;
  top: 35%;
  left: -500px;
  animation: drift2 60s linear infinite;
  animation-delay: -15s;
}

.cloud-2::before {
  width: 280px;
  height: 140px;
  top: -60px;
  left: 100px;
}

.cloud-2::after {
  width: 200px;
  height: 100px;
  top: -20px;
  right: 80px;
}

.cloud-3 {
  width: 700px;
  height: 220px;
  top: 55%;
  left: -700px;
  animation: drift1 55s linear infinite;
  animation-delay: -30s;
}

.cloud-3::before {
  width: 350px;
  height: 160px;
  top: -70px;
  left: 120px;
}

.cloud-3::after {
  width: 280px;
  height: 130px;
  top: -40px;
  right: 100px;
}

.cloud-4 {
  width: 450px;
  height: 160px;
  top: 75%;
  left: -450px;
  animation: drift2 50s linear infinite;
  animation-delay: -10s;
}

.cloud-4::before {
  width: 220px;
  height: 110px;
  top: -40px;
  left: 70px;
}

.cloud-4::after {
  width: 180px;
  height: 90px;
  top: -20px;
  right: 50px;
}

.cloud-5 {
  width: 550px;
  height: 190px;
  top: 8%;
  left: -550px;
  animation: drift1 65s linear infinite;
  animation-delay: -40s;
}

.cloud-5::before {
  width: 300px;
  height: 150px;
  top: -60px;
  left: 90px;
}

.cloud-5::after {
  width: 240px;
  height: 120px;
  top: -35px;
  right: 70px;
}

@keyframes drift1 {
  from { transform: translateX(0); }
  to { transform: translateX(calc(100vw + 800px)); }
}

@keyframes drift2 {
  from { transform: translateX(0); }
  to { transform: translateX(calc(100vw + 700px)); }
}

.menu-content {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
  padding: 1rem;
  width: 100%;
  max-width: 1400px;
}

.title-section {
  text-align: center;
}

.main-title {
  font-size: clamp(2.5rem, 6vw, 5rem);
  font-weight: 900;
  letter-spacing: 0.15em;
  margin: 0;
  background: linear-gradient(180deg, #e8f4ff 0%, #87ceeb 25%, #4a90d9 50%, #2563eb 75%, #1e40af 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 0 40px rgba(56, 189, 248, 0.4), 0 0 80px rgba(56, 189, 248, 0.2);
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.5));
  animation: titleGlow 3s ease-in-out infinite alternate;
}

@keyframes titleGlow {
  from { text-shadow: 0 0 40px rgba(56, 189, 248, 0.4), 0 0 80px rgba(56, 189, 248, 0.2); }
  to { text-shadow: 0 0 60px rgba(56, 189, 248, 0.6), 0 0 100px rgba(56, 189, 248, 0.35); }
}

.subtitle {
  font-size: clamp(0.9rem, 1.5vw, 1.3rem);
  color: #94a3b8;
  letter-spacing: 0.3em;
  margin-top: 0.5rem;
  font-weight: 300;
}

.tabs-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: center;
  max-width: 100%;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 1.1rem;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(96, 165, 250, 0.2);
  border-radius: 8px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.25s ease;
  font-size: 0.9rem;
}

.tab-btn:hover {
  background: rgba(30, 58, 138, 0.4);
  color: #e0f2fe;
  border-color: rgba(96, 165, 250, 0.5);
}

.tab-btn.active {
  background: linear-gradient(180deg, rgba(37, 99, 235, 0.5), rgba(30, 58, 138, 0.5));
  color: #e0f2fe;
  border-color: #3b82f6;
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.3);
}

.tab-icon { font-size: 1.1rem; }

.tabs-content {
  width: 100%;
  min-height: 400px;
}

.quick-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  align-items: center;
}

.summary-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  width: 100%;
  max-width: 900px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(96, 165, 250, 0.25);
  border-radius: 10px;
  backdrop-filter: blur(10px);
}

.card-icon { font-size: 2rem; }
.card-info { display: flex; flex-direction: column; gap: 0.2rem; }
.card-label { font-size: 0.75rem; color: #64748b; letter-spacing: 0.1em; text-transform: uppercase; }
.card-value { font-size: 1rem; font-weight: 600; color: #e2e8f0; }

.controls-card {
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.85) 0%, rgba(30, 58, 138, 0.3) 100%);
  border: 1px solid rgba(96, 165, 250, 0.3);
  border-radius: 8px;
  padding: 1.5rem 2rem;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.5);
  max-width: 720px;
  width: 100%;
}

.card-title {
  font-size: 1.1rem;
  color: #93c5fd;
  text-align: center;
  margin: 0 0 1rem 0;
  letter-spacing: 0.25em;
  font-weight: 500;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid rgba(96, 165, 250, 0.2);
}

.controls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 0.6rem 1.25rem;
}

.control-item { display: flex; align-items: center; gap: 0.75rem; }

.key-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 90px;
  padding: 0.25rem 0.6rem;
  background: linear-gradient(180deg, #1e3a8a 0%, #0f172a 100%);
  border: 1px solid rgba(96, 165, 250, 0.5);
  border-radius: 4px;
  color: #bfdbfe;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 0.78rem;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.control-desc { color: #cbd5e1; font-size: 0.88rem; }

.start-btn {
  position: relative;
  padding: 1rem 3rem;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: #e0f2fe;
  background: linear-gradient(180deg, rgba(30, 64, 175, 0.6) 0%, rgba(15, 23, 42, 0.9) 100%);
  border: 2px solid transparent;
  border-image: linear-gradient(180deg, #60a5fa, #1e40af, #60a5fa) 1;
  border-radius: 4px;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 0 20px rgba(56, 189, 248, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  text-transform: uppercase;
}

.start-btn.big { padding: 1.5rem 4.5rem; font-size: 1.6rem; }

.start-btn::before {
  content: '';
  position: absolute;
  inset: 2px;
  background: linear-gradient(180deg, rgba(30, 58, 138, 0.4) 0%, rgba(15, 23, 42, 0.6) 100%);
  border-radius: 2px;
  z-index: -1;
}

.start-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 0 40px rgba(56, 189, 248, 0.5), 0 0 80px rgba(37, 99, 235, 0.3);
  border-image: linear-gradient(180deg, #93c5fd, #3b82f6, #93c5fd) 1;
}

.start-btn:active { transform: scale(1.02); }

.btn-glow {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(147, 197, 253, 0.3), transparent);
  transition: left 0.6s ease;
}

.start-btn:hover .btn-glow { left: 100%; }

.btn-text { position: relative; z-index: 1; }

.list-panel { width: 100%; }

.card-grid {
  display: grid;
  gap: 1rem;
}

.aircraft-grid { grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
.airport-grid { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
.weather-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }

.selector-card {
  padding: 1.2rem;
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(96, 165, 250, 0.15);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.25s ease;
  backdrop-filter: blur(8px);
}

.selector-card:hover {
  border-color: rgba(96, 165, 250, 0.5);
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
}

.selector-card.selected {
  border-color: #3b82f6;
  background: linear-gradient(180deg, rgba(37, 99, 235, 0.2), rgba(15, 23, 42, 0.8));
  box-shadow: 0 0 25px rgba(59, 130, 246, 0.3);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.4rem;
}

.card-header .card-title {
  text-align: left;
  padding: 0;
  margin: 0;
  border: none;
  font-size: 1.05rem;
  font-weight: 700;
  color: #e2e8f0;
}

.diff-badge, .icao-badge {
  padding: 0.2rem 0.6rem;
  border-radius: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #fff;
}

.icao-badge { background: rgba(59, 130, 246, 0.3); border: 1px solid rgba(59, 130, 246, 0.5); color: #bfdbfe; }

.card-icao { font-family: monospace; font-size: 0.85rem; color: #64748b; margin-bottom: 0.5rem; }
.card-desc { font-size: 0.85rem; color: #94a3b8; line-height: 1.5; margin-bottom: 0.8rem; }

.card-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
  padding-top: 0.8rem;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

.stat { display: flex; justify-content: space-between; font-size: 0.8rem; }
.stat-label { color: #64748b; }
.stat-val { color: #cbd5e1; font-weight: 600; }

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
  gap: 1rem;
  flex-wrap: wrap;
}

.region-select {
  padding: 0.5rem 1rem;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(96, 165, 250, 0.3);
  border-radius: 6px;
  color: #e2e8f0;
  font-size: 0.9rem;
}

.result-count { color: #64748b; font-size: 0.85rem; }

.card-location { font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.5rem; }

.card-info-row {
  display: flex;
  gap: 1rem;
  font-size: 0.8rem;
  color: #94a3b8;
  margin-bottom: 0.6rem;
  flex-wrap: wrap;
}

.runway-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }

.runway-chip {
  padding: 0.2rem 0.5rem;
  background: rgba(30, 58, 138, 0.4);
  border-radius: 4px;
  font-size: 0.75rem;
  color: #bfdbfe;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.ils-tag {
  background: rgba(34, 197, 94, 0.3);
  padding: 0.05rem 0.3rem;
  border-radius: 3px;
  font-size: 0.65rem;
  color: #86efac;
}

.weather-icon {
  font-size: 2.5rem;
  text-align: center;
  margin-bottom: 0.5rem;
}

.weather-card .card-title {
  text-align: center;
  font-size: 1rem;
  padding: 0;
  margin-bottom: 0.5rem;
  border: none;
}

.difficulty-row { display: flex; justify-content: center; gap: 0.4rem; margin-bottom: 0.8rem; }
.diff-label { color: #64748b; font-size: 0.8rem; }
.diff-text { color: #fbbf24; font-weight: 600; font-size: 0.8rem; }

.weather-details { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.8rem; }
.detail-item { display: flex; justify-content: space-between; padding: 0.25rem 0; border-top: 1px solid rgba(255,255,255,0.05); }
.detail-label { color: #64748b; }
.detail-val { color: #cbd5e1; font-weight: 500; }

.phase-timeline {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
}

.phase-step {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  min-width: 200px;
  padding: 0.8rem;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(96, 165, 250, 0.15);
  border-radius: 8px;
}

.phase-badge {
  width: 28px; height: 28px;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #3b82f6, #1e40af);
  border-radius: 50%;
  font-weight: 800;
  color: #fff;
  flex-shrink: 0;
  font-size: 0.85rem;
}

.phase-info { display: flex; flex-direction: column; gap: 0.2rem; }
.phase-name { font-weight: 700; color: #e2e8f0; font-size: 0.9rem; }
.phase-desc { font-size: 0.75rem; color: #94a3b8; }
.phase-min { font-size: 0.7rem; color: #fbbf24; }

.mission-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1rem; }

.mission-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.4rem;
}

.mission-phase {
  padding: 0.2rem 0.5rem;
  background: rgba(59, 130, 246, 0.25);
  border-radius: 4px;
  font-size: 0.7rem;
  color: #bfdbfe;
  font-weight: 600;
}

.mission-duration { font-size: 0.75rem; color: #94a3b8; }
.mission-name { font-size: 1rem; font-weight: 700; color: #e2e8f0; margin-bottom: 0.3rem; }
.mission-desc { font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.8rem; line-height: 1.5; }

.mission-footer {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  padding: 0.5rem 0;
  border-top: 1px solid rgba(255,255,255,0.05);
  border-bottom: 1px solid rgba(255,255,255,0.05);
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.mission-objectives { color: #93c5fd; }
.mission-pass { color: #fbbf24; }
.mission-reward { color: #4ade80; }

.rating-badge {
  background: rgba(34, 197, 94, 0.25);
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  font-size: 0.7rem;
  margin-left: 0.3rem;
}

.mission-recs { font-size: 0.75rem; color: #64748b; display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
.rec-chip {
  background: rgba(100, 116, 139, 0.3);
  padding: 0.15rem 0.45rem;
  border-radius: 3px;
  font-family: monospace;
  color: #cbd5e1;
}

.two-column {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

@media (max-width: 900px) {
  .two-column { grid-template-columns: 1fr; }
}

.column { display: flex; flex-direction: column; gap: 1rem; }

.section-title {
  font-size: 1rem;
  color: #93c5fd;
  letter-spacing: 0.15em;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(96, 165, 250, 0.2);
  margin: 0;
}

.airline-list, .route-list, .server-list { display: flex; flex-direction: column; gap: 0.75rem; }

.airline-header {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 0.6rem;
}

.airline-logo {
  width: 48px; height: 48px;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #1e40af, #1e3a8a);
  border-radius: 8px;
  font-weight: 800;
  color: #e0f2fe;
  letter-spacing: 0.05em;
  font-size: 0.85rem;
}

.airline-info { display: flex; flex-direction: column; }
.airline-name { font-size: 1rem; font-weight: 700; color: #e2e8f0; }
.airline-alliance { font-size: 0.75rem; color: #64748b; }

.airline-rank { font-size: 0.85rem; color: #94a3b8; }
.airline-rank strong { color: #fbbf24; }

.stats-card {
  padding: 1rem;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(34, 197, 94, 0.25);
  border-radius: 8px;
}

.stats-card h4 { color: #4ade80; margin: 0 0 0.8rem 0; font-size: 0.95rem; }

.stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }

.stat-item { display: flex; flex-direction: column; align-items: center; padding: 0.5rem; background: rgba(15,23,42,0.6); border-radius: 6px; }
.stat-num { font-size: 1.4rem; font-weight: 800; color: #4ade80; font-family: monospace; }
.stat-name { font-size: 0.7rem; color: #64748b; margin-top: 0.15rem; }

.route-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
}

.flight-number {
  font-family: monospace;
  font-weight: 700;
  color: #e0f2fe;
  padding: 0.2rem 0.5rem;
  background: rgba(59, 130, 246, 0.25);
  border-radius: 4px;
  font-size: 0.85rem;
}

.route-time { font-size: 0.75rem; color: #94a3b8; }

.route-path {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.6rem;
}

.ap-code {
  font-family: monospace;
  font-size: 1.1rem;
  font-weight: 800;
  color: #93c5fd;
  padding: 0.3rem 0.6rem;
  background: rgba(59, 130, 246, 0.15);
  border-radius: 6px;
}

.route-line {
  flex: 1;
  margin: 0 0.5rem;
  position: relative;
  height: 2px;
  background: linear-gradient(90deg, rgba(59,130,246,0.5), rgba(59,130,246,0.1));
}

.route-distance {
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.65rem;
  color: #64748b;
  background: rgba(15,23,42,0.9);
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  white-space: nowrap;
}

.plane-icon {
  position: absolute;
  top: -9px;
  right: 0;
  color: #3b82f6;
  animation: fly 2.5s linear infinite;
}

@keyframes fly {
  0% { right: 100%; opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { right: 0; opacity: 0; }
}

.route-details {
  display: flex;
  gap: 0.75rem;
  font-size: 0.75rem;
  color: #94a3b8;
  flex-wrap: wrap;
  padding-top: 0.5rem;
  border-top: 1px solid rgba(255,255,255,0.05);
}

.connect-form { display: flex; flex-direction: column; gap: 1rem; }

.form-group { display: flex; flex-direction: column; gap: 0.4rem; }
.form-group label { font-size: 0.85rem; color: #94a3b8; letter-spacing: 0.05em; }

.form-input {
  padding: 0.6rem 0.9rem;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(96, 165, 250, 0.3);
  border-radius: 6px;
  color: #e2e8f0;
  font-family: monospace;
  font-size: 1rem;
  transition: all 0.2s;
}

.form-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 10px rgba(59, 130, 246, 0.2); }

.server-card { padding: 0.8rem 1rem; }

.server-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.4rem;
}

.server-name { font-weight: 600; color: #e2e8f0; font-size: 0.9rem; }
.server-loc { font-size: 0.75rem; color: #64748b; }

.server-stats { display: flex; justify-content: space-between; font-size: 0.75rem; }
.server-load { color: #fbbf24; }
.server-players { color: #93c5fd; }

.connect-btn {
  padding: 0.9rem 1.5rem;
  font-size: 1rem;
  font-weight: 700;
  background: linear-gradient(180deg, rgba(34, 197, 94, 0.4), rgba(22, 101, 52, 0.6));
  border: 1px solid #22c55e;
  border-radius: 6px;
  color: #bbf7d0;
  cursor: pointer;
  transition: all 0.25s;
  letter-spacing: 0.1em;
}

.connect-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(34, 197, 94, 0.35);
}

.connect-btn.connected {
  background: linear-gradient(180deg, rgba(239, 68, 68, 0.4), rgba(127, 29, 29, 0.6));
  border-color: #ef4444;
  color: #fecaca;
}

.connection-status {
  padding: 0.8rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  line-height: 1.7;
}

.connection-status.success {
  background: rgba(34, 197, 94, 0.15);
  border: 1px solid rgba(34, 197, 94, 0.35);
  color: #86efac;
}

.info-card {
  padding: 1rem 1.25rem;
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(96, 165, 250, 0.2);
  border-radius: 8px;
}

.info-card h4 { color: #93c5fd; margin: 0 0 0.75rem 0; font-size: 0.95rem; }

.info-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.info-list li {
  font-size: 0.85rem;
  color: #94a3b8;
  padding-left: 0.25rem;
}
</style>
