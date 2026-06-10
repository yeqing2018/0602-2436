import type { VirtualAirline, VAirRoute, NetworkUser, NetworkFlightPlan, NetworkMessage, PilotProfile, FlightPlan, Vector3 } from './types'

export const VIRTUAL_AIRLINES: VirtualAirline[] = [
  {
    id: 'cca',
    name: '中国国际航空',
    icao: 'CCA',
    alliance: '星空联盟',
    rank: '见习机长',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'b737', totalHours: 0 },
      { aircraftId: 'a320', totalHours: 0 },
    ],
    routes: [],
  },
  {
    id: 'cxa',
    name: '中国东方航空',
    icao: 'CES',
    alliance: '天合联盟',
    rank: '副驾驶',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'b737', totalHours: 0 },
      { aircraftId: 'a320', totalHours: 0 },
    ],
    routes: [],
  },
  {
    id: 'csn',
    name: '中国南方航空',
    icao: 'CSN',
    alliance: '天合联盟',
    rank: '副驾驶',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'b737', totalHours: 0 },
      { aircraftId: 'a320', totalHours: 0 },
    ],
    routes: [],
  },
  {
    id: 'ual',
    name: '美国联合航空',
    icao: 'UAL',
    alliance: '星空联盟',
    rank: '高级副驾驶',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'b737', totalHours: 0 },
    ],
    routes: [],
  },
  {
    id: 'dal',
    name: '美国达美航空',
    icao: 'DAL',
    alliance: '天合联盟',
    rank: '高级副驾驶',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'a320', totalHours: 0 },
    ],
    routes: [],
  },
  {
    id: 'baw',
    name: '英国航空',
    icao: 'BAW',
    alliance: '寰宇一家',
    rank: '机长',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'a320', totalHours: 0 },
    ],
    routes: [],
  },
  {
    id: 'uae',
    name: '阿联酋航空',
    icao: 'UAE',
    alliance: '无',
    rank: '资深机长',
    totalHours: 0,
    completedFlights: 0,
    pirepsCount: 0,
    fleet: [
      { aircraftId: 'b737', totalHours: 0 },
    ],
    routes: [],
  },
]

export const SAMPLE_ROUTES: VAirRoute[] = [
  {
    id: 'route_001',
    flightNumber: 'CCA1234',
    departure: 'ZBAA',
    arrival: 'ZSPD',
    alternate: 'ZSNJ',
    altitude: 36000,
    route: ['ZBAA', 'DADES', 'BTO', 'OMDEK', 'ZSPD'],
    distance: 1200,
    duration: 130,
    payload: 18000,
  },
  {
    id: 'route_002',
    flightNumber: 'CES5678',
    departure: 'ZBAA',
    arrival: 'OMDB',
    alternate: 'OMAA',
    altitude: 40000,
    route: ['ZBAA', 'TOL', 'GURAS', 'BOMBI', 'OMDB'],
    distance: 5800,
    duration: 540,
    payload: 25000,
  },
  {
    id: 'route_003',
    flightNumber: 'CSN8901',
    departure: 'ZSPD',
    arrival: 'RJTT',
    alternate: 'RJAA',
    altitude: 38000,
    route: ['ZSPD', 'ELKUR', 'AGOMO', 'ADNAP', 'RJTT'],
    distance: 1900,
    duration: 180,
    payload: 20000,
  },
  {
    id: 'route_004',
    flightNumber: 'UAL2345',
    departure: 'KJFK',
    arrival: 'KLAX',
    alternate: 'KSFO',
    altitude: 39000,
    route: ['KJFK', 'DIXIE', 'ZIONS', 'LENDY', 'KLAX'],
    distance: 3980,
    duration: 360,
    payload: 22000,
  },
  {
    id: 'route_005',
    flightNumber: 'BAW138',
    departure: 'EGLL',
    arrival: 'KJFK',
    alternate: 'KBOS',
    altitude: 41000,
    route: ['EGLL', 'MOLAK', 'SUSTR', 'BANCS', 'KJFK'],
    distance: 5570,
    duration: 480,
    payload: 24000,
  },
]

export class VirtualAirlineSystem {
  private currentAirline: VirtualAirline | null = null
  private activeRoute: VAirRoute | null = null
  private flightPlan: FlightPlan | null = null
  private startFlightTime: number | null = null
  private flightLog: { routeId: string; duration: number; score: number; landingRating: string; date: Date }[] = []

  joinAirline(airlineId: string): boolean {
    const airline = VIRTUAL_AIRLINES.find(a => a.id === airlineId)
    if (!airline) return false
    this.currentAirline = JSON.parse(JSON.stringify(airline))
    return true
  }

  leaveAirline(): void {
    this.currentAirline = null
    this.activeRoute = null
  }

  getAvailableAirlines(): VirtualAirline[] {
    return VIRTUAL_AIRLINES
  }

  getCurrentAirline(): VirtualAirline | null {
    return this.currentAirline
  }

  getAvailableRoutes(airlineId: string): VAirRoute[] {
    return SAMPLE_ROUTES
  }

  selectRoute(routeId: string): VAirRoute | null {
    const route = SAMPLE_ROUTES.find(r => r.id === routeId)
    if (!route) return null
    this.activeRoute = route
    return route
  }

  getActiveRoute(): VAirRoute | null {
    return this.activeRoute
  }

  createFlightPlan(
    callsign: string,
    aircraftId: string,
    route: VAirRoute
  ): FlightPlan {
    this.flightPlan = {
      id: `fp_${Date.now()}`,
      callsign,
      aircraftId,
      departureAirport: route.departure,
      arrivalAirport: route.arrival,
      alternateAirport: route.alternate,
      cruiseAltitude: route.altitude,
      cruiseSpeed: 450,
      route: route.route,
      waypoints: route.route.map((r, i) => ({
        name: r,
        lat: 30 + i * 5,
        lon: 110 + i * 10,
        altitude: i === 0 ? 0 : i === route.route.length - 1 ? 0 : route.altitude,
      })),
      flightRules: 'IFR',
      departureTime: Date.now(),
      estimatedTimeEnroute: route.duration * 60,
      fuelOnBoard: route.duration * 60 * 8,
      passengers: 150,
      cargo: route.payload - 12000,
    }
    return this.flightPlan
  }

  getFlightPlan(): FlightPlan | null {
    return this.flightPlan
  }

  startFlight(): boolean {
    if (!this.activeRoute) return false
    this.startFlightTime = Date.now()
    return true
  }

  completeFlight(landingScore: number, landingRating: string): { pirepAccepted: boolean; newHours: number; newRank: string | null } {
    if (!this.currentAirline || !this.activeRoute || !this.startFlightTime) {
      return { pirepAccepted: false, newHours: 0, newRank: null }
    }

    const durationHours = (Date.now() - this.startFlightTime) / (1000 * 60 * 60)
    const roundedHours = Math.max(0.1, Math.round(durationHours * 10) / 10)

    this.flightLog.push({
      routeId: this.activeRoute.id,
      duration: roundedHours,
      score: landingScore,
      landingRating,
      date: new Date(),
    })

    this.currentAirline.totalHours += roundedHours
    this.currentAirline.completedFlights += 1

    const pirepAccepted = landingScore >= 60
    if (pirepAccepted) {
      this.currentAirline.pirepsCount += 1
      const fleetEntry = this.currentAirline.fleet.find(f => f.aircraftId === this.flightPlan?.aircraftId)
      if (fleetEntry) {
        fleetEntry.totalHours += roundedHours
      }
    }

    const newRank = this.updateRank()

    return {
      pirepAccepted,
      newHours: roundedHours,
      newRank,
    }
  }

  private updateRank(): string | null {
    if (!this.currentAirline) return null
    const hours = this.currentAirline.totalHours
    let newRank: string | null = null

    if (hours >= 1000) newRank = '飞行教官'
    else if (hours >= 500) newRank = '资深机长'
    else if (hours >= 300) newRank = '机长'
    else if (hours >= 150) newRank = '高级副驾驶'
    else if (hours >= 50) newRank = '副驾驶'
    else if (hours >= 10) newRank = '见习机长'

    if (newRank && newRank !== this.currentAirline.rank) {
      this.currentAirline.rank = newRank
      return newRank
    }
    return null
  }

  getFlightHistory(): typeof this.flightLog {
    return [...this.flightLog]
  }

  getStats(): { totalFlights: number; totalHours: number; avgScore: number; pirepRate: number } {
    if (!this.currentAirline) {
      return { totalFlights: 0, totalHours: 0, avgScore: 0, pirepRate: 0 }
    }
    const totalFlights = this.flightLog.length
    const totalHours = this.currentAirline.totalHours
    const avgScore = totalFlights > 0
      ? this.flightLog.reduce((sum, f) => sum + f.score, 0) / totalFlights
      : 0
    const pirepRate = this.currentAirline.completedFlights > 0
      ? (this.currentAirline.pirepsCount / this.currentAirline.completedFlights) * 100
      : 0

    return { totalFlights, totalHours, avgScore, pirepRate }
  }
}

const MOCK_NETWORK_USERS: NetworkUser[] = [
  {
    id: 'net_1',
    callsign: 'CCA1234',
    userId: 'pilot_chen',
    userRating: 5,
    position: { x: 0, y: 35000 / 3.28, z: -10000 },
    altitude: 35000,
    heading: 175,
    airspeed: 450,
    aircraftType: 'B738',
    transponder: '4521',
  },
  {
    id: 'net_2',
    callsign: 'CES5678',
    userId: 'captain_wang',
    userRating: 4,
    position: { x: 2000, y: 12000 / 3.28, z: 5000 },
    altitude: 12000,
    heading: 30,
    airspeed: 250,
    aircraftType: 'A320',
    transponder: '3214',
  },
  {
    id: 'net_3',
    callsign: 'UAL9876',
    userId: 'pilot_li',
    userRating: 3,
    position: { x: -3000, y: 38000 / 3.28, z: -25000 },
    altitude: 38000,
    heading: 90,
    airspeed: 470,
    aircraftType: 'B738',
    transponder: '7700',
  },
  {
    id: 'net_4',
    callsign: 'TWR_BJ',
    userId: 'atc_beijing',
    userRating: 5,
    position: { x: 0, y: 400, z: 0 },
    altitude: 400,
    heading: 0,
    airspeed: 0,
    aircraftType: 'ATC',
    transponder: '0000',
  },
]

export class OnlineNetworkSystem {
  private connected: boolean = false
  private server: string = 'hub.cn.ivao.aero'
  private callsign: string = ''
  private squawk: string = '1200'
  private users: Map<string, NetworkUser> = new Map()
  private messages: NetworkMessage[] = []
  private lastUpdate: number = 0
  private onUserListUpdate?: (users: NetworkUser[]) => void
  private onMessageReceived?: (msg: NetworkMessage) => void

  connect(callsign: string, server: string = 'hub.cn.ivao.aero'): boolean {
    if (this.connected) return false
    if (!callsign) return false

    this.connected = true
    this.callsign = callsign
    this.server = server
    this.users.clear()
    MOCK_NETWORK_USERS.forEach(u => this.users.set(u.id, u))

    this.simulateNetworkUsers()

    return true
  }

  disconnect(): void {
    this.connected = false
    this.users.clear()
  }

  isConnected(): boolean {
    return this.connected
  }

  getConnectionInfo(): { connected: boolean; server: string; callsign: string; squawk: string } {
    return {
      connected: this.connected,
      server: this.server,
      callsign: this.callsign,
      squawk: this.squawk,
    }
  }

  setSquawk(code: string): void {
    if (code.length === 4 && /^[0-7]+$/.test(code)) {
      this.squawk = code
    }
  }

  updatePosition(position: Vector3, altitude: number, heading: number, airspeed: number): void {
    if (!this.connected) return
    this.lastUpdate = Date.now()
  }

  getUsers(): NetworkUser[] {
    return Array.from(this.users.values())
  }

  getUserById(id: string): NetworkUser | undefined {
    return this.users.get(id)
  }

  getUsersByCallsign(callsign: string): NetworkUser[] {
    return Array.from(this.users.values()).filter(u =>
      u.callsign.toLowerCase().includes(callsign.toLowerCase())
    )
  }

  getNearbyUsers(myPosition: Vector3, radiusKm: number = 100): NetworkUser[] {
    const radiusMeters = radiusKm * 1000
    return Array.from(this.users.values()).filter(u => {
      const dx = u.position.x - myPosition.x
      const dy = u.position.z - myPosition.z
      const dist = Math.sqrt(dx * dx + dy * dy)
      return dist < radiusMeters
    })
  }

  sendMessage(receiver: string, frequency: number, content: string, type: NetworkMessage['type'] = 'text'): void {
    const msg: NetworkMessage = {
      id: `msg_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      sender: this.callsign,
      receiver,
      frequency,
      type,
      content,
      read: true,
    }
    this.messages.push(msg)
    this.simulateResponse(receiver, frequency, content)
  }

  private simulateResponse(receiver: string, frequency: number, content: string): void {
    setTimeout(() => {
      if (receiver.includes('TWR') || receiver.includes('APP') || receiver.includes('GND') || receiver.includes('CTR')) {
        let response = ''
        if (content.includes('clearance') || content.includes('放行')) {
          response = `${this.callsign}，同意放行至目的地，按航路飞行，起始爬升高度3000英尺，应答机1234。`
        } else if (content.includes('takeoff') || content.includes('起飞')) {
          response = `${this.callsign}，风向180度10节，跑道18左，可以起飞。`
        } else if (content.includes('landing') || content.includes('降落')) {
          response = `${this.callsign}，转联系进近120.5，再见。`
        } else {
          response = `${this.callsign}，请继续。`
        }
        const responseMsg: NetworkMessage = {
          id: `msg_${Date.now()}_${Math.random()}`,
          timestamp: Date.now(),
          sender: receiver,
          receiver: this.callsign,
          frequency,
          type: 'clearance',
          content: response,
          read: false,
        }
        this.messages.push(responseMsg)
        if (this.onMessageReceived) this.onMessageReceived(responseMsg)
      }
    }, 1500 + Math.random() * 1500)
  }

  getMessages(unreadOnly: boolean = false): NetworkMessage[] {
    if (unreadOnly) {
      return this.messages.filter(m => !m.read && m.receiver === this.callsign)
    }
    return [...this.messages]
  }

  markMessageRead(id: string): void {
    const msg = this.messages.find(m => m.id === id)
    if (msg) msg.read = true
  }

  setCallbacks(callbacks: {
    onUserListUpdate?: (users: NetworkUser[]) => void
    onMessageReceived?: (msg: NetworkMessage) => void
  }): void {
    this.onUserListUpdate = callbacks.onUserListUpdate
    this.onMessageReceived = callbacks.onMessageReceived
  }

  submitFlightPlan(plan: NetworkFlightPlan): boolean {
    if (!this.connected) return false
    return true
  }

  private simulateNetworkUsers(): void {
    setInterval(() => {
      if (!this.connected) return
      this.users.forEach(u => {
        if (u.airspeed > 0) {
          const rad = (u.heading * Math.PI) / 180
          const speedMs = u.airspeed / 1.94384
          u.position.x += Math.sin(rad) * speedMs
          u.position.z += Math.cos(rad) * speedMs
          u.heading += (Math.random() - 0.5) * 2
        }
      })
      if (this.onUserListUpdate) {
        this.onUserListUpdate(Array.from(this.users.values()))
      }
    }, 2000)
  }

  getServers(): { id: string; name: string; location: string; load: number; players: number }[] {
    return [
      { id: 'hub.cn.ivao.aero', name: '中国枢纽', location: '北京', load: 35, players: 1247 },
      { id: 'hub.eu.ivao.aero', name: '欧洲枢纽', location: '法兰克福', load: 68, players: 2891 },
      { id: 'hub.us.ivao.aero', name: '美洲枢纽', location: '纽约', load: 42, players: 1856 },
      { id: 'hub.asia.ivao.aero', name: '亚太枢纽', location: '东京', load: 51, players: 2134 },
      { id: 'hub.oc.ivao.aero', name: '澳洲枢纽', location: '悉尼', load: 22, players: 589 },
    ]
  }
}
