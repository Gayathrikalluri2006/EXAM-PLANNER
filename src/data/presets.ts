import type { Classroom, DatasetPreset, Exam, Student } from '../types/exam';

const DEPARTMENTS = [
  { code: 'CS', name: 'Computer Science', subjects: ['Data Structures', 'Algorithms', 'Operating Systems', 'Database Systems', 'Computer Networks', 'Machine Learning', 'Compiler Design', 'Cloud Computing', 'Cyber Security', 'Software Engineering', 'AI Foundations', 'Distributed Systems'] },
  { code: 'EC', name: 'Electronics', subjects: ['Digital Logic', 'Signals & Systems', 'Microprocessors', 'VLSI Design', 'Embedded Systems', 'Control Systems', 'Analog Circuits', 'Communication Theory', 'RF Engineering', 'IoT Architecture'] },
  { code: 'ME', name: 'Mechanical', subjects: ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Manufacturing Tech', 'Heat Transfer', 'Robotics & Kinematics', 'CAD/CAM', 'Strength of Materials'] },
  { code: 'MA', name: 'Mathematics', subjects: ['Linear Algebra', 'Probability & Stats', 'Discrete Mathematics', 'Numerical Methods', 'Graph Theory', 'Optimization Techniques'] },
  { code: 'BA', name: 'Management', subjects: ['Operations Research', 'Engineering Economics', 'Sustainable Systems', 'Project Management', 'Business Analytics', 'Organizational Behavior'] },
];

const FIRST_NAMES = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Karthik', 'Meera', 'Vikram', 'Sneha', 'Arjun', 'Priya', 'Nikhil', 'Ishita', 'Rahul', 'Kavya', 'Siddharth', 'Neha', 'Aditya', 'Pooja', 'Varun', 'Tanvi'];
const LAST_NAMES = ['Sharma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Verma', 'Kulkarni', 'Gupta', 'Menon', 'Joshi', 'Rao', 'Singh', 'Das', 'Mehta'];

// Deterministic PRNG (Mulberry32) so presets are reproducible
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDefaultClassrooms(count = 12): Classroom[] {
  const rooms: Classroom[] = [
    { id: 'R1', roomCode: 'MAIN-101', building: 'Main Block', capacity: 120, energyKwPerHour: 6.8, isLab: false },
    { id: 'R2', roomCode: 'MAIN-102', building: 'Main Block', capacity: 100, energyKwPerHour: 5.9, isLab: false },
    { id: 'R3', roomCode: 'MAIN-201', building: 'Main Block', capacity: 80, energyKwPerHour: 4.8, isLab: false },
    { id: 'R4', roomCode: 'MAIN-202', building: 'Main Block', capacity: 60, energyKwPerHour: 3.9, isLab: false },
    { id: 'R5', roomCode: 'SCI-101', building: 'Science Wing', capacity: 90, energyKwPerHour: 5.2, isLab: false },
    { id: 'R6', roomCode: 'SCI-104', building: 'Science Wing', capacity: 55, energyKwPerHour: 3.5, isLab: false },
    { id: 'R7', roomCode: 'TECH-L1', building: 'Tech Center', capacity: 65, energyKwPerHour: 6.2, isLab: true },
    { id: 'R8', roomCode: 'TECH-L2', building: 'Tech Center', capacity: 50, energyKwPerHour: 5.4, isLab: true },
    { id: 'R9', roomCode: 'AUD-A', building: 'Central Hall', capacity: 160, energyKwPerHour: 8.5, isLab: false },
    { id: 'R10', roomCode: 'ENG-301', building: 'Engineering Block', capacity: 70, energyKwPerHour: 4.2, isLab: false },
    { id: 'R11', roomCode: 'ENG-302', building: 'Engineering Block', capacity: 45, energyKwPerHour: 3.1, isLab: false },
    { id: 'R12', roomCode: 'MGMT-105', building: 'Management Block', capacity: 75, energyKwPerHour: 4.4, isLab: false },
    { id: 'R13', roomCode: 'SCI-205', building: 'Science Wing', capacity: 60, energyKwPerHour: 3.8, isLab: false },
    { id: 'R14', roomCode: 'TECH-204', building: 'Tech Center', capacity: 85, energyKwPerHour: 5.1, isLab: false },
    { id: 'R15', roomCode: 'ENG-401', building: 'Engineering Block', capacity: 95, energyKwPerHour: 5.4, isLab: false },
    { id: 'R16', roomCode: 'AUD-B', building: 'Central Hall', capacity: 140, energyKwPerHour: 7.6, isLab: false },
    { id: 'R17', roomCode: 'MAIN-305', building: 'Main Block', capacity: 50, energyKwPerHour: 3.3, isLab: false },
    { id: 'R18', roomCode: 'MGMT-202', building: 'Management Block', capacity: 65, energyKwPerHour: 4.0, isLab: false },
  ];
  return rooms.slice(0, Math.max(4, Math.min(count, rooms.length)));
}

export function generateSyntheticDataset(
  examCount: number,
  studentCount: number,
  avgExamsPerStudent = 4,
  crossDeptProbability = 0.35,
  seed = 42
): { exams: Exam[]; students: Student[]; classrooms: Classroom[] } {
  const rng = createRng(seed);
  const exams: Exam[] = [];

  // Build exam list across departments
  let created = 0;
  let round = 0;
  while (created < examCount) {
    for (const dept of DEPARTMENTS) {
      if (created >= examCount) break;
      const baseName = dept.subjects[round % dept.subjects.length];
      const suffix = round >= dept.subjects.length ? ` II` : '';
      const courseNum = 201 + round * 10 + (created % 7);
      exams.push({
        id: `EX-${created + 1}`,
        code: `${dept.code}${courseNum}`,
        name: `${baseName}${suffix}`,
        department: dept.name,
        enrolledCount: 0, // computed from students
        durationHours: 3,
        requiresLab: baseName.includes('Lab') || baseName.includes('CAD') || (dept.code === 'CS' && round % 4 === 3),
      });
      created += 1;
    }
    round += 1;
  }

  // Group exams by department for realistic cohort enrollments
  const examsByDept = new Map<string, Exam[]>();
  for (const e of exams) {
    const arr = examsByDept.get(e.department) || [];
    arr.push(e);
    examsByDept.set(e.department, arr);
  }

  // Partition each department's exams into semester/year cohorts (2-3 exams per cohort)
  // so students share core cohort exams plus occasional cross-cohort electives.
  const cohorts: Exam[][] = [];
  for (const dept of DEPARTMENTS) {
    const list = examsByDept.get(dept.name) || [];
    const cohortSize = Math.max(2, Math.min(4, Math.ceil(list.length / 2)));
    for (let i = 0; i < list.length; i += cohortSize) {
      cohorts.push(list.slice(i, i + cohortSize));
    }
  }
  const safeCohorts = cohorts.filter((c) => c.length > 0);

  const students: Student[] = [];
  const enrollmentCounts = new Map<string, number>();

  for (let i = 0; i < studentCount; i++) {
    const cohort = safeCohorts[i % safeCohorts.length];
    const primaryDept = cohort[0]?.department || DEPARTMENTS[0].name;
    const deptPool = examsByDept.get(primaryDept) || exams;
    const targetCount = Math.max(
      2,
      Math.min(exams.length, avgExamsPerStudent + (rng() > 0.72 ? 1 : rng() < 0.25 ? -1 : 0))
    );

    const chosen = new Set<string>();
    // Enroll in core cohort exams first
    for (const coreExam of cohort) {
      if (chosen.size >= targetCount) break;
      chosen.add(coreExam.id);
    }

    // Add 1-2 electives from deterministic track pools so conflict density stays realistic (25-50%)
    let attempts = 0;
    while (chosen.size < targetCount && attempts < 12) {
      attempts += 1;
      const useCross = rng() < crossDeptProbability;
      if (useCross && safeCohorts.length > 1) {
        const neighborCohort = safeCohorts[(i + attempts) % safeCohorts.length];
        const pick = neighborCohort[Math.floor(rng() * Math.min(2, neighborCohort.length))];
        if (pick) chosen.add(pick.id);
      } else {
        const pick = deptPool[Math.floor(rng() * deptPool.length)];
        if (pick) chosen.add(pick.id);
      }
    }

    const enrolledExamIds = Array.from(chosen);
    for (const eid of enrolledExamIds) {
      enrollmentCounts.set(eid, (enrollmentCounts.get(eid) || 0) + 1);
    }

    const fn = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const ln = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    students.push({
      id: `STU-${String(i + 1).padStart(4, '0')}`,
      name: `${fn} ${ln}`,
      department: primaryDept,
      enrolledExamIds,
    });
  }

  // Update exact enrolledCount on each exam
  for (const exam of exams) {
    exam.enrolledCount = Math.max(12, enrollmentCounts.get(exam.id) || 0);
  }

  const roomCount = Math.max(5, Math.min(18, Math.ceil(examCount / 2.5)));
  return {
    exams,
    students,
    classrooms: buildDefaultClassrooms(roomCount),
  };
}

export const DATASET_PRESETS: DatasetPreset[] = [
  {
    id: 'small-dept',
    name: 'Small Engineering Dept (12 Exams)',
    description: '12 subjects, 140 students, 5 classrooms — ideal for inspecting step-by-step Backtracking search.',
    ...generateSyntheticDataset(12, 140, 3, 0.14, 101),
  },
  {
    id: 'dense-core',
    name: 'Honors & Core Cluster (18 Exams)',
    description: '18 subjects, 240 students, 8 classrooms — overlapping core prerequisites testing heuristic differences.',
    ...generateSyntheticDataset(18, 240, 4, 0.28, 512),
  },
  {
    id: 'sparse-electives',
    name: 'Open Electives & Liberal Arts (22 Exams)',
    description: '22 subjects, 260 students, 9 classrooms — sparse conflict edges enabling heavy parallel room packing.',
    ...generateSyntheticDataset(22, 260, 3, 0.08, 888),
  },
  {
    id: 'medium-faculty',
    name: 'Medium University Faculty (28 Exams)',
    description: '28 subjects across 5 departments, 420 students, 12 classrooms — showcases Greedy vs. Backtracking & room packing.',
    ...generateSyntheticDataset(28, 420, 4, 0.18, 2026),
  },
  {
    id: 'large-campus',
    name: 'Large Multi-Dept Campus (55 Exams)',
    description: '55 subjects, 950 students, 18 classrooms — stress-tests scalability, campus hours, and energy optimization.',
    ...generateSyntheticDataset(55, 950, 4, 0.22, 777),
  },
];
