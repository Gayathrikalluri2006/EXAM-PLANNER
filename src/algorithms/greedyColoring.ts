import type {
  AlgorithmStep,
  Classroom,
  ConflictGraph,
  Exam,
  GreedyHeuristic,
} from '../types/exam';

export interface GreedyOutput {
  colorAssignment: Record<string, number>;
  totalSlots: number;
  executionTimeMs: number;
  trace: AlgorithmStep[];
}

/**
 * Checks whether adding `exam` to `slotExams` still fits in the available classrooms
 * using a fast Best-Fit Decreasing capacity check.
 */
export function canFitExamInSlot(
  exam: Exam,
  slotExams: Exam[],
  sortedRoomsDesc: Classroom[]
): boolean {
  if (sortedRoomsDesc.length === 0) return false;
  const combined = [...slotExams, exam].sort((a, b) => b.enrolledCount - a.enrolledCount);
  if (combined.length > sortedRoomsDesc.length) return false;

  const availableRooms = [...sortedRoomsDesc];
  for (const item of combined) {
    // Pick smallest room that still fits item.enrolledCount
    let bestIdx = -1;
    for (let i = availableRooms.length - 1; i >= 0; i--) {
      if (availableRooms[i].capacity >= item.enrolledCount) {
        if (!item.requiresLab || availableRooms[i].isLab) {
          bestIdx = i;
          break;
        }
      }
    }
    if (bestIdx === -1) {
      // Fallback: ignore lab preference if no lab fits, still respect capacity
      for (let i = availableRooms.length - 1; i >= 0; i--) {
        if (availableRooms[i].capacity >= item.enrolledCount) {
          bestIdx = i;
          break;
        }
      }
    }
    if (bestIdx === -1) return false;
    availableRooms.splice(bestIdx, 1);
  }
  return true;
}

/**
 * Runs Greedy Graph Colouring with selectable vertex ordering heuristics:
 * - sequential: natural dataset order
 * - welsh-powell: descending conflict degree (ties broken by enrollment)
 * - dsatur: dynamic saturation degree (most distinct neighbor colors first)
 */
export function solveGreedyColoring(
  graph: ConflictGraph,
  classrooms: Classroom[],
  heuristic: GreedyHeuristic,
  enforceRoomCapacity: boolean
): GreedyOutput {
  const start = performance.now();
  const exams = graph.vertices;
  const colorAssignment: Record<string, number> = {};
  const slotBuckets: Record<number, Exam[]> = {};
  const trace: AlgorithmStep[] = [];
  const sortedRoomsDesc = [...classrooms].sort((a, b) => b.capacity - a.capacity);
  const examMap = new Map(exams.map((e) => [e.id, e]));

  const isSlotValid = (exam: Exam, slot: number): boolean => {
    const neighbors = graph.adjacency[exam.id] || {};
    for (const neighborId of Object.keys(neighbors)) {
      if (colorAssignment[neighborId] === slot) {
        return false;
      }
    }
    if (enforceRoomCapacity && classrooms.length > 0) {
      const existing = slotBuckets[slot] || [];
      return canFitExamInSlot(exam, existing, sortedRoomsDesc);
    }
    return true;
  };

  if (heuristic === 'dsatur') {
    const uncolored = new Set(exams.map((e) => e.id));
    const neighborColors: Record<string, Set<number>> = {};
    for (const exam of exams) {
      neighborColors[exam.id] = new Set<number>();
    }

    let stepNum = 1;
    while (uncolored.size > 0) {
      let chosenId = '';
      let bestSat = -1;
      let bestDeg = -1;
      let bestEnroll = -1;

      for (const id of uncolored) {
        const sat = neighborColors[id].size;
        const deg = graph.degrees[id] ?? 0;
        const enroll = examMap.get(id)?.enrolledCount ?? 0;
        if (
          sat > bestSat ||
          (sat === bestSat && deg > bestDeg) ||
          (sat === bestSat && deg === bestDeg && enroll > bestEnroll)
        ) {
          chosenId = id;
          bestSat = sat;
          bestDeg = deg;
          bestEnroll = enroll;
        }
      }

      const chosen = examMap.get(chosenId)!;
      let slot = 0;
      while (!isSlotValid(chosen, slot)) {
        slot += 1;
      }

      colorAssignment[chosen.id] = slot;
      if (!slotBuckets[slot]) slotBuckets[slot] = [];
      slotBuckets[slot].push(chosen);
      uncolored.delete(chosen.id);

      for (const neighborId of Object.keys(graph.adjacency[chosen.id] || {})) {
        if (uncolored.has(neighborId)) {
          neighborColors[neighborId].add(slot);
        }
      }

      if (trace.length < 250) {
        trace.push({
          step: stepNum++,
          examId: chosen.id,
          examCode: chosen.code,
          action: 'assign',
          slot,
          reason: `DSATUR (sat=${bestSat}, deg=${bestDeg}) → lowest valid Slot ${slot + 1}`,
        });
      }
    }
  } else {
    const ordered = [...exams];
    if (heuristic === 'welsh-powell') {
      ordered.sort((a, b) => {
        const degDiff = (graph.degrees[b.id] ?? 0) - (graph.degrees[a.id] ?? 0);
        if (degDiff !== 0) return degDiff;
        return b.enrolledCount - a.enrolledCount;
      });
    }

    let stepNum = 1;
    for (const exam of ordered) {
      let slot = 0;
      while (!isSlotValid(exam, slot)) {
        slot += 1;
      }
      colorAssignment[exam.id] = slot;
      if (!slotBuckets[slot]) slotBuckets[slot] = [];
      slotBuckets[slot].push(exam);

      if (trace.length < 250) {
        trace.push({
          step: stepNum++,
          examId: exam.id,
          examCode: exam.code,
          action: 'assign',
          slot,
          reason:
            heuristic === 'welsh-powell'
              ? `Welsh-Powell (deg=${graph.degrees[exam.id] ?? 0}) → Slot ${slot + 1}`
              : `Sequential Greedy → first conflict-free Slot ${slot + 1}`,
        });
      }
    }
  }

  const end = performance.now();
  const usedSlots = Object.values(colorAssignment);
  const totalSlots = usedSlots.length > 0 ? Math.max(...usedSlots) + 1 : 0;

  return {
    colorAssignment,
    totalSlots,
    executionTimeMs: Math.max(0.01, Number((end - start).toFixed(3))),
    trace,
  };
}
