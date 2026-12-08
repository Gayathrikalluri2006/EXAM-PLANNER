import type {
  ConflictCheckResult,
  ConflictEdge,
  ConflictGraph,
  Exam,
  Student,
  StudentConflictItem,
} from '../types/exam';

/**
 * Builds an undirected conflict graph where vertices are exams and an edge
 * connects two exams if at least one student is enrolled in both.
 */
export function buildConflictGraph(exams: Exam[], students: Student[]): ConflictGraph {
  const examMap = new Map<string, Exam>();
  const adjacency: Record<string, Record<string, number>> = {};
  const degrees: Record<string, number> = {};

  for (const exam of exams) {
    examMap.set(exam.id, exam);
    adjacency[exam.id] = {};
    degrees[exam.id] = 0;
  }

  // Track shared students for each unordered pair (u < v)
  const pairStudents = new Map<string, string[]>();
  let totalRegistrations = 0;

  for (const student of students) {
    const validIds = Array.from(
      new Set(student.enrolledExamIds.filter((id) => examMap.has(id)))
    );
    totalRegistrations += validIds.length;

    for (let i = 0; i < validIds.length; i++) {
      for (let j = i + 1; j < validIds.length; j++) {
        const a = validIds[i];
        const b = validIds[j];
        const key = a < b ? `${a}::${b}` : `${b}::${a}`;
        const list = pairStudents.get(key);
        if (list) {
          list.push(student.id);
        } else {
          pairStudents.set(key, [student.id]);
        }
      }
    }
  }

  const edges: ConflictEdge[] = [];
  for (const [key, sharedStudentIds] of pairStudents.entries()) {
    const [source, target] = key.split('::');
    const count = sharedStudentIds.length;
    adjacency[source][target] = count;
    adjacency[target][source] = count;
    degrees[source] += 1;
    degrees[target] += 1;
    edges.push({
      source,
      target,
      sharedStudentCount: count,
      sharedStudentIds,
    });
  }

  // Sort edges descending by shared student count for bottleneck inspection
  edges.sort((a, b) => b.sharedStudentCount - a.sharedStudentCount);

  const n = exams.length;
  const e = edges.length;
  const maxPossibleEdges = n > 1 ? (n * (n - 1)) / 2 : 1;
  const density = n > 1 ? e / maxPossibleEdges : 0;

  let maxDegree = 0;
  let degreeSum = 0;
  for (const exam of exams) {
    const deg = degrees[exam.id] ?? 0;
    if (deg > maxDegree) maxDegree = deg;
    degreeSum += deg;
  }
  const avgDegree = n > 0 ? degreeSum / n : 0;

  // Count connected components via BFS
  const visited = new Set<string>();
  let connectedComponents = 0;
  for (const exam of exams) {
    if (visited.has(exam.id)) continue;
    connectedComponents += 1;
    const queue = [exam.id];
    visited.add(exam.id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const neighbor of Object.keys(adjacency[curr] || {})) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
  }

  // Estimate a greedy max clique size as a lower bound on the chromatic number
  const chromaticLowerBound = estimateMaxCliqueSize(exams, adjacency, degrees);

  return {
    vertices: exams,
    edges,
    adjacency,
    degrees,
    metrics: {
      vertexCount: n,
      edgeCount: e,
      density,
      maxDegree,
      avgDegree,
      connectedComponents,
      chromaticLowerBound,
      totalRegistrations,
    },
  };
}

function estimateMaxCliqueSize(
  exams: Exam[],
  adjacency: Record<string, Record<string, number>>,
  degrees: Record<string, number>
): number {
  if (exams.length === 0) return 0;
  const sorted = [...exams].sort((a, b) => (degrees[b.id] ?? 0) - (degrees[a.id] ?? 0));
  let best = 1;

  // Check greedy cliques seeded from top-degree vertices
  const seeds = sorted.slice(0, Math.min(25, sorted.length));
  for (const seed of seeds) {
    const clique = [seed.id];
    const candidates = sorted.filter(
      (v) => v.id !== seed.id && adjacency[seed.id]?.[v.id] !== undefined
    );
    for (const cand of candidates) {
      if (clique.every((member) => adjacency[member]?.[cand.id] !== undefined)) {
        clique.push(cand.id);
      }
    }
    if (clique.length > best) best = clique.length;
  }
  return best;
}

/**
 * Independently audits every student's enrolled exams against the generated
 * slot assignment to verify zero overlapping examinations and count same-day fatigue.
 */
export function verifyStudentConflicts(
  exams: Exam[],
  students: Student[],
  colorAssignment: Record<string, number>,
  slotsPerDay = 2
): ConflictCheckResult {
  const examCodeMap = new Map<string, string>();
  for (const exam of exams) {
    examCodeMap.set(exam.id, exam.code);
  }

  const conflicts: StudentConflictItem[] = [];
  let sameDayBackToBackCount = 0;

  for (const student of students) {
    const slotBuckets = new Map<number, string[]>();
    const daySlots = new Map<number, Set<number>>();

    for (const examId of student.enrolledExamIds) {
      const slot = colorAssignment[examId];
      if (slot === undefined) continue;
      const code = examCodeMap.get(examId) ?? examId;
      const arr = slotBuckets.get(slot);
      if (arr) {
        if (!arr.includes(code)) arr.push(code);
      } else {
        slotBuckets.set(slot, [code]);
      }

      const day = Math.floor(slot / Math.max(1, slotsPerDay));
      const set = daySlots.get(day) ?? new Set<number>();
      set.add(slot);
      daySlots.set(day, set);
    }

    for (const [slotIndex, examCodes] of slotBuckets.entries()) {
      if (examCodes.length > 1) {
        conflicts.push({
          studentId: student.id,
          studentName: student.name,
          slotIndex,
          examCodes,
        });
      }
    }

    for (const slotsInDay of daySlots.values()) {
      if (slotsInDay.size > 1) {
        sameDayBackToBackCount += 1;
      }
    }
  }

  return {
    isConflictFree: conflicts.length === 0,
    totalConflicts: conflicts.length,
    sameDayBackToBackCount,
    conflicts,
  };
}
