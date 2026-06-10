import type { WeatherCondition, WindState } from './types'

export const WEATHER_PRESETS: Record<string, WeatherCondition> = {
  clear: {
    id: 'clear',
    name: '晴空万里',
    wind: {
      direction: 270,
      speed: 3,
      gustSpeed: 1,
      turbulenceIntensity: 0.1,
    },
    visibility: 15000,
    ceiling: 12000,
    temperature: 20,
    dewPoint: 5,
    pressure: 1013.25,
    cloudLayers: [
      { altitude: 6000, thickness: 500, coverage: 0.1 },
    ],
    precipitation: 'none',
    icingSeverity: 'none',
    turbulenceSeverity: 'none',
  },

  light_wind: {
    id: 'light_wind',
    name: '微风',
    wind: {
      direction: 180,
      speed: 8,
      gustSpeed: 3,
      turbulenceIntensity: 0.3,
    },
    visibility: 10000,
    ceiling: 8000,
    temperature: 15,
    dewPoint: 8,
    pressure: 1010,
    cloudLayers: [
      { altitude: 4000, thickness: 800, coverage: 0.3 },
      { altitude: 8000, thickness: 600, coverage: 0.2 },
    ],
    precipitation: 'none',
    icingSeverity: 'none',
    turbulenceSeverity: 'light',
  },

  crosswind: {
    id: 'crosswind',
    name: '侧风着陆',
    wind: {
      direction: 90,
      speed: 12,
      gustSpeed: 5,
      turbulenceIntensity: 0.5,
      shearLayerAltitude: 600,
      shearWindDelta: {
        direction: -20,
        speed: 4,
        gustSpeed: 2,
        turbulenceIntensity: 0.6,
      },
    },
    visibility: 8000,
    ceiling: 5000,
    temperature: 12,
    dewPoint: 7,
    pressure: 1008,
    cloudLayers: [
      { altitude: 3000, thickness: 1000, coverage: 0.5 },
    ],
    precipitation: 'none',
    icingSeverity: 'none',
    turbulenceSeverity: 'light',
  },

  cloudy: {
    id: 'cloudy',
    name: '多云',
    wind: {
      direction: 225,
      speed: 10,
      gustSpeed: 4,
      turbulenceIntensity: 0.4,
    },
    visibility: 6000,
    ceiling: 2500,
    temperature: 10,
    dewPoint: 8,
    pressure: 1005,
    cloudLayers: [
      { altitude: 1500, thickness: 1500, coverage: 0.7 },
      { altitude: 5000, thickness: 1000, coverage: 0.5 },
    ],
    precipitation: 'none',
    icingSeverity: 'light',
    turbulenceSeverity: 'moderate',
  },

  rain: {
    id: 'rain',
    name: '中雨',
    wind: {
      direction: 200,
      speed: 15,
      gustSpeed: 7,
      turbulenceIntensity: 0.6,
      shearLayerAltitude: 1000,
      shearWindDelta: {
        direction: 45,
        speed: 8,
        gustSpeed: 3,
        turbulenceIntensity: 0.8,
      },
    },
    visibility: 4000,
    ceiling: 1800,
    temperature: 8,
    dewPoint: 7,
    pressure: 1002,
    cloudLayers: [
      { altitude: 1000, thickness: 2000, coverage: 0.9 },
      { altitude: 6000, thickness: 1500, coverage: 0.7 },
    ],
    precipitation: 'heavy_rain',
    icingSeverity: 'light',
    turbulenceSeverity: 'moderate',
  },

  storm: {
    id: 'storm',
    name: '雷暴',
    wind: {
      direction: 240,
      speed: 25,
      gustSpeed: 15,
      turbulenceIntensity: 1.0,
      shearLayerAltitude: 1500,
      shearWindDelta: {
        direction: 90,
        speed: 15,
        gustSpeed: 8,
        turbulenceIntensity: 1.2,
      },
    },
    visibility: 2000,
    ceiling: 900,
    temperature: 5,
    dewPoint: 5,
    pressure: 995,
    cloudLayers: [
      { altitude: 500, thickness: 3000, coverage: 1.0 },
      { altitude: 7000, thickness: 2500, coverage: 1.0 },
    ],
    precipitation: 'thunderstorm',
    icingSeverity: 'moderate',
    turbulenceSeverity: 'severe',
  },

  fog: {
    id: 'fog',
    name: '大雾',
    wind: {
      direction: 0,
      speed: 2,
      gustSpeed: 0,
      turbulenceIntensity: 0.05,
    },
    visibility: 300,
    ceiling: 200,
    temperature: 4,
    dewPoint: 4,
    pressure: 1018,
    cloudLayers: [
      { altitude: 100, thickness: 500, coverage: 1.0 },
    ],
    precipitation: 'none',
    icingSeverity: 'light',
    turbulenceSeverity: 'none',
  },

  icing: {
    id: 'icing',
    name: '结冰条件',
    wind: {
      direction: 300,
      speed: 8,
      gustSpeed: 3,
      turbulenceIntensity: 0.3,
    },
    visibility: 5000,
    ceiling: 4000,
    temperature: -5,
    dewPoint: -7,
    pressure: 1008,
    cloudLayers: [
      { altitude: 2500, thickness: 2000, coverage: 0.8 },
      { altitude: 7000, thickness: 1500, coverage: 0.6 },
    ],
    precipitation: 'snow',
    icingSeverity: 'severe',
    turbulenceSeverity: 'light',
  },

  clear_air_turbulence: {
    id: 'clear_air_turbulence',
    name: '晴空颠簸',
    wind: {
      direction: 260,
      speed: 18,
      gustSpeed: 8,
      turbulenceIntensity: 0.9,
      shearLayerAltitude: 9000,
      shearWindDelta: {
        direction: -30,
        speed: 12,
        gustSpeed: 6,
        turbulenceIntensity: 1.0,
      },
    },
    visibility: 15000,
    ceiling: 12000,
    temperature: -30,
    dewPoint: -45,
    pressure: 1013,
    cloudLayers: [
      { altitude: 10000, thickness: 800, coverage: 0.1 },
    ],
    precipitation: 'none',
    icingSeverity: 'none',
    turbulenceSeverity: 'extreme',
  },
}

export class WeatherSystem {
  private currentWeather: WeatherCondition
  private transitionProgress: number = 1
  private targetWeather: WeatherCondition | null = null
  private elapsedTime: number = 0

  constructor(initialWeatherId: string = 'clear') {
    const preset = WEATHER_PRESETS[initialWeatherId] || WEATHER_PRESETS.clear
    this.currentWeather = JSON.parse(JSON.stringify(preset))
  }

  setWeather(weatherId: string, transitionTime: number = 60) {
    const preset = WEATHER_PRESETS[weatherId]
    if (!preset) return
    this.targetWeather = JSON.parse(JSON.stringify(preset))
    this.transitionProgress = 0
  }

  update(dt: number): WeatherCondition {
    this.elapsedTime += dt

    if (this.targetWeather && this.transitionProgress < 1) {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt / 60)
      const t = this.easeInOutCubic(this.transitionProgress)
      this.currentWeather = this.interpolateWeather(this.currentWeather, this.targetWeather, t)
    }

    const timeFactor = this.elapsedTime
    const variation = Math.sin(timeFactor * 0.1) * 0.5 + Math.cos(timeFactor * 0.13) * 0.3

    const result: WeatherCondition = {
      ...this.currentWeather,
      wind: {
        ...this.currentWeather.wind,
        direction: this.currentWeather.wind.direction + variation * 5,
        speed: Math.max(0, this.currentWeather.wind.speed + variation * 2),
      },
    }

    return result
  }

  private interpolateWeather(from: WeatherCondition, to: WeatherCondition, t: number): WeatherCondition {
    return {
      id: to.id,
      name: to.name,
      wind: {
        direction: this.interpolateAngle(from.wind.direction, to.wind.direction, t),
        speed: this.lerp(from.wind.speed, to.wind.speed, t),
        gustSpeed: this.lerp(from.wind.gustSpeed, to.wind.gustSpeed, t),
        turbulenceIntensity: this.lerp(from.wind.turbulenceIntensity, to.wind.turbulenceIntensity, t),
        shearLayerAltitude: to.wind.shearLayerAltitude,
        shearWindDelta: to.wind.shearWindDelta ? {
          direction: to.wind.shearWindDelta.direction,
          speed: to.wind.shearWindDelta.speed,
          gustSpeed: to.wind.shearWindDelta.gustSpeed,
          turbulenceIntensity: to.wind.shearWindDelta.turbulenceIntensity,
        } : undefined,
      },
      visibility: this.lerp(from.visibility, to.visibility, t),
      ceiling: this.lerp(from.ceiling, to.ceiling, t),
      temperature: this.lerp(from.temperature, to.temperature, t),
      dewPoint: this.lerp(from.dewPoint, to.dewPoint, t),
      pressure: this.lerp(from.pressure, to.pressure, t),
      cloudLayers: to.cloudLayers,
      precipitation: t > 0.5 ? to.precipitation : from.precipitation,
      icingSeverity: t > 0.7 ? to.icingSeverity : from.icingSeverity,
      turbulenceSeverity: to.turbulenceSeverity,
    }
  }

  private interpolateAngle(a: number, b: number, t: number): number {
    let diff = b - a
    while (diff > 180) diff -= 360
    while (diff < -180) diff += 360
    return a + diff * t
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }

  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }

  getWeather(): WeatherCondition {
    return this.currentWeather
  }

  getFogDensity(): number {
    const w = this.currentWeather
    if (w.visibility >= 10000) return 0
    return Math.min(1, (10000 - w.visibility) / 10000 * 0.85)
  }

  getCloudOpacity(altitude: number): number {
    const w = this.currentWeather
    let opacity = 0
    for (const layer of w.cloudLayers) {
      const layerBottom = layer.altitude - layer.thickness / 2
      const layerTop = layer.altitude + layer.thickness / 2
      if (altitude >= layerBottom && altitude <= layerTop) {
        const center = layer.altitude
        const distFromCenter = Math.abs(altitude - center) / (layer.thickness / 2)
        opacity = Math.max(opacity, layer.coverage * (1 - distFromCenter * 0.5))
      }
    }
    return opacity
  }

  static getWeatherList(): { id: string; name: string; difficulty: string }[] {
    return [
      { id: 'clear', name: '晴空万里', difficulty: '简单' },
      { id: 'light_wind', name: '微风', difficulty: '简单' },
      { id: 'crosswind', name: '侧风着陆', difficulty: '中等' },
      { id: 'cloudy', name: '多云', difficulty: '中等' },
      { id: 'icing', name: '结冰条件', difficulty: '困难' },
      { id: 'rain', name: '中雨', difficulty: '困难' },
      { id: 'fog', name: '大雾', difficulty: '困难' },
      { id: 'clear_air_turbulence', name: '晴空颠簸', difficulty: '专家' },
      { id: 'storm', name: '雷暴', difficulty: '专家' },
    ]
  }
}
