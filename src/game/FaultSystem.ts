import type { FaultType, FaultSeverity, SystemFault, AircraftSystemsState, AircraftSpec } from './types'
import { getAircraftById } from './AircraftDatabase'

export interface FaultTrigger {
  faultId: string
  type: FaultType
  engineNumber?: number
  triggerCondition: (state: TriggerContext) => boolean
  probabilityPerHour: number
}

export interface TriggerContext {
  altitude: number
  airspeed: number
  mach: number
  phase: string
  elapsedTime: number
  weatherId: string
  fuelLevel: number
  gForce: number
  aoa: number
}

export const FAULT_TEMPLATES: Record<FaultType, Omit<SystemFault, 'id' | 'active' | 'timeTriggered'>> = {
  engine_failure: {
    type: 'engine_failure',
    name: '发动机失效',
    description: '发动机突然失去推力，需要立即执行单发程序',
    severity: 'critical',
    affectedSystems: ['thrust'],
    procedures: [
      '识别失效发动机，保持飞机控制',
      '执行记忆项目：推力手柄-最大连续，油门手柄-飞行慢车',
      '关闭失效发动机燃油阀',
      '检查并确认失效',
      '宣布紧急状态，改航最近机场',
    ],
  },
  fuel_leak: {
    type: 'fuel_leak',
    name: '燃油泄漏',
    description: '检测到燃油系统泄漏，燃油消耗异常增加',
    severity: 'major',
    affectedSystems: ['fuel'],
    procedures: [
      '关闭受影响燃油箱泵',
      '交叉供油，平衡燃油',
      '减少动力以降低燃油消耗',
      '改航最近合适机场',
    ],
  },
  hydraulic_leak: {
    type: 'hydraulic_leak',
    name: '液压泄漏',
    description: '液压系统压力下降，飞行控制系统可能受影响',
    severity: 'major',
    affectedSystems: ['hydraulic', 'flight_controls'],
    procedures: [
      '降低速度以减轻操纵力需求',
      '切换到备用液压系统',
      '限制大过载机动',
      '优先降落最近机场',
    ],
  },
  electrical_failure: {
    type: 'electrical_failure',
    name: '电气故障',
    description: '主电源失效，飞行仪表可能部分失灵',
    severity: 'major',
    affectedSystems: ['electrical', 'instruments'],
    procedures: [
      '切换到备用电源/电池',
      '使用备用仪表飞行',
      '关闭非必要电气设备',
      '最近机场降落',
    ],
  },
  pitot_blockage: {
    type: 'pitot_blockage',
    name: '皮托管堵塞',
    description: '空速管堵塞，空速指示器读数异常',
    severity: 'minor',
    affectedSystems: ['airspeed_indicator'],
    procedures: [
      '打开皮托管加热',
      '参考备用空速或GPS地速',
      '保持姿态和功率，按俯仰配平飞行',
    ],
  },
  static_blockage: {
    type: 'static_blockage',
    name: '静压孔堵塞',
    description: '静压源堵塞，高度表和垂直速度表异常',
    severity: 'minor',
    affectedSystems: ['altimeter', 'vsi'],
    procedures: [
      '切换到备用静压源',
      '参考GPS高度',
      '保持已知姿态飞行',
    ],
  },
  gyro_failure: {
    type: 'gyro_failure',
    name: '陀螺仪失效',
    description: '姿态指示器或航向陀螺仪失效',
    severity: 'major',
    affectedSystems: ['attitude_indicator', 'heading_indicator'],
    procedures: [
      '切换到备用姿态指示器',
      '使用备用罗盘',
      '目视参考地平线飞行（如VMC）',
      '避免大姿态变化',
    ],
  },
  flap_failure: {
    type: 'flap_failure',
    name: '襟翼故障',
    description: '襟翼无法正常伸出或收回',
    severity: 'major',
    affectedSystems: ['flaps'],
    procedures: [
      '不要强行操作襟翼',
      '按当前襟翼位置调整进近速度',
      '增加进近速度 5-10节',
      '更长的着陆滑跑距离',
    ],
  },
  gear_failure: {
    type: 'gear_failure',
    name: '起落架故障',
    description: '起落架无法锁定放下或收回',
    severity: 'critical',
    affectedSystems: ['gear'],
    procedures: [
      '尝试备用放下程序',
      '重力放轮',
      '宣布紧急状态',
      '准备无起落架着陆',
    ],
  },
  brake_failure: {
    type: 'brake_failure',
    name: '刹车失效',
    description: '机轮刹车系统部分或全部失效',
    severity: 'major',
    affectedSystems: ['brakes'],
    procedures: [
      '使用反推（如有）',
      '使用阻力板/减速板',
      '选择更长跑道',
      '准备提前关闭跑道',
    ],
  },
  bird_strike: {
    type: 'bird_strike',
    name: '鸟击',
    description: '飞机遭到鸟击，可能造成多发损伤',
    severity: 'major',
    affectedSystems: ['engines', 'windshield', 'flight_controls'],
    procedures: [
      '评估损伤情况',
      '检查所有仪表和系统',
      '必要时关闭受损发动机',
      '最近机场降落',
    ],
  },
  fire_warning: {
    type: 'fire_warning',
    name: '火警警告',
    description: '发动机或APU火警警告触发',
    severity: 'catastrophic',
    engineNumber: 1,
    affectedSystems: ['engines'],
    procedures: [
      '关闭受影响发动机',
      '释放灭火剂（一次和二次）',
      '切断燃油和液压',
      '立即紧急下降并降落',
    ],
  },
}

export class FaultSystem {
  private aircraftId: string
  private aircraftSpec: AircraftSpec
  private faults: Map<string, SystemFault> = new Map()
  private systemsState: AircraftSystemsState
  private elapsedTime: number = 0
  private triggers: FaultTrigger[] = []
  private lastTriggerCheck: number = 0
  private onFaultCallback?: (fault: SystemFault) => void

  constructor(aircraftId: string) {
    this.aircraftId = aircraftId
    const spec = getAircraftById(aircraftId)
    if (!spec) throw new Error(`Aircraft ${aircraftId} not found`)
    this.aircraftSpec = spec
    this.systemsState = this.createInitialSystemsState()
    this.initDefaultTriggers()
  }

  private createInitialSystemsState(): AircraftSystemsState {
    const engineCount = this.aircraftSpec.engineCount
    const maxFuel = this.aircraftSpec.maxFuel
    return {
      engines: {
        n1: new Array(engineCount).fill(0),
        egt: new Array(engineCount).fill(25),
        fuelFlow: new Array(engineCount).fill(0),
        oilPressure: new Array(engineCount).fill(60),
        oilTemp: new Array(engineCount).fill(50),
        thrust: new Array(engineCount).fill(1),
        failed: new Array(engineCount).fill(false),
        onFire: new Array(engineCount).fill(false),
      },
      fuel: {
        total: maxFuel,
        leftWing: maxFuel * 0.4,
        rightWing: maxFuel * 0.4,
        center: maxFuel * 0.2,
        consumptionRate: 0,
        imbalance: 0,
      },
      hydraulic: {
        pressure: 3000,
        level: 1.0,
        leaking: false,
      },
      electrical: {
        voltage: 28,
        generatorsOnline: new Array(engineCount).fill(true),
        failed: false,
      },
      instruments: {
        airspeedOperational: true,
        altimeterOperational: true,
        attitudeOperational: true,
        headingOperational: true,
        vsiOperational: true,
        ilsOperational: true,
      },
      flightControls: {
        elevatorOperational: true,
        aileronOperational: true,
        rudderOperational: true,
        flapsOperational: true,
        gearOperational: true,
        brakesOperational: true,
      },
      icing: {
        wingLevel: 0,
        engineLevel: 0,
        windshieldLevel: 0,
      },
      warnings: {
        masterWarning: false,
        masterCaution: false,
        stallWarning: false,
        gpwsWarning: null,
      },
    }
  }

  private initDefaultTriggers() {
    this.triggers = [
      {
        faultId: 'eng_fail_cruise',
        type: 'engine_failure',
        engineNumber: 0,
        triggerCondition: (ctx) => ctx.altitude > 6000 && ctx.phase === 'cruise',
        probabilityPerHour: 0.002,
      },
      {
        faultId: 'bird_strike_takeoff',
        type: 'bird_strike',
        triggerCondition: (ctx) => ctx.altitude < 3000 && (ctx.phase === 'takeoff' || ctx.phase === 'climb'),
        probabilityPerHour: 0.01,
      },
      {
        faultId: 'fuel_leak_long',
        type: 'fuel_leak',
        triggerCondition: (ctx) => ctx.elapsedTime > 1800 && ctx.fuelLevel < 0.6,
        probabilityPerHour: 0.005,
      },
      {
        faultId: 'hydraulic_g',
        type: 'hydraulic_leak',
        triggerCondition: (ctx) => ctx.gForce > 4 || ctx.aoa > 12,
        probabilityPerHour: 0.003,
      },
      {
        faultId: 'pitot_icing',
        type: 'pitot_blockage',
        triggerCondition: (ctx) => (ctx.weatherId === 'icing' || ctx.weatherId === 'fog') && ctx.altitude > 2000,
        probabilityPerHour: 0.01,
      },
      {
        faultId: 'static_icing',
        type: 'static_blockage',
        triggerCondition: (ctx) => (ctx.weatherId === 'icing') && ctx.altitude > 2000,
        probabilityPerHour: 0.008,
      },
      {
        faultId: 'electrical_storm',
        type: 'electrical_failure',
        triggerCondition: (ctx) => ctx.weatherId === 'storm',
        probabilityPerHour: 0.02,
      },
      {
        faultId: 'gyro_turb',
        type: 'gyro_failure',
        triggerCondition: (ctx) => ctx.weatherId === 'clear_air_turbulence' && ctx.altitude > 8000,
        probabilityPerHour: 0.005,
      },
      {
        faultId: 'fire_warning',
        type: 'fire_warning',
        engineNumber: 0,
        triggerCondition: (ctx) => ctx.mach > 0.9 && ctx.altitude > 10000,
        probabilityPerHour: 0.001,
      },
    ]
  }

  setOnFaultCallback(callback: (fault: SystemFault) => void) {
    this.onFaultCallback = callback
  }

  addManualFault(type: FaultType, engineNumber?: number): SystemFault {
    const id = `manual_${type}_${Date.now()}`
    const template = FAULT_TEMPLATES[type]
    const fault: SystemFault = {
      ...template,
      id,
      engineNumber,
      active: true,
      timeTriggered: this.elapsedTime,
    }
    this.faults.set(id, fault)
    this.applyFaultEffects(fault)
    if (this.onFaultCallback) this.onFaultCallback(fault)
    return fault
  }

  deactivateFault(id: string): boolean {
    const fault = this.faults.get(id)
    if (!fault) return false
    fault.active = false
    this.removeFaultEffects(fault)
    return true
  }

  private applyFaultEffects(fault: SystemFault) {
    switch (fault.type) {
      case 'engine_failure':
        const eidx = fault.engineNumber || 0
        this.systemsState.engines.failed[eidx] = true
        this.systemsState.engines.thrust[eidx] = 0
        this.systemsState.engines.n1[eidx] = 0
        this.systemsState.engines.egt[eidx] = Math.max(50, this.systemsState.egt?.[eidx] || 50)
        this.systemsState.warnings.masterWarning = true
        break
      case 'fire_warning':
        const fireIdx = fault.engineNumber || 0
        this.systemsState.engines.onFire[fireIdx] = true
        this.systemsState.warnings.masterWarning = true
        this.systemsState.warnings.masterCaution = true
        break
      case 'fuel_leak':
        this.systemsState.fuel.consumptionRate *= 2
        this.systemsState.warnings.masterCaution = true
        break
      case 'hydraulic_leak':
        this.systemsState.hydraulic.leaking = true
        this.systemsState.flightControls.elevatorOperational = Math.random() > 0.3
        this.systemsState.warnings.masterCaution = true
        break
      case 'electrical_failure':
        this.systemsState.electrical.failed = true
        this.systemsState.electrical.voltage = 24
        this.systemsState.instruments.attitudeOperational = Math.random() > 0.4
        this.systemsState.instruments.headingOperational = Math.random() > 0.4
        this.systemsState.warnings.masterWarning = true
        break
      case 'pitot_blockage':
        this.systemsState.instruments.airspeedOperational = false
        break
      case 'static_blockage':
        this.systemsState.instruments.altimeterOperational = false
        this.systemsState.instruments.vsiOperational = false
        break
      case 'gyro_failure':
        this.systemsState.instruments.attitudeOperational = false
        this.systemsState.instruments.headingOperational = false
        this.systemsState.warnings.masterCaution = true
        break
      case 'flap_failure':
        this.systemsState.flightControls.flapsOperational = false
        break
      case 'gear_failure':
        this.systemsState.flightControls.gearOperational = false
        break
      case 'brake_failure':
        this.systemsState.flightControls.brakesOperational = false
        break
      case 'bird_strike':
        if (Math.random() < 0.5) {
          const bi = Math.floor(Math.random() * this.aircraftSpec.engineCount)
          this.systemsState.engines.failed[bi] = true
          this.systemsState.engines.thrust[bi] = 0
        }
        this.systemsState.warnings.masterWarning = true
        break
    }
  }

  private removeFaultEffects(fault: SystemFault) {
    // 某些故障效果可能永久存在或需要人工干预恢复
    switch (fault.type) {
      case 'fuel_leak':
        this.systemsState.fuel.consumptionRate /= 2
        break
      case 'hydraulic_leak':
        this.systemsState.hydraulic.leaking = false
        break
      case 'electrical_failure':
        this.systemsState.electrical.failed = false
        break
      case 'flap_failure':
        this.systemsState.flightControls.flapsOperational = true
        break
      case 'gear_failure':
        this.systemsState.flightControls.gearOperational = true
        break
      case 'brake_failure':
        this.systemsState.flightControls.brakesOperational = true
        break
    }
  }

  update(
    dt: number,
    context: TriggerContext,
    weatherId: string,
    throttle: number
  ): { systems: AircraftSystemsState; triggeredFaults: SystemFault[] } {
    this.elapsedTime += dt
    const ctxWithWeather = { ...context, weatherId }
    const triggeredFaults: SystemFault[] = []

    // 每10秒检查一次随机故障触发
    if (this.elapsedTime - this.lastTriggerCheck > 10) {
      this.lastTriggerCheck = this.elapsedTime
      for (const trigger of this.triggers) {
        if (trigger.triggerCondition(ctxWithWeather)) {
          const prob = trigger.probabilityPerHour * (10 / 3600)
          if (Math.random() < prob) {
            const template = FAULT_TEMPLATES[trigger.type]
            const fault: SystemFault = {
              ...template,
              id: `${trigger.faultId}_${Date.now()}`,
              engineNumber: trigger.engineNumber,
              active: true,
              timeTriggered: this.elapsedTime,
            }
            if (!this.faults.has(fault.id)) {
              this.faults.set(fault.id, fault)
              this.applyFaultEffects(fault)
              triggeredFaults.push(fault)
              if (this.onFaultCallback) this.onFaultCallback(fault)
            }
          }
        }
      }
    }

    // 更新发动机和系统状态
    this.updateEngineState(dt, throttle)
    this.updateFuelState(dt, throttle)
    this.updateHydraulicState(dt)
    this.updateElectricalState(dt)
    this.updateWarnings(ctxWithWeather)

    return {
      systems: this.systemsState,
      triggeredFaults,
    }
  }

  private updateEngineState(dt: number, throttle: number) {
    const spec = this.aircraftSpec
    for (let i = 0; i < spec.engineCount; i++) {
      if (this.systemsState.engines.failed[i]) {
        this.systemsState.engines.n1[i] = Math.max(0, this.systemsState.engines.n1[i] - dt * 5)
        this.systemsState.engines.egt[i] = Math.max(25, this.systemsState.engines.egt[i] - dt * 3)
        continue
      }
      const targetN1 = throttle * 100
      const spoolRate = targetN1 > this.systemsState.engines.n1[i] ? 8 : 12
      this.systemsState.engines.n1[i] += (targetN1 - this.systemsState.engines.n1[i]) * Math.min(1, dt * spoolRate / 100)
      this.systemsState.engines.egt[i] = 200 + this.systemsState.engines.n1[i] * 4 + Math.sin(this.elapsedTime * 10 + i) * 5
      this.systemsState.engines.fuelFlow[i] = this.systemsState.engines.n1[i] * (spec.maxThrustPerEngine / 100000)
      this.systemsState.engines.oilPressure[i] = 50 + this.systemsState.engines.n1[i] * 0.3 + Math.sin(this.elapsedTime * 7 + i) * 2
      this.systemsState.engines.oilTemp[i] = 45 + this.systemsState.engines.n1[i] * 0.4 + Math.cos(this.elapsedTime * 5 + i) * 2
    }
  }

  private updateFuelState(dt: number, throttle: number) {
    const totalFuelFlow = this.systemsState.engines.fuelFlow.reduce((a, b) => a + b, 0) * 0.001
    this.systemsState.fuel.consumptionRate = totalFuelFlow * 3600
    const consumption = totalFuelFlow * dt
    this.systemsState.fuel.leftWing = Math.max(0, this.systemsState.fuel.leftWing - consumption * 0.4)
    this.systemsState.fuel.rightWing = Math.max(0, this.systemsState.fuel.rightWing - consumption * 0.4)
    this.systemsState.fuel.center = Math.max(0, this.systemsState.fuel.center - consumption * 0.2)
    this.systemsState.fuel.total = this.systemsState.fuel.leftWing + this.systemsState.fuel.rightWing + this.systemsState.fuel.center
    this.systemsState.fuel.imbalance = Math.abs(this.systemsState.fuel.leftWing - this.systemsState.fuel.rightWing)
  }

  private updateHydraulicState(dt: number) {
    if (this.systemsState.hydraulic.leaking) {
      this.systemsState.hydraulic.level = Math.max(0.05, this.systemsState.hydraulic.level - dt * 0.001)
      this.systemsState.hydraulic.pressure = 3000 * this.systemsState.hydraulic.level
    } else {
      this.systemsState.hydraulic.level = Math.min(1, this.systemsState.hydraulic.level + dt * 0.002)
      this.systemsState.hydraulic.pressure = 2900 + Math.sin(this.elapsedTime * 0.5) * 50
    }
  }

  private updateElectricalState(dt: number) {
    if (this.systemsState.electrical.failed) {
      this.systemsState.electrical.voltage = Math.max(20, this.systemsState.electrical.voltage - dt * 0.01)
    } else {
      this.systemsState.electrical.voltage = 28 + Math.sin(this.elapsedTime * 0.3) * 0.5
    }
  }

  private updateWarnings(ctx: TriggerContext) {
    // 失速警告
    this.systemsState.warnings.stallWarning = ctx.aoa > 14

    // GPWS 警告
    if (ctx.altitude < 500 && ctx.phase !== 'landing' && ctx.phase !== 'taxi') {
      if (ctx.altitude < 100) {
        this.systemsState.warnings.gpwsWarning = 'PULL UP'
      } else if (ctx.altitude < 250) {
        this.systemsState.warnings.gpwsWarning = 'TERRAIN AHEAD'
      } else {
        this.systemsState.warnings.gpwsWarning = 'MINIMUMS'
      }
    } else {
      this.systemsState.warnings.gpwsWarning = null
    }

    // 警告灯复位逻辑
    const activeFaults = this.getActiveFaults()
    if (activeFaults.length === 0) {
      this.systemsState.warnings.masterWarning = false
      this.systemsState.warnings.masterCaution = false
    }
  }

  updateIcing(dt: number, icingSeverity: string, altitude: number, temperature: number) {
    const icingCondition = temperature < 2 && temperature > -20 && icingSeverity !== 'none'
    const severityMap: Record<string, number> = { 'light': 0.001, 'moderate': 0.003, 'severe': 0.008 }
    const rate = icingCondition ? (severityMap[icingSeverity] || 0) : -0.0005

    this.systemsState.icing.wingLevel = Math.max(0, Math.min(1, this.systemsState.icing.wingLevel + rate * dt))
    this.systemsState.icing.engineLevel = Math.max(0, Math.min(1, this.systemsState.icing.engineLevel + rate * 0.7 * dt))
    this.systemsState.icing.windshieldLevel = Math.max(0, Math.min(1, this.systemsState.icing.windshieldLevel + rate * 0.5 * dt))
  }

  getSystemsState(): AircraftSystemsState {
    return this.systemsState
  }

  getActiveFaults(): SystemFault[] {
    return Array.from(this.faults.values()).filter(f => f.active)
  }

  getAllFaults(): SystemFault[] {
    return Array.from(this.faults.values())
  }

  getElapsedTime(): number {
    return this.elapsedTime
  }

  reset() {
    this.systemsState = this.createInitialSystemsState()
    this.faults.clear()
    this.elapsedTime = 0
    this.lastTriggerCheck = 0
  }
}
