<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const handleStart = () => {
  router.push('/cockpit')
};

const controls = [
  { key: '鼠标移动', desc: '控制驾驶杆（俯仰/横滚）' },
  { key: 'W / S', desc: '增加/减小油门' },
  { key: 'A / D', desc: '方向舵' },
  { key: 'F', desc: '襟翼' },
  { key: 'G', desc: '起落架' },
  { key: 'B', desc: '刹车' },
  { key: '空格', desc: '确认ATC指令' },
];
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
        <p class="subtitle">专业飞行训练系统</p>
      </div>

      <button class="start-btn" @click="handleStart">
        <span class="btn-text">开始飞行</span>
        <span class="btn-glow"></span>
      </button>

      <div class="controls-card">
        <h3 class="card-title">操作说明</h3>
        <div class="controls-grid">
          <div v-for="(item, index) in controls" :key="index" class="control-item">
            <span class="key-badge">{{ item.key }}</span>
            <span class="control-desc">{{ item.desc }}</span>
          </div>
        </div>
      </div>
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
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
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
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(calc(100vw + 800px));
  }
}

@keyframes drift2 {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(calc(100vw + 700px));
  }
}

.menu-content {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3rem;
  padding: 2rem;
}

.title-section {
  text-align: center;
}

.main-title {
  font-size: clamp(3rem, 8vw, 6rem);
  font-weight: 900;
  letter-spacing: 0.15em;
  margin: 0;
  background: linear-gradient(180deg, #e8f4ff 0%, #87ceeb 25%, #4a90d9 50%, #2563eb 75%, #1e40af 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow:
    0 0 40px rgba(56, 189, 248, 0.4),
    0 0 80px rgba(56, 189, 248, 0.2),
    0 0 120px rgba(37, 99, 235, 0.15);
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.5));
  animation: titleGlow 3s ease-in-out infinite alternate;
}

@keyframes titleGlow {
  from {
    text-shadow:
      0 0 40px rgba(56, 189, 248, 0.4),
      0 0 80px rgba(56, 189, 248, 0.2),
      0 0 120px rgba(37, 99, 235, 0.15);
  }
  to {
    text-shadow:
      0 0 60px rgba(56, 189, 248, 0.6),
      0 0 100px rgba(56, 189, 248, 0.35),
      0 0 150px rgba(37, 99, 235, 0.25);
  }
}

.subtitle {
  font-size: clamp(1rem, 2vw, 1.5rem);
  color: #94a3b8;
  letter-spacing: 0.3em;
  margin-top: 0.75rem;
  font-weight: 300;
}

.start-btn {
  position: relative;
  padding: 1.25rem 4rem;
  font-size: 1.5rem;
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
  box-shadow:
    0 0 20px rgba(56, 189, 248, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  text-transform: uppercase;
}

.start-btn::before {
  content: '';
  position: absolute;
  inset: 2px;
  background: linear-gradient(180deg, rgba(30, 58, 138, 0.4) 0%, rgba(15, 23, 42, 0.6) 100%);
  border-radius: 2px;
  z-index: -1;
}

.start-btn:hover {
  transform: scale(1.08);
  box-shadow:
    0 0 40px rgba(56, 189, 248, 0.5),
    0 0 80px rgba(37, 99, 235, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  border-image: linear-gradient(180deg, #93c5fd, #3b82f6, #93c5fd) 1;
}

.start-btn:active {
  transform: scale(1.02);
}

.btn-glow {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(147, 197, 253, 0.3), transparent);
  transition: left 0.6s ease;
}

.start-btn:hover .btn-glow {
  left: 100%;
}

.btn-text {
  position: relative;
  z-index: 1;
}

.controls-card {
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.85) 0%, rgba(30, 58, 138, 0.3) 100%);
  border: 1px solid rgba(96, 165, 250, 0.3);
  border-radius: 8px;
  padding: 1.75rem 2.5rem;
  backdrop-filter: blur(10px);
  box-shadow:
    0 4px 30px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  max-width: 600px;
  width: 100%;
}

.card-title {
  font-size: 1.1rem;
  color: #93c5fd;
  text-align: center;
  margin: 0 0 1.25rem 0;
  letter-spacing: 0.25em;
  font-weight: 500;
  border-bottom: 1px solid rgba(96, 165, 250, 0.2);
  padding-bottom: 0.75rem;
}

.controls-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem 1.5rem;
}

@media (max-width: 640px) {
  .controls-grid {
    grid-template-columns: 1fr;
  }
}

.control-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.key-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 70px;
  padding: 0.25rem 0.6rem;
  background: linear-gradient(180deg, #1e3a8a 0%, #0f172a 100%);
  border: 1px solid rgba(96, 165, 250, 0.5);
  border-radius: 4px;
  color: #bfdbfe;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 0.8rem;
  font-weight: 600;
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.control-desc {
  color: #cbd5e1;
  font-size: 0.9rem;
}
</style>
