import type { TrainingMission, TrainingPhase, FlightState, AircraftSystemsState, TrainingContext, ObjectiveStatus, PilotLicense, PilotProfile } from './types'

export const TRAINING_MISSIONS: Record<string, TrainingMission> = {
  intro_flight: {
    id: 'intro_flight',
    name: '飞行入门：熟悉驾驶舱',
    phase: 'pre_solo',
    description: '了解基本仪表和控制装置，熟悉驾驶舱环境。在停机坪学习基本操作。',
    objectives: [
      {
        id: 'obj_1',
        name: '检查所有仪表正常',
        description: '确认空速表、高度表、姿态指示器、航向指示器和垂直速度表均正常工作',
        criteria: (_s, sys, _ctx) => {
          return (sys.instruments.airspeedOperational && sys.instruments.altimeterOperational && sys.instruments.attitudeOperational) ? 'completed' : 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['观察驾驶舱内的五块主要仪表', '确认指针读数正常'],
      },
      {
        id: 'obj_2',
        name: '正确设置油门和襟翼',
        description: '将油门设置在10%以下，襟翼设置在起飞位置',
        criteria: (state, _sys, _ctx) => {
          if (state.throttle < 0.15 && state.flaps >= 1) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['按 W/S 键控制油门', '按 F 键切换襟翼档位'],
      },
      {
        id: 'obj_3',
        name: '使用驾驶杆控制俯仰和横滚',
        description: '移动鼠标控制驾驶杆，将俯仰保持在±10°之间，横滚保持在±5°之间',
        criteria: (state, _sys, ctx) => {
          const pitchOk = Math.abs(state.pitch) < 10
          const rollOk = Math.abs(state.roll) < 5
          if (ctx.elapsedTime > 30 && pitchOk && rollOk) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['移动鼠标控制驾驶杆', '注意姿态指示器的显示'],
      },
    ],
    requiredScore: 250,
    maxScore: 300,
    duration: 10,
    recommended: ['cessna172'],
    reward: { hours: 0.5 },
  },

  taxi_takeoff: {
    id: 'taxi_takeoff',
    name: '滑行与起飞',
    phase: 'pre_solo',
    description: '从停机坪滑行至跑道，然后完成起飞并爬升至1000英尺。',
    objectives: [
      {
        id: 'obj_1',
        name: '平稳滑行至跑道',
        description: '使用方向舵和刹车控制飞机，以不超过20节的地速滑行至跑道入口',
        criteria: (_s, _sys, ctx) => {
          if (ctx.checkpoints.includes('runway_entry')) return 'completed'
          if (ctx.airspeed > 30 && ctx.altitude < 50) return 'failed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['使用 A/D 键控制方向舵', '按 B 键使用刹车减速'],
      },
      {
        id: 'obj_2',
        name: '达到起飞速度 VR',
        description: '加油门加速至起飞速度，保持跑道中心线',
        criteria: (state, _sys, ctx) => {
          if (ctx.airspeed >= 55) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['按 W 键将油门推至满', '保持方向舵居中以对齐跑道'],
      },
      {
        id: 'obj_3',
        name: '成功离地并建立爬升姿态',
        description: '在 VR 速度时拉杆起飞，保持最佳爬升速度 Vy (约75节)',
        criteria: (_s, _sys, ctx) => {
          if (ctx.checkpoints.includes('liftoff')) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['达到VR速度后轻轻拉杆', '保持约10-15°的仰角'],
      },
      {
        id: 'obj_4',
        name: '爬升至1000英尺AGL',
        description: '保持最佳爬升速度，爬升至1000英尺离地高度',
        criteria: (_s, _sys, ctx) => {
          if (ctx.checkpoints.includes('climb_1000')) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['监控垂直速度指示器', '保持姿态稳定'],
      },
    ],
    requiredScore: 350,
    maxScore: 400,
    duration: 15,
    recommended: ['cessna172'],
    reward: { hours: 1.0 },
  },

  slow_flight_stalls: {
    id: 'slow_flight_stalls',
    name: '慢飞与失速恢复',
    phase: 'solo',
    description: '学习识别失速警告并正确执行失速恢复程序。掌握低速飞行特性。',
    objectives: [
      {
        id: 'obj_1',
        name: '建立慢飞状态',
        description: '减速至失速速度以上10节，保持高度和航向',
        criteria: (state, _sys, ctx) => {
          const altOk = Math.abs(ctx.altitude - 3000) < 200
          const speedOk = ctx.airspeed < 70 && ctx.airspeed > 55
          if (altOk && speedOk && ctx.elapsedTime > 10) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['减小油门并柔和拉杆', '监控失速警告喇叭'],
      },
      {
        id: 'obj_2',
        name: '识别失速警告',
        description: '在失速警告触发时保持飞机控制',
        criteria: (_s, sys, _ctx) => {
          if (sys.warnings.stallWarning) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['继续减小速度直到失速警告响起', '注意攻角指示'],
      },
      {
        id: 'obj_3',
        name: '正确执行失速恢复',
        description: '推杆减小攻角，加满油门，在高度损失小于200英尺前恢复',
        criteria: (_state, _sys, ctx) => {
          if (ctx.airspeed > 80 && ctx.altitude > 2800) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['立即推杆减小攻角', '同时加满油门'],
      },
      {
        id: 'obj_4',
        name: '转向失速恢复',
        description: '在转弯中进入失速，然后正确恢复',
        criteria: (state, sys, ctx) => {
          const turning = Math.abs(state.roll) > 20
          const recovered = ctx.airspeed > 80 && Math.abs(state.roll) < 10
          if (turning && sys.warnings.stallWarning && recovered && ctx.elapsedTime > 60) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['在转弯中减速', '先改平机翼再恢复速度'],
      },
    ],
    requiredScore: 350,
    maxScore: 400,
    duration: 25,
    recommended: ['cessna172'],
    reward: { hours: 1.5 },
  },

  steep_turns: {
    id: 'steep_turns',
    name: '大坡度转弯',
    phase: 'solo',
    description: '学习45°坡度转弯，保持高度和速度稳定。',
    objectives: [
      {
        id: 'obj_1',
        name: '建立巡航高度和速度',
        description: '爬升到3000英尺，保持100节巡航速度',
        criteria: (_s, _sys, ctx) => {
          const altOk = Math.abs(ctx.altitude - 3000) < 100
          const speedOk = Math.abs(ctx.airspeed - 100) < 10
          if (altOk && speedOk) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['使用姿态指示器保持平直飞行', '精细调整油门'],
      },
      {
        id: 'obj_2',
        name: '完成360° 45°左转弯',
        description: '以45°坡度完成完整的360度左转弯，高度变化小于100英尺',
        criteria: (state, _sys, ctx) => {
          const steepEnough = Math.abs(state.roll) > 35
          if (steepEnough && ctx.elapsedTime > 60 && Math.abs(ctx.altitude - 3000) < 150) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['柔和地进入转弯', '保持必要的向后杆力维持高度'],
      },
      {
        id: 'obj_3',
        name: '完成360° 45°右转弯',
        description: '以45°坡度完成完整的360度右转弯',
        criteria: (state, _sys, ctx) => {
          const steepEnough = Math.abs(state.roll) > 35
          if (steepEnough && ctx.elapsedTime > 120 && Math.abs(ctx.altitude - 3000) < 200) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['注意左右转弯的差异', '目视检查转弯区域是否清空'],
      },
      {
        id: 'obj_4',
        name: '退出转弯保持平直',
        description: '从转弯中平滑退出，恢复平直巡航飞行',
        criteria: (state, _sys, ctx) => {
          const wingsLevel = Math.abs(state.roll) < 5
          const pitchOk = Math.abs(state.pitch) < 5
          if (wingsLevel && pitchOk && Math.abs(ctx.airspeed - 100) < 15) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['提前20-30°开始改出', '保持高度和速度'],
      },
    ],
    requiredScore: 350,
    maxScore: 400,
    duration: 20,
    recommended: ['cessna172'],
    reward: { hours: 1.0, rating: 'steep_turns' },
  },

  ils_approach: {
    id: 'ils_approach',
    name: '仪表进近程序',
    phase: 'instrument_rating',
    description: '执行标准ILS仪表进近程序，从巡航高度下降至决断高度并着陆。',
    objectives: [
      {
        id: 'obj_1',
        name: '建立进近构型',
        description: '设置正确的襟翼、起落架和进近速度',
        criteria: (state, _sys, _ctx) => {
          if (state.gear && state.flaps >= 2) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['在适当的速度下放出襟翼', '低于250节放下起落架'],
      },
      {
        id: 'obj_2',
        name: '截获并保持航向道',
        description: '在航向道1点范围内截获并保持ILS航向道',
        criteria: (state, sys, ctx) => {
          if (!sys.instruments.ilsOperational) return 'completed'
          const headingOk = Math.abs(state.yaw - 180) < 15
          const altOk = ctx.altitude < 3000 && ctx.altitude > 2000
          if (headingOk && altOk && ctx.elapsedTime > 120) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['调谐正确的ILS频率', '使用CDI指示跟踪航向道'],
      },
      {
        id: 'obj_3',
        name: '截获并保持下滑道',
        description: '在下滑道上精确保持，垂直偏差小于1点',
        criteria: (_s, _sys, ctx) => {
          const onApproach = ctx.altitude < 2500
          const descending = ctx.phase === 'approach' || ctx.phase === 'descent'
          if (onApproach && descending) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['使用俯仰姿态保持下滑道', '通过油门调整下降率'],
      },
      {
        id: 'obj_4',
        name: '到达决断高度并着陆',
        description: '在200英尺决断高度建立目视参考，完成平稳着陆',
        criteria: (_s, _sys, ctx) => {
          if (ctx.landings >= 1) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['在DH之前建立目视', '执行正常拉平程序'],
      },
    ],
    requiredScore: 350,
    maxScore: 400,
    duration: 30,
    recommended: ['b737', 'a320', 'cessna172'],
    reward: { hours: 2.0, rating: 'ils_approach' },
  },

  engine_failure_handling: {
    id: 'engine_failure_handling',
    name: '发动机失效处理',
    phase: 'commercial',
    description: '应对飞行中发动机失效，执行紧急程序并安全迫降。',
    objectives: [
      {
        id: 'obj_1',
        name: '保持飞机控制',
        description: '在发动机失效后立即建立最佳滑翔速度',
        criteria: (state, _sys, ctx) => {
          const hasFault = ctx.faults.includes('engine_failure')
          const speedOk = Math.abs(ctx.airspeed - 85) < 15
          if (hasFault && speedOk) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['保持最佳滑翔速度是最重要的', '不要试图返回起飞机场'],
      },
      {
        id: 'obj_2',
        name: '识别失效发动机',
        description: '正确识别并关闭失效发动机，执行检查单',
        criteria: (_s, sys, ctx) => {
          const hasFault = ctx.faults.includes('engine_failure')
          const engineFailed = sys.engines.failed.some(f => f)
          if (hasFault && engineFailed && ctx.elapsedTime > 60) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['观察失效侧的偏航力矩', '执行发动机失效检查单'],
      },
      {
        id: 'obj_3',
        name: '选择迫降区域并飞向',
        description: '选择合适的迫降场地，飞向并保持最佳滑翔',
        criteria: (_s, _sys, ctx) => {
          const timeSinceFault = ctx.elapsedTime > 120
          const losingAltitude = ctx.altitude < 3000
          if (timeSinceFault && losingAltitude) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['考虑风向和高度', '选择长而平整的区域'],
      },
      {
        id: 'obj_4',
        name: '完成迫降着陆',
        description: '以最小速度完成迫降，垂直速度可接受',
        criteria: (_s, _sys, ctx) => {
          if (ctx.landings >= 1) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['保持最佳滑翔直到拉平', '最小化接地垂直速度'],
      },
    ],
    requiredScore: 350,
    maxScore: 400,
    duration: 20,
    recommended: ['cessna172', 'b737', 'a320'],
    reward: { hours: 2.5, rating: 'engine_failure' },
  },

  cross_wind_landing: {
    id: 'cross_wind_landing',
    name: '侧风着陆技术',
    phase: 'commercial',
    description: '在强侧风条件下，使用侧滑或蟹形进近技术完成安全着陆。',
    objectives: [
      {
        id: 'obj_1',
        name: '建立侧风进近',
        description: '识别侧风分量，选择合适的进近技术',
        criteria: (_s, _sys, ctx) => {
          const inApproach = ctx.phase === 'approach'
          const windy = ctx.weatherId === 'crosswind' || ctx.weatherId === 'storm'
          if (inApproach && windy) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['计算侧风分量', '选择侧滑或蟹形进近'],
      },
      {
        id: 'obj_2',
        name: '保持跑道中心线',
        description: '在整个进近过程中保持与跑道中心线对齐',
        criteria: (_s, _sys, ctx) => {
          if (ctx.altitude < 500 && ctx.phase === 'approach') return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['使用副翼抵消侧风', '用方向舵保持机头方向'],
      },
      {
        id: 'obj_3',
        name: '在接地前消除偏流',
        description: '在拉平阶段将飞机机头对准跑道方向',
        criteria: (state, _sys, ctx) => {
          const lowAlt = ctx.altitude < 50
          const aligned = Math.abs(state.yaw - 180) < 10
          if (lowAlt && aligned) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['在接地前蹬舵消掉偏流', '保持机翼水平'],
      },
      {
        id: 'obj_4',
        name: '平稳接地',
        description: '以正确的姿态接地，横向偏差最小',
        criteria: (_s, _sys, ctx) => {
          if (ctx.landings >= 1) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['上风轮先接地', '保持方向舵压力直到停下'],
      },
    ],
    requiredScore: 350,
    maxScore: 400,
    duration: 20,
    recommended: ['cessna172', 'b737'],
    reward: { hours: 2.0, rating: 'crosswind_landing' },
  },

  advanced_jet_handling: {
    id: 'advanced_jet_handling',
    name: '喷气式飞机操作',
    phase: 'jet_type_rating',
    description: '掌握喷气式运输机的操作特性，包括高速特性和动力管理。',
    objectives: [
      {
        id: 'obj_1',
        name: '使用标准起飞推力',
        description: '正确设置起飞推力，监控发动机参数',
        criteria: (_s, sys, ctx) => {
          const highThrust = sys.engines.n1.some(n => n > 80)
          if (highThrust && (ctx.phase === 'takeoff' || ctx.phase === 'taxi')) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['使用减推力起飞可延长发动机寿命', '监控EGT和N1参数'],
      },
      {
        id: 'obj_2',
        name: '爬升至FL350',
        description: '使用标准爬升剖面，爬升至35000英尺巡航高度',
        criteria: (_s, _sys, ctx) => {
          if (ctx.altitude > 34000) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['保持最佳爬升速度250节/10000英尺以下', '在过渡高度调整高度表设定'],
      },
      {
        id: 'obj_3',
        name: '高速巡航操作',
        description: '在M 0.78 - 0.82巡航，保持高度±200英尺',
        criteria: (_s, _sys, ctx) => {
          const altOk = Math.abs(ctx.altitude - 35000) < 300
          const timeOk = ctx.elapsedTime > 600
          if (altOk && timeOk) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['监控马赫数而非指示空速', '使用自动油门保持速度'],
      },
      {
        id: 'obj_4',
        name: '标准下降进近',
        description: '以标准3°下降梯度下降，设置正确的着陆构型',
        criteria: (state, _sys, ctx) => {
          const configured = state.gear && state.flaps >= 3
          const altOk = ctx.altitude < 1000
          if (configured && altOk) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['计算下降顶点(TOD)', '按限制速度放下襟翼'],
      },
      {
        id: 'obj_5',
        name: '自动着陆能力验证',
        description: '以CAT III标准完成稳定进近和着陆',
        criteria: (_s, _sys, ctx) => {
          if (ctx.landings >= 1) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['保持稳定进近参数', '确保拉平高度正确'],
      },
    ],
    requiredScore: 450,
    maxScore: 500,
    duration: 60,
    recommended: ['b737', 'a320'],
    reward: { hours: 5.0, rating: 'jet_type' },
  },

  aerial_combat_basics: {
    id: 'aerial_combat_basics',
    name: '战斗机基础机动',
    phase: 'jet_type_rating',
    description: '掌握战斗机的基本空战机动，包括高过载机动和能量管理。',
    objectives: [
      {
        id: 'obj_1',
        name: '完成最大性能起飞',
        description: '使用军用推力或加力完成短距起飞',
        criteria: (_s, sys, ctx) => {
          const milPower = sys.engines.n1.some(n => n > 90)
          if (milPower && ctx.checkpoints.includes('liftoff')) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['使用最大推力', '注意起飞滑跑距离'],
      },
      {
        id: 'obj_2',
        name: '5G盘旋机动',
        description: '以5G过载完成360°持续转弯，保持能量',
        criteria: (state, _sys, ctx) => {
          const highG = ctx.altitude < 20000 && Math.abs(state.roll) > 45
          if (highG && ctx.elapsedTime > 180) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['注意保持足够的能量', '监控过载指示'],
      },
      {
        id: 'obj_3',
        name: '高速俯冲加速',
        description: '俯冲加速至500节以上，然后安全改出',
        criteria: (_s, _sys, ctx) => {
          const highSpeed = ctx.airspeed > 450
          const recovered = ctx.altitude > 5000
          if (highSpeed && recovered && ctx.elapsedTime > 300) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['注意限制速度Vne', '从俯冲中平滑改出'],
      },
      {
        id: 'obj_4',
        name: '大仰角慢速度通场',
        description: '以高攻角低速通过跑道上空',
        criteria: (state, _sys, ctx) => {
          const highAoA = Math.abs(state.pitch) > 10
          const lowAlt = ctx.altitude < 500
          const slowSpeed = ctx.airspeed < 200
          if (highAoA && lowAlt && slowSpeed) return 'completed'
          return 'in_progress'
        },
        passingScore: 100,
        currentScore: 0,
        status: 'pending',
        hints: ['注意失速警告', '保持足够的推力'],
      },
    ],
    requiredScore: 380,
    maxScore: 400,
    duration: 45,
    recommended: ['f16'],
    reward: { hours: 3.0, rating: 'fighter_basic' },
  },
}

export class TrainingSystem {
  private currentMissionId: string | null = null
  private currentMission: TrainingMission | null = null
  private missionStartTime: number = 0
  private totalScore: number = 0
  private completed: boolean = false
  private passed: boolean = false
  private context: TrainingContext

  constructor() {
    this.context = this.createInitialContext()
  }

  private createInitialContext(): TrainingContext {
    return {
      elapsedTime: 0,
      altitude: 0,
      airspeed: 0,
      heading: 0,
      phase: 'parked',
      checkpoints: [],
      faults: [],
      landings: 0,
      totalFlightTime: 0,
    }
  }

  startMission(missionId: string): boolean {
    const mission = TRAINING_MISSIONS[missionId]
    if (!mission) return false

    this.currentMissionId = missionId
    this.currentMission = JSON.parse(JSON.stringify(mission))
    this.missionStartTime = Date.now()
    this.totalScore = 0
    this.completed = false
    this.passed = false
    this.context = this.createInitialContext()

    for (const obj of this.currentMission.objectives) {
      obj.status = 'pending'
      obj.currentScore = 0
    }

    return true
  }

  update(
    state: FlightState,
    systems: AircraftSystemsState,
    externalCtx: Partial<TrainingContext>
  ): { updatedObjectives: typeof this.currentMission.objectives; completed: boolean; passed: boolean; totalScore: number } {
    if (!this.currentMission) {
      return { updatedObjectives: [], completed: false, passed: false, totalScore: 0 }
    }

    this.context = { ...this.context, ...externalCtx, elapsedTime: (Date.now() - this.missionStartTime) / 1000 }
    this.context.altitude = state.position.y * 3.28084
    this.context.airspeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.y ** 2 + state.velocity.z ** 2) * 1.94384
    this.context.heading = state.yaw

    const updatedObjectives = []

    for (const obj of this.currentMission.objectives) {
      if (obj.status === 'completed') {
        obj.currentScore = obj.passingScore
        continue
      }

      const status = obj.criteria(state, systems, this.context)
      if (status !== obj.status) {
        obj.status = status
        if (status === 'completed') {
          obj.currentScore = obj.passingScore
          this.totalScore += obj.passingScore
        }
      }

      updatedObjectives.push(obj)
    }

    const allCompleted = this.currentMission.objectives.every(o => o.status === 'completed')
    if (allCompleted && !this.completed) {
      this.completed = true
      this.passed = this.totalScore >= this.currentMission.requiredScore
    }

    return {
      updatedObjectives,
      completed: this.completed,
      passed: this.passed,
      totalScore: this.totalScore,
    }
  }

  getMission(): TrainingMission | null {
    return this.currentMission
  }

  getMissionId(): string | null {
    return this.currentMissionId
  }

  getScore(): number {
    return this.totalScore
  }

  isCompleted(): boolean {
    return this.completed
  }

  isPassed(): boolean {
    return this.passed
  }

  getElapsedTime(): number {
    return this.context.elapsedTime
  }

  static getMissionsByPhase(phase: TrainingPhase): TrainingMission[] {
    return Object.values(TRAINING_MISSIONS).filter(m => m.phase === phase)
  }

  static getAllMissions(): TrainingMission[] {
    return Object.values(TRAINING_MISSIONS)
  }

  static getPhaseInfo(): { phase: TrainingPhase; name: string; description: string; minHours: number }[] {
    return [
      { phase: 'pre_solo', name: '放单飞前', description: '学习基本飞行操作和地面程序', minHours: 0 },
      { phase: 'solo', name: '单飞训练', description: '独立飞行，掌握核心机动', minHours: 10 },
      { phase: 'cross_country', name: '转场飞行', description: '长距离导航和飞行计划', minHours: 25 },
      { phase: 'night_rating', name: '夜间飞行', description: '夜间操作和照明程序', minHours: 40 },
      { phase: 'instrument_rating', name: '仪表等级', description: '仅靠仪表飞行', minHours: 50 },
      { phase: 'commercial', name: '商业飞行员', description: '商业运行标准训练', minHours: 150 },
      { phase: 'multi_engine', name: '多发等级', description: '多发飞机操作和发动机失效', minHours: 200 },
      { phase: 'jet_type_rating', name: '喷气式机型', description: '喷气运输机或战斗机操作', minHours: 300 },
    ]
  }

  reset() {
    this.currentMissionId = null
    this.currentMission = null
    this.totalScore = 0
    this.completed = false
    this.passed = false
    this.context = this.createInitialContext()
  }
}

export const DEFAULT_PILOT_PROFILE: PilotProfile = {
  id: 'pilot_001',
  name: '飞行学员',
  totalFlightHours: 0,
  licenses: [],
  ratings: [],
  completedMissions: [],
  totalLandings: 0,
  hoursPerType: {},
}
