import * as THREE from 'three'
import type { Vector3 } from './types'

export interface Attitude {
  pitch: number
  roll: number
  yaw: number
}

export interface WeatherVisualParams {
  fogDensity: number
  visibility: number
  cloudOpacity: number
  sunIntensity: number
  ambientIntensity: number
  skyTint: { r: number; g: number; b: number }
  precipitationIntensity: number
}

export class ThreeScene {
  private container: HTMLElement
  private canvas: HTMLCanvasElement | null = null
  private scene: THREE.Scene | null = null
  private camera: THREE.PerspectiveCamera | null = null
  private renderer: THREE.WebGLRenderer | null = null
  private cockpitGroup: THREE.Group | null = null
  private sunLight: THREE.DirectionalLight | null = null
  private ambientLight: THREE.AmbientLight | null = null
  private cloudMeshes: THREE.Group[] = []
  private precipitationParticles: THREE.Points | null = null
  private baseSkyColor = new THREE.Color(0x87ceeb)
  private baseFogColor = new THREE.Color(0xb0e0e6)

  private disposed = false

  constructor(container: HTMLCanvasElement | HTMLElement) {
    if (container instanceof HTMLCanvasElement) {
      this.canvas = container
      this.container = container.parentElement ?? document.body
    } else {
      this.container = container
    }
  }

  init(): void {
    this.scene = new THREE.Scene()

    const skyTop = new THREE.Color(0x87ceeb)
    const skyBottom = new THREE.Color(0xb0e0e6)
    this.scene.background = skyTop
    this.scene.fog = new THREE.Fog(skyBottom, 500, 5000)

    const aspect = this.container.clientWidth / this.container.clientHeight
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 10000)
    this.camera.position.set(0, 2.5, 5)
    this.camera.lookAt(0, 2.5, 0)

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas ?? undefined,
      antialias: true,
      alpha: false,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    if (!this.canvas) {
      this.canvas = this.renderer.domElement
      this.container.appendChild(this.canvas)
    }

    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.2)
    this.sunLight.position.set(500, 800, 300)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.width = 2048
    this.sunLight.shadow.mapSize.height = 2048
    this.sunLight.shadow.camera.left = -2000
    this.sunLight.shadow.camera.right = 2000
    this.sunLight.shadow.camera.top = 2000
    this.sunLight.shadow.camera.bottom = -2000
    this.sunLight.shadow.camera.near = 0.5
    this.sunLight.shadow.camera.far = 3000
    this.scene.add(this.sunLight)

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
    this.scene.add(this.ambientLight)

    this.createEnvironment()
    this.createCockpit()
  }

  private createEnvironment(): void {
    if (!this.scene) return

    const groundGeo = new THREE.PlaneGeometry(20000, 20000, 64, 64)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x4a7c3a,
      roughness: 1,
      metalness: 0,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = 0
    ground.receiveShadow = true
    this.scene.add(ground)

    const runwayGeo = new THREE.PlaneGeometry(50, 2000)
    const runwayMat = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.9,
      metalness: 0,
    })
    const runway = new THREE.Mesh(runwayGeo, runwayMat)
    runway.rotation.x = -Math.PI / 2
    runway.position.y = 0.01
    runway.receiveShadow = true
    this.scene.add(runway)

    const centerLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    for (let i = -900; i <= 900; i += 60) {
      const dashGeo = new THREE.PlaneGeometry(1, 30)
      const dash = new THREE.Mesh(dashGeo, centerLineMat)
      dash.rotation.x = -Math.PI / 2
      dash.position.set(0, 0.02, i)
      this.scene.add(dash)
    }

    const thresholdMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    for (let end of [-1000, 1000]) {
      for (let i = -20; i <= 20; i += 8) {
        const markGeo = new THREE.PlaneGeometry(2, 15)
        const mark = new THREE.Mesh(markGeo, thresholdMat)
        mark.rotation.x = -Math.PI / 2
        mark.position.set(i, 0.02, end > 0 ? end - 10 : end + 10)
        this.scene.add(mark)
      }
    }

    const mountainPositions: Array<[number, number, number, number]> = [
      [-3000, 0, -2000, 800],
      [-4000, 0, 500, 1000],
      [-3500, 0, 2500, 700],
      [3000, 0, -1500, 900],
      [4000, 0, 800, 1100],
      [3500, 0, 2800, 750],
      [0, 0, -4000, 1200],
      [-1500, 0, -3500, 600],
      [1500, 0, -3800, 650],
    ]
    const mountainMat = new THREE.MeshStandardMaterial({
      color: 0x6b6b6b,
      roughness: 1,
      metalness: 0,
      flatShading: true,
    })
    for (const [x, y, z, h] of mountainPositions) {
      const coneGeo = new THREE.ConeGeometry(h * 0.8, h, 5 + Math.floor(Math.random() * 3))
      const mountain = new THREE.Mesh(coneGeo, mountainMat)
      mountain.position.set(x, y + h / 2, z)
      mountain.rotation.y = Math.random() * Math.PI
      this.scene.add(mountain)
    }

    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
    const cloudPositions: Array<[number, number, number, number]> = [
      [-1000, 600, -1500, 300],
      [1500, 800, -1000, 250],
      [-2000, 500, 500, 350],
      [2000, 700, 1000, 280],
      [0, 900, -2500, 320],
      [-500, 550, 2000, 260],
      [800, 650, -2000, 290],
    ]
    for (const [x, y, z, s] of cloudPositions) {
      const cloudGroup = new THREE.Group()
      const count = 3 + Math.floor(Math.random() * 3)
      for (let i = 0; i < count; i++) {
        const cloudGeo = new THREE.SphereGeometry(s * (0.5 + Math.random() * 0.5), 8, 6)
        const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat.clone())
        cloudMesh.position.set(
          (Math.random() - 0.5) * s,
          (Math.random() - 0.5) * s * 0.3,
          (Math.random() - 0.5) * s
        )
        cloudMesh.scale.set(1 + Math.random(), 0.6 + Math.random() * 0.3, 1 + Math.random())
        cloudGroup.add(cloudMesh)
      }
      cloudGroup.position.set(x, y, z)
      this.scene.add(cloudGroup)
      this.cloudMeshes.push(cloudGroup)
    }

    this.createPrecipitation()
  }

  private createPrecipitation(): void {
    if (!this.scene) return
    const particleCount = 5000
    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(particleCount * 3)
    const velocities = new Float32Array(particleCount)
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4000
      positions[i * 3 + 1] = Math.random() * 2000
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4000
      velocities[i] = 30 + Math.random() * 50
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 1))
    const material = new THREE.PointsMaterial({
      color: 0xaaddff,
      size: 2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    this.precipitationParticles = new THREE.Points(geometry, material)
    this.scene.add(this.precipitationParticles)
  }

  updateWeather(params: Partial<WeatherVisualParams>, dt: number = 0.016): void {
    if (!this.scene || !this.sunLight || !this.ambientLight) return

    if (params.fogDensity !== undefined && this.scene.fog instanceof THREE.Fog) {
      const fogFar = Math.max(200, 5000 * (1 - params.fogDensity))
      const fogNear = fogFar * 0.1
      this.scene.fog.near = fogNear
      this.scene.fog.far = fogFar
    }

    if (params.visibility !== undefined && this.scene.fog instanceof THREE.Fog) {
      const fogFar = Math.max(100, params.visibility * 1.5)
      this.scene.fog.near = fogFar * 0.05
      this.scene.fog.far = fogFar
    }

    if (params.skyTint) {
      const tintedSky = this.baseSkyColor.clone().multiply(
        new THREE.Color(params.skyTint.r, params.skyTint.g, params.skyTint.b)
      )
      this.scene.background = tintedSky
      if (this.scene.fog instanceof THREE.Fog) {
        const tintedFog = this.baseFogColor.clone().multiply(
          new THREE.Color(params.skyTint.r, params.skyTint.g, params.skyTint.b)
        )
        this.scene.fog.color = tintedFog
      }
    }

    if (params.sunIntensity !== undefined) {
      this.sunLight.intensity = params.sunIntensity
    }
    if (params.ambientIntensity !== undefined) {
      this.ambientLight.intensity = params.ambientIntensity
    }

    if (params.cloudOpacity !== undefined) {
      for (const cloudGroup of this.cloudMeshes) {
        cloudGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
            const mat = obj.material as THREE.MeshBasicMaterial
            mat.opacity = params.cloudOpacity!
          }
        })
      }
    }

    if (params.precipitationIntensity !== undefined && this.precipitationParticles) {
      const mat = this.precipitationParticles.material as THREE.PointsMaterial
      mat.opacity = params.precipitationIntensity * 0.8
      if (params.precipitationIntensity > 0) {
        const pos = this.precipitationParticles.geometry.getAttribute('position') as THREE.BufferAttribute
        const vel = this.precipitationParticles.geometry.getAttribute('velocity') as THREE.BufferAttribute
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - (vel.array[i] as number) * dt
          if (y < 0) y = 2000
          pos.setY(i, y)
        }
        pos.needsUpdate = true
      }
    }
  }

  private createCockpit(): void {
    if (!this.scene) return

    this.cockpitGroup = new THREE.Group()
    this.cockpitGroup.position.set(0, 0, 0)

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.7,
      metalness: 0.3,
      side: THREE.DoubleSide,
    })

    const topPanel = new THREE.Mesh(new THREE.BoxGeometry(4, 0.15, 3.5), frameMat)
    topPanel.position.set(0, 2.8, -0.5)
    this.cockpitGroup.add(topPanel)

    const bottomPanel = new THREE.Mesh(new THREE.BoxGeometry(4, 0.15, 3.5), frameMat)
    bottomPanel.position.set(0, 1.2, -0.5)
    this.cockpitGroup.add(bottomPanel)

    const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 3.5), frameMat)
    leftPanel.position.set(-1.9, 2.0, -0.5)
    this.cockpitGroup.add(leftPanel)

    const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 3.5), frameMat)
    rightPanel.position.set(1.9, 2.0, -0.5)
    this.cockpitGroup.add(rightPanel)

    const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 0.15), frameMat)
    rearPanel.position.set(0, 2.0, 1.2)
    this.cockpitGroup.add(rearPanel)

    const leftFrontPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), frameMat)
    leftFrontPost.position.set(-1.3, 2.0, -2.2)
    this.cockpitGroup.add(leftFrontPost)

    const rightFrontPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), frameMat)
    rightFrontPost.position.set(1.3, 2.0, -2.2)
    this.cockpitGroup.add(rightFrontPost)

    const centerPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.1), frameMat)
    centerPost.position.set(0, 2.0, -2.2)
    this.cockpitGroup.add(centerPost)

    const dashGeo = new THREE.BoxGeometry(3.8, 0.5, 0.8)
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.8,
      metalness: 0.2,
    })
    const dashboard = new THREE.Mesh(dashGeo, dashMat)
    dashboard.position.set(0, 1.6, -1.8)
    dashboard.rotation.x = -0.2
    this.cockpitGroup.add(dashboard)

    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00aa55,
      emissiveIntensity: 0.3,
      roughness: 0.1,
      metalness: 0.5,
    })
    const screenPositions: Array<[number, number, number, number, number]> = [
      [-1.2, 1.7, -1.4, 0.7, 0.35],
      [0, 1.75, -1.35, 0.9, 0.4],
      [1.2, 1.7, -1.4, 0.7, 0.35],
    ]
    for (const [x, y, z, w, h] of screenPositions) {
      const screenGeo = new THREE.PlaneGeometry(w, h)
      const screen = new THREE.Mesh(screenGeo, screenMat)
      screen.position.set(x, y, z)
      screen.rotation.x = -0.2
      this.cockpitGroup.add(screen)
    }

    const stickBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.15, 0.3, 16),
      frameMat
    )
    stickBase.position.set(0, 1.0, 0.3)
    this.cockpitGroup.add(stickBase)

    const stickShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.5, metalness: 0.6 })
    )
    stickShaft.position.set(0, 1.4, 0.3)
    this.cockpitGroup.add(stickShaft)

    const stickGrip = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9, metalness: 0.1 })
    )
    stickGrip.position.set(0, 1.75, 0.3)
    stickGrip.scale.set(0.8, 1.2, 0.8)
    this.cockpitGroup.add(stickGrip)

    const throttleBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.2, 0.6),
      frameMat
    )
    throttleBase.position.set(1.0, 1.0, 0.5)
    this.cockpitGroup.add(throttleBase)

    const throttleLever = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.4, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.4, metalness: 0.7 })
    )
    throttleLever.position.set(1.0, 1.3, 0.5)
    this.cockpitGroup.add(throttleLever)

    this.scene.add(this.cockpitGroup)
  }

  update(
    position: Vector3,
    attitude: Attitude,
    weatherParams?: {
      fogDensity?: number
      weatherId?: string
      precipitation?: string
    },
    dt: number = 0.016
  ): void {
    if (!this.camera || !this.cockpitGroup) return

    const pitchRad = (attitude.pitch * Math.PI) / 180
    const rollRad = (attitude.roll * Math.PI) / 180
    const yawRad = (attitude.yaw * Math.PI) / 180

    const cockpitOffset = new THREE.Vector3(0, 2.5, 5)
    const euler = new THREE.Euler(pitchRad, yawRad, -rollRad, 'YXZ')
    cockpitOffset.applyEuler(euler)

    this.camera.position.set(
      position.x + cockpitOffset.x,
      position.y + cockpitOffset.y,
      position.z + cockpitOffset.z
    )

    this.camera.rotation.order = 'YXZ'
    this.camera.rotation.y = yawRad
    this.camera.rotation.x = pitchRad
    this.camera.rotation.z = -rollRad

    this.cockpitGroup.position.set(position.x, position.y, position.z)
    this.cockpitGroup.rotation.order = 'YXZ'
    this.cockpitGroup.rotation.y = yawRad
    this.cockpitGroup.rotation.x = pitchRad
    this.cockpitGroup.rotation.z = -rollRad

    if (weatherParams) {
      const visualParams: Partial<WeatherVisualParams> = {}

      if (weatherParams.fogDensity !== undefined) {
        visualParams.fogDensity = weatherParams.fogDensity
      }

      if (weatherParams.precipitation) {
        const precipMap: Record<string, number> = {
          none: 0,
          light_rain: 0.3,
          heavy_rain: 0.7,
          snow: 0.5,
          hail: 0.4,
        }
        visualParams.precipitationIntensity = precipMap[weatherParams.precipitation] ?? 0
      }

      if (weatherParams.weatherId) {
        const weatherTintMap: Record<string, { sun: number; ambient: number; sky: { r: number; g: number; b: number }; cloud: number }> = {
          clear: { sun: 1.3, ambient: 0.55, sky: { r: 1, g: 1, b: 1 }, cloud: 0.55 },
          light_wind: { sun: 1.1, ambient: 0.5, sky: { r: 1, g: 1, b: 0.98 }, cloud: 0.6 },
          crosswind: { sun: 1.0, ambient: 0.48, sky: { r: 0.98, g: 0.98, b: 1 }, cloud: 0.65 },
          cloudy: { sun: 0.7, ambient: 0.55, sky: { r: 0.85, g: 0.88, b: 0.92 }, cloud: 0.85 },
          rain: { sun: 0.4, ambient: 0.5, sky: { r: 0.65, g: 0.68, b: 0.72 }, cloud: 0.9 },
          fog: { sun: 0.25, ambient: 0.6, sky: { r: 0.75, g: 0.76, b: 0.78 }, cloud: 0.7 },
          icing: { sun: 0.5, ambient: 0.45, sky: { r: 0.8, g: 0.85, b: 0.95 }, cloud: 0.85 },
          clear_air_turbulence: { sun: 1.15, ambient: 0.5, sky: { r: 1, g: 0.98, b: 0.95 }, cloud: 0.5 },
          storm: { sun: 0.2, ambient: 0.4, sky: { r: 0.45, g: 0.45, b: 0.5 }, cloud: 0.95 },
        }
        const tint = weatherTintMap[weatherParams.weatherId] || weatherTintMap.clear
        visualParams.sunIntensity = tint.sun
        visualParams.ambientIntensity = tint.ambient
        visualParams.skyTint = tint.sky
        visualParams.cloudOpacity = tint.cloud
      }

      this.updateWeather(visualParams, dt)
    }
  }

  render(): void {
    if (!this.renderer || !this.scene || !this.camera) return
    this.renderer.render(this.scene, this.camera)
  }

  resize(): void {
    if (!this.camera || !this.renderer) return
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose()
          const material = obj.material
          if (Array.isArray(material)) {
            material.forEach((m) => m.dispose())
          } else if (material) {
            material.dispose()
          }
        }
      })
    }

    if (this.renderer) {
      this.renderer.dispose()
      if (!this.canvas || this.renderer.domElement !== this.canvas) {
        this.renderer.domElement.remove()
      }
    }

    this.scene = null
    this.camera = null
    this.renderer = null
    this.cockpitGroup = null
    this.canvas = null
  }
}
