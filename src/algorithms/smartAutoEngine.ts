import { buildDefaultClassrooms } from '../data/presets';
import type { Classroom, Exam, Student } from '../types/exam';

const AUTO_FIRST = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Karthik', 'Meera', 'Vikram', 'Sneha', 'Arjun', 'Priya', 'Nikhil', 'Ishita', 'Rahul', 'Kavya'];
const AUTO_LAST = ['Sharma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Verma', 'Kulkarni', 'Gupta', 'Menon', 'Joshi', 'Rao', 'Singh'];

export interface SmartEntryInput {
  studentName?: string;
  subjectsText: string;
  registrationsCount?: number;
}

export function inferSubjectMeta(
  rawName: string,
  existingExams: Exam[]
): { code: string; name: string; department: string; requiresLab: boolean } {
  const name = rawName.trim();
  const lower = name.toLowerCase();

  let department = 'General Studies';
  let prefix = 'GS';

  if (/(computer|data|algo|os\b|operating|database|sql|network|ai\b|ml\b|machine|cloud|software|python|java|web|cyber|compiler|coding|program)/.test(lower)) {
    department = 'Computer Science';
    prefix = 'CS';
  } else if (/(circuit|vlsi|signal|micro|electron|embedded|iot|sensor|digital|analog|rf\b|comm)/.test(lower)) {
    department = 'Electronics';
    prefix = 'EC';
  } else if (/(thermo|fluid|machine|cad|mech|robot|heat|strength|manufactur)/.test(lower)) {
    department = 'Mechanical';
    prefix = 'ME';
  } else if (/(math|calc|algebra|prob|stat|discrete|graph|numeric|geometry|trigo)/.test(lower)) {
    department = 'Mathematics';
    prefix = 'MA';
  } else if (/(econ|manage|business|finance|project|operation|market|account)/.test(lower)) {
    department = 'Management';
    prefix = 'BA';
  } else {
    const letters = name.replace(/[^a-zA-Z]/g, '').toUpperCase();
    prefix = (letters.slice(0, 2) || 'SB').padEnd(2, 'X');
  }

  const requiresLab = /(lab|program|coding|python|java|cad|practical)/.test(lower);

  const usedCodes = new Set(existingExams.map((e) => e.code.toUpperCase()));
  let num = 101;
  while (usedCodes.has(`${prefix}${num}`)) {
    num += 1;
  }

  return {
    code: `${prefix}${num}`,
    name,
    department,
    requiresLab,
  };
}

/**
 * Automates subject creation, course codes, departments, student enrollments,
 * cross-subject conflict edges, and classroom provisioning from minimal user input
 * (only Student Name, Subject(s), and/or Number of Registrations Done).
 */
export function applySmartRegistration(
  current: { exams: Exam[]; students: Student[]; classrooms: Classroom[] },
  input: SmartEntryInput
): {
  exams: Exam[];
  students: Student[];
  classrooms: Classroom[];
  createdSubjects: string[];
  linkedStudentName: string | null;
} {
  const nextExams = current.exams.map((e) => ({ ...e }));
  const nextStudents = current.students.map((s) => ({
    ...s,
    enrolledExamIds: [...s.enrolledExamIds],
  }));

  const subjectTokens = input.subjectsText
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (subjectTokens.length === 0) {
    return {
      exams: nextExams,
      students: nextStudents,
      classrooms: current.classrooms,
      createdSubjects: [],
      linkedStudentName: null,
    };
  }

  const targetExams: Exam[] = [];
  const createdSubjects: string[] = [];

  for (const token of subjectTokens) {
    const existing = nextExams.find(
      (e) =>
        e.name.toLowerCase() === token.toLowerCase() ||
        e.code.toLowerCase() === token.toLowerCase()
    );
    if (existing) {
      targetExams.push(existing);
    } else {
      const meta = inferSubjectMeta(token, nextExams);
      const created: Exam = {
        id: `EX-${Date.now()}-${nextExams.length + 1}`,
        code: meta.code,
        name: meta.name,
        department: meta.department,
        enrolledCount: 0,
        durationHours: 3,
        requiresLab: meta.requiresLab,
      };
      nextExams.push(created);
      targetExams.push(created);
      createdSubjects.push(`${created.code} (${created.name})`);
    }
  }

  const trimmedStudent = input.studentName?.trim() || '';
  let linkedStudentName: string | null = null;

  if (trimmedStudent) {
    linkedStudentName = trimmedStudent;
    let stu = nextStudents.find(
      (s) => s.name.toLowerCase() === trimmedStudent.toLowerCase()
    );
    if (!stu) {
      stu = {
        id: `STU-${String(nextStudents.length + 1).padStart(4, '0')}`,
        name: trimmedStudent,
        department: targetExams[0]?.department || 'General Studies',
        enrolledExamIds: [],
      };
      nextStudents.push(stu);
    }
    for (const exam of targetExams) {
      if (!stu.enrolledExamIds.includes(exam.id)) {
        stu.enrolledExamIds.push(exam.id);
      }
    }
  }

  // If number of registrations done is specified, automatically populate student registrations
  // up to that exact count with realistic partial overlap across existing subjects
  const regCount =
    typeof input.registrationsCount === 'number' && Number.isFinite(input.registrationsCount)
      ? Math.max(0, Math.floor(input.registrationsCount))
      : 0;

  if (regCount > 0) {
    for (const exam of targetExams) {
      const currentlyEnrolled = nextStudents.filter((s) =>
        s.enrolledExamIds.includes(exam.id)
      );
      let needed = regCount - currentlyEnrolled.length;

      if (needed > 0) {
        // Reuse up to ~35% of existing students (preferring students with < 5 exams)
        // so conflict edges form naturally without turning the graph into a dense clique
        const reuseQuota = Math.min(needed, Math.floor(regCount * 0.35));
        let reused = 0;
        for (const s of nextStudents) {
          if (reused >= reuseQuota) break;
          if (!s.enrolledExamIds.includes(exam.id) && s.enrolledExamIds.length < 5) {
            s.enrolledExamIds.push(exam.id);
            reused += 1;
            needed -= 1;
          }
        }

        // Synthesize remaining students cleanly
        for (let i = 0; i < needed; i++) {
          const idx = nextStudents.length;
          const fn = AUTO_FIRST[idx % AUTO_FIRST.length];
          const ln = AUTO_LAST[(idx * 3) % AUTO_LAST.length];
          nextStudents.push({
            id: `STU-${String(idx + 1).padStart(4, '0')}`,
            name: `${fn} ${ln} ${idx + 1}`,
            department: exam.department,
            enrolledExamIds: [exam.id],
          });
        }
      }
    }
  }

  // Recalculate exact enrolledCount for every exam
  const countMap = new Map<string, number>();
  for (const s of nextStudents) {
    for (const eid of s.enrolledExamIds) {
      countMap.set(eid, (countMap.get(eid) || 0) + 1);
    }
  }
  for (const exam of nextExams) {
    const actual = countMap.get(exam.id) || 0;
    exam.enrolledCount = actual > 0 ? actual : Math.max(1, regCount);
  }

  // Auto-provision classrooms if empty or insufficient for new exam scale
  const neededRooms = Math.max(5, Math.min(18, Math.ceil(nextExams.length / 2)));
  let nextRooms =
    current.classrooms.length >= neededRooms
      ? current.classrooms
      : buildDefaultClassrooms(neededRooms);

  const maxEnrolled = nextExams.reduce((m, e) => Math.max(m, e.enrolledCount), 0);
  const maxRoomCap = nextRooms.reduce((m, r) => Math.max(m, r.capacity), 0);
  if (maxEnrolled > maxRoomCap) {
    nextRooms = [
      ...nextRooms,
      {
        id: `R-AUTO-${Date.now()}`,
        roomCode: `HALL-${maxEnrolled}`,
        building: 'Central Exam Complex',
        capacity: Math.ceil(maxEnrolled / 10) * 10 + 10,
        energyKwPerHour: 7.5,
        isLab: false,
      },
    ];
  }

  return {
    exams: nextExams,
    students: nextStudents,
    classrooms: nextRooms,
    createdSubjects,
    linkedStudentName,
  };
}
