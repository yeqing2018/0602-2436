export interface Vector3 {
  x: number
  y: number
  z: number
}

export interface FlightState {
  position: Vector3
  velocity: Vector3
  angularVelocity: Vector3
  pitch: number
  roll: number
  yaw: number
  throttle: number
  elevator: number
  aileron: number
  rudder: number
  flaps: number
  gear: boolean
  angleOfAttack: number
  sideslipAngle: number
  dynamicPressure: number
  mach: number
  gForce: number
  stalled: boolean
  spinning: boolean
}

export interface Forces {
  lift: Vector3
  drag: Vector3
  thrust: Vector3
  gravity: Vector3
}

export interface Moments {
  pitch: number
  roll: number
  yaw: number
}

export interface TouchdownData {
  verticalSpeed: number
  lateralOffset: number
  pitch: number
  roll: number
}

export interface EvaluationResult {
  score: number
  details: { name: string; score: number; maxScore: number }[]
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'

export type AircraftCategory = 'single_engine' | 'twin_engine' | 'jet_airliner' | 'fighter'
export type EngineType = 'piston' | 'turboprop' | 'turbojet' | 'turbofan'

export interface AircraftSpec {
  id: string
  name: string
  icaoCode: string
  category: AircraftCategory
  engineType: EngineType
  engineCount: number
  mass: number
  emptyMass: number
  maxFuel: number
  wingArea: number
  wingSpan: number
  wingChord: number
  aspectRatio: number
  oswaldEfficiency: number
  zeroLiftDragCoeff: number
  inducedDragFactor: number
  maxLiftCoeff: number
  stallSpeed: number
  neverExceedSpeed: number
  maxCruiseSpeed: number
  maxThrustPerEngine: number
  maxAltitude: number
  pitchMomentCoeff: number
  rollMomentCoeff: number
  yawMomentCoeff: number
  pitchDamping: number
  rollDamping: number
  yawDamping: number
  elevatorAuthority: number
  aileronAuthority: number
  rudderAuthority: number
  flapsLiftFactor: number[]
  flapsDragFactor: number[]
  gearDragFactor: number
  brakeForce: number
  momentOfInertia: {
    pitch: number
    roll: number
    yaw: number
  }
  centerOfGravity: Vector3
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert'
}

export interface Runway {
  id: string
  number: string
  heading: number
  length: number
  width: number
  position: Vector3
  elevation: number
  ilsFrequency?: number
  ilsCategory?: 'I' | 'II' | 'III'
  thresholdHeight: number
  touchdownZoneOffset: number
}

export interface Taxiway {
  id: string
  name: string
  waypoints: Vector3[]
  width: number
}

export interface Gate {
  id: string
  number: string
  position: Vector3
  heading: number
  size: 'small' | 'medium' | 'large' | 'heavy'
}

export interface Airport {
  id: string
  icao: string
  iata: string
  name: string
  city: string
  country: string
  position: { lat: number; lon: number; elevation: number }
  runways: Runway[]
  taxiways: Taxiway[]
  gates: Gate[]
  atcFrequencies: {
    ground?: number
    tower?: number
    departure?: number
    approach?: number
    center?: number
  }
  ilsApproaches: ILSApproach[]
  region: 'asia' | 'europe' | 'north_america' | 'south_america' | 'africa' | 'oceania'
}

export interface ILSApproach {
  id: string
  runwayId: string
  runwayNumber: string
  frequency: number
  course: number
  glideslopeAngle: number
  thresholdHeight: number
  missedApproachPoint: Vector3
  finalApproachFix: Vector3
  decisionHeight: number
}

export interface WindState {
  direction: number
  speed: number
  gustSpeed: number
  turbulenceIntensity: number
  shearLayerAltitude?: number
  shearWindDelta?: WindState
}

export interface WeatherCondition {
  id: string
  name: string
  wind: WindState
  visibility: number
  ceiling: number
  temperature: number
  dewPoint: number
  pressure: number
  cloudLayers: { altitude: number; thickness: number; coverage: number }[]
  precipitation: 'none' | 'light_rain' | 'heavy_rain' | 'snow' | 'thunderstorm'
  icingSeverity: 'none' | 'light' | 'moderate' | 'severe'
  turbulenceSeverity: 'none' | 'light' | 'moderate' | 'severe' | 'extreme'
}

export type FaultType =
  | 'engine_failure'
  | 'fuel_leak'
  | 'hydraulic_leak'
  | 'electrical_failure'
  | 'pitot_blockage'
  | 'static_blockage'
  | 'gyro_failure'
  | 'flap_failure'
  | 'gear_failure'
  | 'brake_failure'
  | 'bird_strike'
  | 'fire_warning'

export type FaultSeverity = 'minor' | 'major' | 'critical' | 'catastrophic'

export interface SystemFault {
  id: string
  type: FaultType
  name: string
  description: string
  severity: FaultSeverity
  engineNumber?: number
  active: boolean
  timeTriggered: number
  affectedSystems: string[]
  procedures: string[]
}

export interface AircraftSystemsState {
  engines: {
    n1: number[]
    egt: number[]
    fuelFlow: number[]
    oilPressure: number[]
    oilTemp: number[]
    thrust: number[]
    failed: boolean[]
    onFire: boolean[]
  }
  fuel: {
    total: number
    leftWing: number
    rightWing: number
    center: number
    consumptionRate: number
    imbalance: number
  }
  hydraulic: {
    pressure: number
    level: number
    leaking: boolean
  }
  electrical: {
    voltage: number
    generatorsOnline: boolean[]
    failed: boolean
  }
  instruments: {
    airspeedOperational: boolean
    altimeterOperational: boolean
    attitudeOperational: boolean
    headingOperational: boolean
    vsiOperational: boolean
    ilsOperational: boolean
  }
  flightControls: {
    elevatorOperational: boolean
    aileronOperational: boolean
    rudderOperational: boolean
    flapsOperational: boolean
    gearOperational: boolean
    brakesOperational: boolean
  }
  icing: {
    wingLevel: number
    engineLevel: number
    windshieldLevel: number
  }
  warnings: {
    masterWarning: boolean
    masterCaution: boolean
    stallWarning: boolean
    gpwsWarning: string | null
  }
}

export type TrainingPhase =
  | 'pre_solo'
  | 'solo'
  | 'cross_country'
  | 'night_rating'
  | 'instrument_rating'
  | 'commercial'
  | 'multi_engine'
  | 'jet_type_rating'

export type ObjectiveStatus = 'pending' | 'in_progress' | 'completed' | 'failed'

export interface TrainingObjective {
  id: string
  name: string
  description: string
  criteria: (state: FlightState, systems: AircraftSystemsState, context: TrainingContext) => ObjectiveStatus
  passingScore: number
  currentScore: number
  status: ObjectiveStatus
  hints: string[]
}

export interface TrainingContext {
  elapsedTime: number
  altitude: number
  airspeed: number
  heading: number
  phase: string
  checkpoints: string[]
  faults: string[]
  landings: number
  totalFlightTime: number
}

export interface TrainingMission {
  id: string
  name: string
  phase: TrainingPhase
  description: string
  objectives: TrainingObjective[]
  requiredScore: number
  maxScore: number
  duration: number
  recommended: string[]
  reward: {
    hours: number
    rating?: string
  }
}

export type PilotLicense = 'ppl' | 'ir' | 'cpl' | 'me' | 'atpl'

export interface PilotProfile {
  id: string
  name: string
  totalFlightHours: number
  licenses: PilotLicense[]
  ratings: string[]
  completedMissions: string[]
  totalLandings: number
  hoursPerType: Record<string, number>
  virtualAirline?: VirtualAirline
  onlineNetwork?: OnlineNetworkConnection
}

export interface VirtualAirline {
  id: string
  name: string
  icao: string
  alliance: string
  rank: string
  totalHours: number
  completedFlights: number
  pirepsCount: number
  fleet: { aircraftId: string; totalHours: number }[]
  routes: VAirRoute[]
}

export interface VAirRoute {
  id: string
  flightNumber: string
  departure: string
  arrival: string
  alternate?: string
  altitude: number
  route: string[]
  distance: number
  duration: number
  payload: number
}

export interface OnlineNetworkConnection {
  connected: boolean
  server: string
  callsign: string
  squawk: string
  position?: Vector3
  altitude?: number
  heading?: number
  airspeed?: number
  connectedAt?: number
  lastUpdate?: number
}

export interface NetworkUser {
  id: string
  callsign: string
  userId: string
  userRating: number
  position: Vector3
  altitude: number
  heading: number
  airspeed: number
  aircraftType: string
  transponder: string
  flightPlan?: NetworkFlightPlan
}

export interface NetworkFlightPlan {
  callsign: string
  aircraft: string
  departure: string
  arrival: string
  alternate?: string
  altitude: number
  route: string
  speed: number
  flightRules: 'VFR' | 'IFR'
  departureTime: number
  duration: number
}

export type NetworkMessageType = 'text' | 'directive' | 'clearance' | 'information'

export interface NetworkMessage {
  id: string
  timestamp: number
  sender: string
  receiver: string
  frequency: number
  type: NetworkMessageType
  content: string
  read: boolean
}

export interface FlightPlan {
  id: string
  callsign: string
  aircraftId: string
  departureAirport: string
  arrivalAirport: string
  alternateAirport?: string
  cruiseAltitude: number
  cruiseSpeed: number
  route: string[]
  waypoints: { name: string; lat: number; lon: number; altitude: number }[]
  flightRules: 'VFR' | 'IFR'
  departureTime: number
  estimatedTimeEnroute: number
  fuelOnBoard: number
  passengers: number
  cargo: number
  remarks?: string
}

export interface Waypoint {
  id: string
  name: string
  type: 'navaid' | 'fix' | 'airport' | 'user'
  lat: number
  lon: number
  altitude?: number
  frequency?: number
  magneticVariation?: number
}

export interface Navaid {
  id: string
  name: string
  type: 'VOR' | 'DME' | 'NDB' | 'ILS' | 'GPS'
  frequency: number
  lat: number
  lon: number
  range: number
  magneticVariation: number
}
