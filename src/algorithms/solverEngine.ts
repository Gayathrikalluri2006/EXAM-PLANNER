import type {
  BenchmarkPoint,
  Classroom,
  ConflictGraph,
  Exam,
  ScheduleConfig,
  SolverResult,
  Student,
} from '../types/exam';
import { buildConflictGraph, verifyStudentConflicts } from './conflictGraph';
import { solveGreedyColoring } from './greedyColoring';
import { solveBacktrackingColoring } from './backtrackingColoring';
import { allocateClassroomsAndComputeMetrics } from './roomAllocator';
import { generateSyntheticDataset } from '../data/presets';

export interface DualSolverOutput {
  graph: ConflictGraph;
  greedy: SolverResult;
  backtracking: SolverResult;
}

const HEURISTIC_NAMES: Record<ScheduleConfig['greedyHeuristic'], string> = {
  sequential: 'Sequential First-Fit',
  'welsh-powell': 'Welsh-Powell (Degree Descending)',
  dsatur: 'DSATUR (Dynamic Saturation)',
};

export function runAllSolvers(
  exams: Exam[],
  students: Student[],
  classrooms: Classroom[],
  config: ScheduleConfig
): DualSolverOutput {
  const graph = buildConflictGraph(exams, students);

  // 1. Greedy Graph Colouring
  const greedyOut = solveGreedyColoring(
    graph,
    classrooms,
    config.greedyHeuristic,
    config.enforceRoomCapacity
  );
  const greedyAlloc = allocateClassroomsAndComputeMetrics(
    exams,
    classrooms,
    greedyOut.colorAssignment,
    config,
    greedyOut.executionTimeMs
  );
  const greedyVerify = verifyStudentConflicts(
    exams,
    students,
    greedyOut.colorAssignment,
    config.slotsPerDay
  );

  const greedy: SolverResult = {
    algorithm: 'greedy',
    algorithmLabel: 'Greedy Graph Colouring',
    heuristicUsed: HEURISTIC_NAMES[config.greedyHeuristic],
    colorAssignment: greedyOut.colorAssignment,
    totalSlots: greedyOut.totalSlots,
    executionTimeMs: greedyOut.executionTimeMs,
    recursiveCalls: exams.length,
    backtrackCount: 0,
    optimalProven: false,
    timedOut: false,
    slots: greedyAlloc.slots,
    conflictCheck: greedyVerify,
    metrics: greedyAlloc.metrics,
    trace: greedyOut.trace,
  };

  // 2. Backtracking Graph Colouring
  const btOut = solveBacktrackingColoring(
    graph,
    classrooms,
    greedyOut.colorAssignment,
    greedyOut.totalSlots,
    config.enforceRoomCapacity,
    config.maxBacktrackingMs
  );
  const btAlloc = allocateClassroomsAndComputeMetrics(
    exams,
    classrooms,
    btOut.colorAssignment,
    config,
    btOut.executionTimeMs
  );
  const btVerify = verifyStudentConflicts(
    exams,
    students,
    btOut.colorAssignment,
    config.slotsPerDay
  );

  const backtracking: SolverResult = {
    algorithm: 'backtracking',
    algorithmLabel: 'Backtracking Graph Colouring',
    heuristicUsed: 'Degree-Ordered Branch & Bound',
    colorAssignment: btOut.colorAssignment,
    totalSlots: btOut.totalSlots,
    executionTimeMs: btOut.executionTimeMs,
    recursiveCalls: btOut.recursiveCalls,
    backtrackCount: btOut.backtrackCount,
    optimalProven: btOut.optimalProven,
    timedOut: btOut.timedOut,
    slots: btAlloc.slots,
    conflictCheck: btVerify,
    metrics: btAlloc.metrics,
    trace: btOut.trace,
  };

  return { graph, greedy, backtracking };
}

/**
 * Runs a live multi-scale scalability benchmark across 4 exam counts
 * so Module 3 displays real empirical curves on the user's machine.
 */
export function runScalabilityBenchmark(
  baseConfig: ScheduleConfig,
  classrooms: Classroom[]
): BenchmarkPoint[] {
  const sizes = [10, 20, 35, 50];
  return sizes.map((examCount, idx) => {
    const studentCount = examCount * 14;
    const synth = generateSyntheticDataset(
      examCount,
      studentCount,
      4,
      0.18,
      100 + idx * 37
    );
    const roomsToUse = classrooms.length > 0 ? classrooms : synth.classrooms;
    const output = runAllSolvers(synth.exams, synth.students, roomsToUse, {
      ...baseConfig,
      maxBacktrackingMs: 250,
    });
    return {
      label: `${examCount} Exams`,
      examCount,
      edgeCount: output.graph.metrics.edgeCount,
      greedySlots: output.greedy.totalSlots,
      backtrackingSlots: output.backtracking.totalSlots,
      greedyTimeMs: output.greedy.executionTimeMs,
      backtrackingTimeMs: output.backtracking.executionTimeMs,
      greedyUtilizationPct: output.greedy.metrics.avgRoomUtilizationPct,
      backtrackingUtilizationPct: output.backtracking.metrics.avgRoomUtilizationPct,
    };
  });
}
