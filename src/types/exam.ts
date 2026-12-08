export type GreedyHeuristic = 'sequential' | 'welsh-powell' | 'dsatur';
export type RoomAllocationStrategy = 'best-fit' | 'greenest-first' | 'largest-first';

export interface Exam {
  id: string;
  code: string;
  name: string;
  department: string;
  enrolledCount: number;
  durationHours: number;
  requiresLab?: boolean;
}

export interface Student {
  id: string;
  name: string;
  department: string;
  enrolledExamIds: string[];
}

export interface Classroom {
  id: string;
  roomCode: string;
  building: string;
  capacity: number;
  energyKwPerHour: number;
  isLab: boolean;
}

export interface ScheduleConfig {
  slotsPerDay: number;
  startDate: string;
  slotDurationHours: number;
  enforceRoomCapacity: boolean;
  strictLabMatching: boolean;
  roomAllocationStrategy: RoomAllocationStrategy;
  greedyHeuristic: GreedyHeuristic;
  maxBacktrackingMs: number;
  campusOverheadKwPerSlot: number;
  co2KgPerKwh: number;
}

export interface ConflictEdge {
  source: string;
  target: string;
  sharedStudentCount: number;
  sharedStudentIds: string[];
}

export interface GraphMetrics {
  vertexCount: number;
  edgeCount: number;
  density: number;
  maxDegree: number;
  avgDegree: number;
  connectedComponents: number;
  chromaticLowerBound: number;
  totalRegistrations: number;
}

export interface ConflictGraph {
  vertices: Exam[];
  edges: ConflictEdge[];
  adjacency: Record<string, Record<string, number>>;
  degrees: Record<string, number>;
  metrics: GraphMetrics;
}

export interface AlgorithmStep {
  step: number;
  examId: string;
  examCode: string;
  action: 'assign' | 'backtrack' | 'prune';
  slot: number;
  reason: string;
}

export interface RoomAssignment {
  examId: string;
  examCode: string;
  examName: string;
  department: string;
  enrolledCount: number;
  roomId: string;
  roomCode: string;
  building: string;
  roomCapacity: number;
  utilizationPct: number;
  overflowStudents: number;
  energyKwPerHour: number;
}

export interface SlotSchedule {
  slotIndex: number;
  dayNumber: number;
  dateLabel: string;
  periodLabel: string;
  assignments: RoomAssignment[];
  totalStudents: number;
  totalRoomCapacity: number;
  roomsUsed: number;
  slotUtilizationPct: number;
  energyKwh: number;
}

export interface StudentConflictItem {
  studentId: string;
  studentName: string;
  slotIndex: number;
  examCodes: string[];
}

export interface ConflictCheckResult {
  isConflictFree: boolean;
  totalConflicts: number;
  sameDayBackToBackCount: number;
  conflicts: StudentConflictItem[];
}

export interface PerformanceMetrics {
  totalSlots: number;
  executionTimeMs: number;
  avgRoomUtilizationPct: number;
  peakRoomsUsed: number;
  totalRoomHoursUsed: number;
  wastedSeats: number;
  unallocatedStudents: number;
  campusOperatingHours: number;
  baselineOperatingHours: number;
  operatingHoursSaved: number;
  totalEnergyKwh: number;
  baselineEnergyKwh: number;
  energySavedKwh: number;
  co2SavedKg: number;
}

export interface SolverResult {
  algorithm: 'greedy' | 'backtracking';
  algorithmLabel: string;
  heuristicUsed: string;
  colorAssignment: Record<string, number>;
  totalSlots: number;
  executionTimeMs: number;
  recursiveCalls: number;
  backtrackCount: number;
  optimalProven: boolean;
  timedOut: boolean;
  slots: SlotSchedule[];
  conflictCheck: ConflictCheckResult;
  metrics: PerformanceMetrics;
  trace: AlgorithmStep[];
}

export interface DatasetPreset {
  id: string;
  name: string;
  description: string;
  exams: Exam[];
  students: Student[];
  classrooms: Classroom[];
}

export interface BenchmarkPoint {
  label: string;
  examCount: number;
  edgeCount: number;
  greedySlots: number;
  backtrackingSlots: number;
  greedyTimeMs: number;
  backtrackingTimeMs: number;
  greedyUtilizationPct: number;
  backtrackingUtilizationPct: number;
}

export interface RunHistoryEntry {
  id: string;
  timestamp: string;
  datasetName: string;
  examCount: number;
  edgeCount: number;
  greedySlots: number;
  backtrackingSlots: number;
  greedyTimeMs: number;
  backtrackingTimeMs: number;
  bestUtilizationPct: number;
  energySavedKwh: number;
}

export interface RegistrationRequest {
  id: string;
  studentId: string;
  studentName: string;
  department: string;
  examId: string;
  examCode: string;
  examName: string;
  status: 'pending' | 'accepted' | 'rejected';
  requestedAt: string;
  resolvedAt?: string;
}

export interface StudentNotification {
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  message: string;
  type: 'accepted' | 'rejected' | 'info';
  createdAt: string;
  read: boolean;
}
