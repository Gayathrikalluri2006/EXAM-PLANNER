import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Classroom,
  ConflictGraph,
  Exam,
  RegistrationRequest,
  ScheduleConfig,
  SolverResult,
  Student,
  StudentNotification,
} from '../types/exam';
import { DATASET_PRESETS, buildDefaultClassrooms } from '../data/presets';
import { runAllSolvers } from '../algorithms/solverEngine';
import { applySmartRegistration, type SmartEntryInput } from '../algorithms/smartAutoEngine';

export type PortalTab = 'slide-1' | 'slide-2' | 'slide-3' | 'slide-4' | 'slide-5';
export type UserRole = 'guest' | 'college' | 'student';

const STORAGE_KEY = 'ecoshedu_state_v1';

interface PersistedData {
  datasetId: string;
  datasetName: string;
  exams: Exam[];
  students: Student[];
  classrooms: Classroom[];
  requests: RegistrationRequest[];
  notifications: StudentNotification[];
}

interface ExamStoreContextValue {
  userRole: UserRole;
  loggedInName: string;
  loggedInStudentId: string | null;
  activeTab: PortalTab;
  slideDirection: 'next' | 'prev';
  setActiveTab: (tab: PortalTab) => void;
  goToNextSlide: () => void;
  goToPrevSlide: () => void;

  loginAsCollege: (adminName?: string) => void;
  loginAsStudent: (studentName: string) => void;
  logout: () => void;

  darkMode: boolean;
  toggleDarkMode: () => void;

  datasetId: string;
  datasetName: string;
  exams: Exam[];
  students: Student[];
  classrooms: Classroom[];
  requests: RegistrationRequest[];
  notifications: StudentNotification[];
  config: ScheduleConfig;
  setConfig: React.Dispatch<React.SetStateAction<ScheduleConfig>>;

  activeAlgorithm: 'greedy' | 'backtracking';
  setActiveAlgorithm: (alg: 'greedy' | 'backtracking') => void;
  graph: ConflictGraph;
  greedyResult: SolverResult;
  backtrackingResult: SolverResult;
  activeResult: SolverResult;

  runSolver: (overrideConfig?: ScheduleConfig) => void;
  loadPreset: (presetId: string) => void;
  registerCourseBatch: (input: SmartEntryInput) => {
    createdSubjects: string[];
    linkedStudentName: string | null;
  };
  deleteExam: (examId: string) => void;
  deleteStudent: (studentId: string) => void;
  requestCourseRegistration: (studentId: string, examId: string) => void;
  withdrawStudentCourse: (studentId: string, examId: string) => void;
  acceptRegistrationRequest: (requestId: string) => void;
  rejectRegistrationRequest: (requestId: string) => void;
  deleteRegistrationRequest: (requestId: string) => void;
  markNotificationsRead: (studentId: string) => void;
  startFreshWorkspace: () => void;
}

const SLIDE_ORDER: PortalTab[] = ['slide-1', 'slide-2', 'slide-3', 'slide-4', 'slide-5'];

const DEFAULT_PRESET =
  DATASET_PRESETS.find((p) => p.id === 'sparse-electives') ?? DATASET_PRESETS[0];

const DEFAULT_CONFIG: ScheduleConfig = {
  slotsPerDay: 2,
  startDate: '2026-12-07',
  slotDurationHours: 3,
  enforceRoomCapacity: true,
  strictLabMatching: false,
  roomAllocationStrategy: 'best-fit',
  greedyHeuristic: 'welsh-powell',
  maxBacktrackingMs: 600,
  campusOverheadKwPerSlot: 42,
  co2KgPerKwh: 0.42,
};

function loadInitialData(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedData;
      if (Array.isArray(parsed.exams) && Array.isArray(parsed.students) && Array.isArray(parsed.classrooms)) {
        return {
          datasetId: parsed.datasetId || DEFAULT_PRESET.id,
          datasetName: parsed.datasetName || DEFAULT_PRESET.name,
          exams: parsed.exams,
          students: parsed.students,
          classrooms: parsed.classrooms,
          requests: Array.isArray(parsed.requests) ? parsed.requests : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    datasetId: DEFAULT_PRESET.id,
    datasetName: DEFAULT_PRESET.name,
    exams: DEFAULT_PRESET.exams,
    students: DEFAULT_PRESET.students,
    classrooms: DEFAULT_PRESET.classrooms,
    requests: [],
    notifications: [],
  };
}

const ExamStoreContext = createContext<ExamStoreContextValue | null>(null);

export const ExamStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialData = useMemo(() => loadInitialData(), []);

  const [userRole, setUserRole] = useState<UserRole>('guest');
  const [loggedInName, setLoggedInName] = useState<string>('');
  const [loggedInStudentId, setLoggedInStudentId] = useState<string | null>(null);
  const [activeTab, setActiveTabState] = useState<PortalTab>('slide-1');
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('ecosched_dark');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const [datasetId, setDatasetId] = useState<string>(initialData.datasetId);
  const [datasetName, setDatasetName] = useState<string>(initialData.datasetName);
  const [exams, setExams] = useState<Exam[]>(initialData.exams);
  const [students, setStudents] = useState<Student[]>(initialData.students);
  const [classrooms, setClassrooms] = useState<Classroom[]>(initialData.classrooms);
  const [requests, setRequests] = useState<RegistrationRequest[]>(initialData.requests);
  const [notifications, setNotifications] = useState<StudentNotification[]>(initialData.notifications);
  const [config, setConfig] = useState<ScheduleConfig>(DEFAULT_CONFIG);
  const [activeAlgorithm, setActiveAlgorithm] = useState<'greedy' | 'backtracking'>('backtracking');

  const initialSolve = useMemo(
    () => runAllSolvers(initialData.exams, initialData.students, initialData.classrooms, DEFAULT_CONFIG),
    [initialData]
  );

  const [graph, setGraph] = useState<ConflictGraph>(initialSolve.graph);
  const [greedyResult, setGreedyResult] = useState<SolverResult>(initialSolve.greedy);
  const [backtrackingResult, setBacktrackingResult] = useState<SolverResult>(initialSolve.backtracking);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('ecosched_dark', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      const payload: PersistedData = {
        datasetId,
        datasetName,
        exams,
        students,
        classrooms,
        requests,
        notifications,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [datasetId, datasetName, exams, students, classrooms, requests, notifications]);

  const setActiveTab = useCallback(
    (nextTab: PortalTab) => {
      const currIdx = SLIDE_ORDER.indexOf(activeTab);
      const nextIdx = SLIDE_ORDER.indexOf(nextTab);
      setSlideDirection(nextIdx >= currIdx ? 'next' : 'prev');
      setActiveTabState(nextTab);
    },
    [activeTab]
  );

  const goToNextSlide = useCallback(() => {
    const idx = SLIDE_ORDER.indexOf(activeTab);
    if (idx < SLIDE_ORDER.length - 1) {
      setSlideDirection('next');
      setActiveTabState(SLIDE_ORDER[idx + 1]);
    }
  }, [activeTab]);

  const goToPrevSlide = useCallback(() => {
    const idx = SLIDE_ORDER.indexOf(activeTab);
    if (idx > 0) {
      setSlideDirection('prev');
      setActiveTabState(SLIDE_ORDER[idx - 1]);
    }
  }, [activeTab]);

  const toggleDarkMode = useCallback(() => setDarkMode((prev) => !prev), []);

  const solveAndCommit = useCallback(
    (
      nextExams: Exam[],
      nextStudents: Student[],
      nextRooms: Classroom[],
      nextConfig: ScheduleConfig
    ) => {
      const out = runAllSolvers(nextExams, nextStudents, nextRooms, nextConfig);
      setGraph(out.graph);
      setGreedyResult(out.greedy);
      setBacktrackingResult(out.backtracking);
      return out;
    },
    []
  );

  const runSolver = useCallback(
    (overrideConfig?: ScheduleConfig) => {
      solveAndCommit(exams, students, classrooms, overrideConfig ?? config);
    },
    [exams, students, classrooms, config, solveAndCommit]
  );

  const loginAsCollege = useCallback((adminName = 'Examination Controller') => {
    setUserRole('college');
    setLoggedInName(adminName.trim() || 'Examination Controller');
    setLoggedInStudentId(null);
    setSlideDirection('next');
    setActiveTabState('slide-1');
  }, []);

  const loginAsStudent = useCallback(
    (studentName: string) => {
      const cleanName = studentName.trim() || students[0]?.name || 'Aarav Sharma';
      const existing = students.find(
        (s) =>
          s.name.toLowerCase() === cleanName.toLowerCase() ||
          s.id.toLowerCase() === cleanName.toLowerCase()
      );
      if (existing) {
        setUserRole('student');
        setLoggedInName(existing.name);
        setLoggedInStudentId(existing.id);
        setSlideDirection('next');
        setActiveTabState('slide-1');
        return;
      }

      // Register brand new student account with 0 courses yet (or ready to request courses!)
      const newStu: Student = {
        id: `STU-${String(students.length + 1).padStart(4, '0')}`,
        name: cleanName,
        department: exams[0]?.department || 'General Studies',
        enrolledExamIds: [],
      };
      const welcomeNotif: StudentNotification = {
        id: `NOTIF-${Date.now()}`,
        studentId: newStu.id,
        studentName: newStu.name,
        title: 'Welcome to EcoShedu Student Portal',
        message:
          'Go to Slide 2 (Register for Courses) to request courses. Once the College Admin accepts your registration, your allotted time slot and classroom number will appear here!',
        type: 'info',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      setStudents((prev) => [...prev, newStu]);
      setNotifications((prev) => [welcomeNotif, ...prev]);
      setUserRole('student');
      setLoggedInName(newStu.name);
      setLoggedInStudentId(newStu.id);
      setSlideDirection('next');
      setActiveTabState('slide-1');
    },
    [students, exams]
  );

  const logout = useCallback(() => {
    setUserRole('guest');
    setLoggedInName('');
    setLoggedInStudentId(null);
    setActiveTabState('slide-1');
  }, []);

  const loadPreset = useCallback(
    (presetId: string) => {
      const found = DATASET_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      setDatasetId(found.id);
      setDatasetName(found.name);
      setExams(found.exams);
      setStudents(found.students);
      setClassrooms(found.classrooms);
      setRequests([]);
      setNotifications([]);
      solveAndCommit(found.exams, found.students, found.classrooms, config);
    },
    [config, solveAndCommit]
  );

  const registerCourseBatch = useCallback(
    (input: SmartEntryInput) => {
      const res = applySmartRegistration({ exams, students, classrooms }, input);
      setDatasetId('custom-user');
      setDatasetName(`University Schedule (${res.exams.length} Courses)`);
      setExams(res.exams);
      setStudents(res.students);
      setClassrooms(res.classrooms);
      solveAndCommit(res.exams, res.students, res.classrooms, config);
      return {
        createdSubjects: res.createdSubjects,
        linkedStudentName: res.linkedStudentName,
      };
    },
    [exams, students, classrooms, config, solveAndCommit]
  );

  const deleteExam = useCallback(
    (examId: string) => {
      const nextExams = exams.filter((e) => e.id !== examId);
      const nextStudents = students.map((s) => ({
        ...s,
        enrolledExamIds: s.enrolledExamIds.filter((id) => id !== examId),
      }));
      setExams(nextExams);
      setStudents(nextStudents);
      setRequests((prev) => prev.filter((r) => r.examId !== examId));
      solveAndCommit(nextExams, nextStudents, classrooms, config);
    },
    [exams, students, classrooms, config, solveAndCommit]
  );

  const deleteStudent = useCallback(
    (studentId: string) => {
      const target = students.find((s) => s.id === studentId);
      const nextStudents = students.filter((s) => s.id !== studentId);
      const dropSet = new Set(target?.enrolledExamIds ?? []);
      const nextExams = exams.map((e) =>
        dropSet.has(e.id) ? { ...e, enrolledCount: Math.max(0, e.enrolledCount - 1) } : e
      );
      setStudents(nextStudents);
      setExams(nextExams);
      setRequests((prev) => prev.filter((r) => r.studentId !== studentId));
      solveAndCommit(nextExams, nextStudents, classrooms, config);
    },
    [exams, students, classrooms, config, solveAndCommit]
  );

  const requestCourseRegistration = useCallback(
    (studentId: string, examId: string) => {
      const stu = students.find((s) => s.id === studentId);
      const exam = exams.find((e) => e.id === examId);
      if (!stu || !exam) return;
      if (stu.enrolledExamIds.includes(examId)) return;

      const alreadyPending = requests.some(
        (r) => r.studentId === studentId && r.examId === examId && r.status === 'pending'
      );
      if (alreadyPending) return;

      const req: RegistrationRequest = {
        id: `REQ-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        studentId: stu.id,
        studentName: stu.name,
        department: exam.department,
        examId: exam.id,
        examCode: exam.code,
        examName: exam.name,
        status: 'pending',
        requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setRequests((prev) => [req, ...prev]);
    },
    [students, exams, requests]
  );

  const withdrawStudentCourse = useCallback(
    (studentId: string, examId: string) => {
      const nextStudents = students.map((s) =>
        s.id === studentId
          ? { ...s, enrolledExamIds: s.enrolledExamIds.filter((id) => id !== examId) }
          : s
      );
      const nextExams = exams.map((e) =>
        e.id === examId ? { ...e, enrolledCount: Math.max(0, e.enrolledCount - 1) } : e
      );
      setStudents(nextStudents);
      setExams(nextExams);
      setRequests((prev) =>
        prev.filter((r) => !(r.studentId === studentId && r.examId === examId))
      );
      solveAndCommit(nextExams, nextStudents, classrooms, config);
    },
    [students, exams, classrooms, config, solveAndCommit]
  );

  const acceptRegistrationRequest = useCallback(
    (requestId: string) => {
      const req = requests.find((r) => r.id === requestId);
      if (!req) return;

      const nextStudents = students.map((s) => {
        if (s.id !== req.studentId) return s;
        if (s.enrolledExamIds.includes(req.examId)) return s;
        return { ...s, enrolledExamIds: [...s.enrolledExamIds, req.examId] };
      });
      const nextExams = exams.map((e) =>
        e.id === req.examId ? { ...e, enrolledCount: e.enrolledCount + 1 } : e
      );

      // Re-run graph colouring & classroom allocation immediately!
      const solved = solveAndCommit(nextExams, nextStudents, classrooms, config);
      const result = activeAlgorithm === 'greedy' ? solved.greedy : solved.backtracking;
      const slotIdx = result.colorAssignment[req.examId] ?? 0;
      const slotObj = result.slots.find((s) => s.slotIndex === slotIdx);
      const roomObj = slotObj?.assignments.find((a) => a.examId === req.examId);

      setStudents(nextStudents);
      setExams(nextExams);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'accepted',
                resolvedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              }
            : r
        )
      );

      const notif: StudentNotification = {
        id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        studentId: req.studentId,
        studentName: req.studentName,
        title: `Accepted: ${req.examCode} — ${req.examName}`,
        message: `College accepted your course registration! Allotted Slot ${slotIdx + 1} (${slotObj?.dateLabel ?? 'Scheduled'}, ${slotObj?.periodLabel ?? ''}) in Classroom ${roomObj?.roomCode ?? 'Assigned Hall'} (${roomObj?.building ?? ''}).`,
        type: 'accepted',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    },
    [requests, students, exams, classrooms, config, activeAlgorithm, solveAndCommit]
  );

  const rejectRegistrationRequest = useCallback(
    (requestId: string) => {
      const req = requests.find((r) => r.id === requestId);
      if (!req) return;
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'rejected',
                resolvedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              }
            : r
        )
      );
      const notif: StudentNotification = {
        id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        studentId: req.studentId,
        studentName: req.studentName,
        title: `Declined: ${req.examCode} — ${req.examName}`,
        message: `Your registration request for ${req.examCode} (${req.examName}) was declined by the Examination Controller.`,
        type: 'rejected',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    },
    [requests]
  );

  const deleteRegistrationRequest = useCallback((requestId: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
  }, []);

  const markNotificationsRead = useCallback((studentId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.studentId === studentId ? { ...n, read: true } : n))
    );
  }, []);

  const startFreshWorkspace = useCallback(() => {
    const rooms = buildDefaultClassrooms(6);
    setDatasetId('custom-user');
    setDatasetName('Custom Course Schedule');
    setExams([]);
    setStudents([]);
    setClassrooms(rooms);
    setRequests([]);
    setNotifications([]);
    solveAndCommit([], [], rooms, config);
  }, [config, solveAndCommit]);

  const activeResult = activeAlgorithm === 'greedy' ? greedyResult : backtrackingResult;

  const value: ExamStoreContextValue = {
    userRole,
    loggedInName,
    loggedInStudentId,
    activeTab,
    slideDirection,
    setActiveTab,
    goToNextSlide,
    goToPrevSlide,
    loginAsCollege,
    loginAsStudent,
    logout,
    darkMode,
    toggleDarkMode,
    datasetId,
    datasetName,
    exams,
    students,
    classrooms,
    requests,
    notifications,
    config,
    setConfig,
    activeAlgorithm,
    setActiveAlgorithm,
    graph,
    greedyResult,
    backtrackingResult,
    activeResult,
    runSolver,
    loadPreset,
    registerCourseBatch,
    deleteExam,
    deleteStudent,
    requestCourseRegistration,
    withdrawStudentCourse,
    acceptRegistrationRequest,
    rejectRegistrationRequest,
    deleteRegistrationRequest,
    markNotificationsRead,
    startFreshWorkspace,
  };

  return <ExamStoreContext.Provider value={value}>{children}</ExamStoreContext.Provider>;
};

export function useExamStore() {
  const ctx = useContext(ExamStoreContext);
  if (!ctx) throw new Error('useExamStore must be used inside ExamStoreProvider');
  return ctx;
}
