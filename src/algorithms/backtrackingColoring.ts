import type { AlgorithmStep, Classroom, ConflictGraph, Exam } from '../types/exam';
import { canFitExamInSlot } from './greedyColoring';

export interface BacktrackingOutput {
  colorAssignment: Record<string, number>;
  totalSlots: number;
  executionTimeMs: number;
  recursiveCalls: number;
  backtrackCount: number;
  optimalProven: boolean;
  timedOut: boolean;
  trace: AlgorithmStep[];
}

/**
 * Backtracking Graph Colouring solver.
 *
 * Uses branch-and-bound / iterative k-reduction starting from an initial Greedy
 * upper bound down toward the graph's chromatic lower bound. Employs degree-first
 * vertex ordering, symmetry breaking (maxColorUsed + 1), and a time budget guard
 * so dense graphs always return cleanly without freezing the browser.
 */
export function solveBacktrackingColoring(
  graph: ConflictGraph,
  classrooms: Classroom[],
  upperBoundColors: Record<string, number>,
  upperBoundSlots: number,
  enforceRoomCapacity: boolean,
  maxTimeMs = 600
): BacktrackingOutput {
  const start = performance.now();
  const exams = graph.vertices;

  if (exams.length === 0) {
    return {
      colorAssignment: {},
      totalSlots: 0,
      executionTimeMs: 0.01,
      recursiveCalls: 0,
      backtrackCount: 0,
      optimalProven: true,
      timedOut: false,
      trace: [],
    };
  }

  // Order vertices by descending degree, then descending enrollment
  const ordered: Exam[] = [...exams].sort((a, b) => {
    const degDiff = (graph.degrees[b.id] ?? 0) - (graph.degrees[a.id] ?? 0);
    if (degDiff !== 0) return degDiff;
    return b.enrolledCount - a.enrolledCount;
  });

  const n = ordered.length;
  const idToIdx = new Map<string, number>();
  ordered.forEach((e, idx) => idToIdx.set(e.id, idx));

  const neighborIndices: number[][] = ordered.map((e) =>
    Object.keys(graph.adjacency[e.id] || {})
      .map((nid) => idToIdx.get(nid)!)
      .filter((idx) => idx !== undefined)
  );

  const sortedRoomsDesc = [...classrooms].sort((a, b) => b.capacity - a.capacity);

  let bestAssignment: Record<string, number> = { ...upperBoundColors };
  let bestSlots = upperBoundSlots;
  let recursiveCalls = 0;
  let backtrackCount = 0;
  let timedOut = false;
  const trace: AlgorithmStep[] = [];
  let stepNum = 1;

  const lowerBound = Math.max(1, graph.metrics.chromaticLowerBound);

  // Attempt to color with targetK = bestSlots - 1 down to lowerBound
  let targetK = bestSlots - 1;
  while (targetK >= lowerBound) {
    if (performance.now() - start > maxTimeMs) {
      timedOut = true;
      break;
    }

    const colors = new Int32Array(n).fill(-1);
    const slotBuckets: Exam[][] = Array.from({ length: targetK }, () => []);
    let foundForK = false;

    const isSafe = (idx: number, color: number): boolean => {
      const neighbors = neighborIndices[idx];
      for (let i = 0; i < neighbors.length; i++) {
        if (colors[neighbors[i]] === color) return false;
      }
      if (enforceRoomCapacity && classrooms.length > 0) {
        return canFitExamInSlot(ordered[idx], slotBuckets[color], sortedRoomsDesc);
      }
      return true;
    };

    const dfs = (idx: number, maxColorUsed: number): boolean => {
      recursiveCalls += 1;
      // Check wall-clock budget periodically to keep overhead minimal
      if ((recursiveCalls & 1023) === 0 && performance.now() - start > maxTimeMs) {
        timedOut = true;
        return false;
      }

      if (idx === n) {
        foundForK = true;
        return true;
      }

      // Symmetry breaking: only try colors up to maxColorUsed + 1 (and < targetK)
      const limit = Math.min(targetK - 1, maxColorUsed + 1);
      const exam = ordered[idx];

      for (let c = 0; c <= limit; c++) {
        if (isSafe(idx, c)) {
          colors[idx] = c;
          slotBuckets[c].push(exam);

          if (trace.length < 220) {
            trace.push({
              step: stepNum++,
              examId: exam.id,
              examCode: exam.code,
              action: 'assign',
              slot: c,
              reason: `Try Slot ${c + 1} (k=${targetK}) for ${exam.code}`,
            });
          }

          if (dfs(idx + 1, Math.max(maxColorUsed, c))) {
            return true;
          }

          if (timedOut) {
            slotBuckets[c].pop();
            colors[idx] = -1;
            return false;
          }

          // Backtrack
          backtrackCount += 1;
          slotBuckets[c].pop();
          colors[idx] = -1;

          if (trace.length < 220) {
            trace.push({
              step: stepNum++,
              examId: exam.id,
              examCode: exam.code,
              action: 'backtrack',
              slot: c,
              reason: `Backtrack ${exam.code} from Slot ${c + 1} due to downstream conflict`,
            });
          }
        }
      }
      return false;
    };

    const solved = dfs(0, -1);

    if (solved && foundForK) {
      const nextMap: Record<string, number> = {};
      let maxAssigned = 0;
      for (let i = 0; i < n; i++) {
        nextMap[ordered[i].id] = colors[i];
        if (colors[i] > maxAssigned) maxAssigned = colors[i];
      }
      bestAssignment = nextMap;
      bestSlots = maxAssigned + 1;
      targetK = bestSlots - 1;
    } else {
      // Cannot achieve targetK within constraints; bestSlots is optimal if not timed out
      break;
    }
  }

  // Also record a concise trace summary if backtracking immediately proved lower bound optimal
  if (trace.length === 0) {
    ordered.slice(0, 30).forEach((exam, idx) => {
      trace.push({
        step: idx + 1,
        examId: exam.id,
        examCode: exam.code,
        action: 'prune',
        slot: bestAssignment[exam.id] ?? 0,
        reason: `Matched chromatic lower bound (k=${bestSlots}) — proven optimal without deeper search`,
      });
    });
  }

  const end = performance.now();
  return {
    colorAssignment: bestAssignment,
    totalSlots: bestSlots,
    executionTimeMs: Math.max(0.01, Number((end - start).toFixed(3))),
    recursiveCalls,
    backtrackCount,
    optimalProven: !timedOut,
    timedOut,
    trace,
  };
}
