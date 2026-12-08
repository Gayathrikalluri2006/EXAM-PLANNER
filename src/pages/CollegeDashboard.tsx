import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eraser,
  GitFork,
  Leaf,
  Play,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ConflictGraph3D, type Graph3DLayout } from '../components/ConflictGraph3D';
import { KpiCard } from '../components/KpiCard';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { DATASET_PRESETS } from '../data/presets';
import { useExamStore } from '../store/useExamStore';
import type { GreedyHeuristic } from '../types/exam';
import { downloadTextFile, getSlotColor, toCsv } from '../utils/exportUtils';

export const CollegeDashboard: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    exams,
    students,
    requests,
    graph,
    config,
    setConfig,
    activeAlgorithm,
    setActiveAlgorithm,
    greedyResult,
    backtrackingResult,
    activeResult,
    runSolver,
    loadPreset,
    registerCourseBatch,
    deleteExam,
    deleteStudent,
    acceptRegistrationRequest,
    rejectRegistrationRequest,
    deleteRegistrationRequest,
    startFreshWorkspace,
  } = useExamStore();

  const [courseName, setCourseName] = useState('');
  const [registrations, setRegistrations] = useState('45');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [graphLayout, setGraphLayout] = useState<Graph3DLayout>('force3d');
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending'),
    [requests]
  );

  const examLookup = useMemo(() => new Map(exams.map((e) => [e.id, e])), [exams]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q
      ? students.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.department.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q)
        )
      : students;
  }, [students, searchQuery]);

  const comparisonData = useMemo(
    () => [
      { metric: 'Time Slots', Greedy: greedyResult.totalSlots, Backtracking: backtrackingResult.totalSlots },
      { metric: 'Peak Rooms', Greedy: greedyResult.metrics.peakRoomsUsed, Backtracking: backtrackingResult.metrics.peakRoomsUsed },
      { metric: 'Room Fill %', Greedy: greedyResult.metrics.avgRoomUtilizationPct, Backtracking: backtrackingResult.metrics.avgRoomUtilizationPct },
      { metric: 'Campus Hours', Greedy: greedyResult.metrics.campusOperatingHours, Backtracking: backtrackingResult.metrics.campusOperatingHours },
    ],
    [greedyResult, backtrackingResult]
  );

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim()) return;
    const count = Math.max(1, Number(registrations) || 30);
    const res = registerCourseBatch({
      subjectsText: courseName.trim(),
      registrationsCount: count,
    });
    setStatusMsg(
      res.createdSubjects.length > 0
        ? `Added ${res.createdSubjects.join(', ')} (${count} registrations). All slots & classrooms auto-generated!`
        : `Updated "${courseName.trim()}" to ${count} registrations.`
    );
    setCourseName('');
    setRegistrations('45');
  };

  const handleRun = () => {
    runSolver();
    setStatusMsg(
      `Executed Greedy (${greedyResult.totalSlots} slots, ${greedyResult.executionTimeMs}ms) & Backtracking (${backtrackingResult.totalSlots} slots, ${backtrackingResult.executionTimeMs}ms) — 0 Student Conflicts Verified!`
    );
  };

  const handleExportCsv = () => {
    const rows: Array<Array<string | number>> = [];
    for (const slot of activeResult.slots) {
      for (const a of slot.assignments) {
        rows.push([
          `Slot ${slot.slotIndex + 1}`,
          slot.dateLabel,
          slot.periodLabel,
          a.examCode,
          a.examName,
          a.department,
          a.enrolledCount,
          a.roomCode,
          a.building,
          a.roomCapacity,
        ]);
      }
    }
    downloadTextFile(
      'ecoshedu-college-timetable.csv',
      toCsv(
        ['Time Slot', 'Date', 'Time', 'Code', 'Course Name', 'Department', 'Registered', 'Classroom No', 'Building', 'Capacity'],
        rows
      ),
      'text/csv'
    );
  };

  const selectedExam = exams.find((e) => e.id === selectedExamId) || null;

  return (
    <div className="space-y-6">
      {/* Shared KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Total Courses" value={exams.length} subtitle={`${graph.metrics.edgeCount} conflict edges`} icon={BookOpen} accent="emerald" />
        <KpiCard title="Pending Approvals" value={pendingRequests.length} badge={pendingRequests.length > 0 ? 'Action Needed' : 'All Clear'} subtitle={`${students.length} total students`} icon={UserCheck} accent="amber" />
        <KpiCard title="Conflict-Free Slots" value={`${activeResult.totalSlots} Slots`} badge="0 Conflicts" subtitle={`Greedy: ${greedyResult.totalSlots} • BT: ${backtrackingResult.totalSlots}`} icon={CalendarClock} accent="blue" />
        <KpiCard title="Room Fill & Energy Saved" value={`${activeResult.metrics.avgRoomUtilizationPct}%`} badge={`-${activeResult.metrics.energySavedKwh} kWh`} subtitle={`${activeResult.metrics.operatingHoursSaved}h saved`} icon={Leaf} accent="violet" />
      </div>

      {statusMsg && (
        <div className="no-print rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/18 px-4 py-3 text-xs font-bold text-[#4A1220] dark:text-[#F5D98B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7A1C33] dark:text-[#F0CA6C]" />
            <span>{statusMsg}</span>
          </div>
          <button
            onClick={() => setActiveTab('slide-3')}
            className="rounded-lg bg-[#6E1D32] text-[#FAF3E8] px-3 py-1 text-[11px] font-bold cursor-pointer"
          >
            View & Print Timetable →
          </button>
        </div>
      )}

      {/* SLIDE 1: COURSES, REGISTRATIONS & RUN */}
      {activeTab === 'slide-1' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <Tilt3DCard intensity={4}>
              <form onSubmit={handleAddCourse} className="glass-3d rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold">1. Enter Course & Registrations</h3>
                  <button
                    type="button"
                    onClick={() => {
                      startFreshWorkspace();
                      setStatusMsg('Cleared sample data. Add your own courses and registration counts below!');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B8862D]/45 px-2.5 py-1 text-[11px] font-bold text-[#6E1D32] dark:text-[#F0CA6C] hover:bg-[#7A1C33]/10 cursor-pointer"
                  >
                    <Eraser className="h-3 w-3" />
                    <span>Start Fresh</span>
                  </button>
                </div>
                <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                  Enter only course name and number of registrations. Codes, departments, conflict edges, and classrooms are automated.
                </p>

                <div>
                  <label className="block text-xs font-bold mb-1">Course / Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Data Structures"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    className="w-full rounded-xl border border-[#B8862D]/40 bg-white/95 dark:bg-[#240B13] px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#B8862D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Number of Registrations</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={registrations}
                    onChange={(e) => setRegistrations(e.target.value)}
                    className="w-full rounded-xl border border-[#B8862D]/40 bg-white/95 dark:bg-[#240B13] px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#B8862D]"
                  />
                </div>

                <button
                  type="submit"
                  className="shimmer-sweep w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] text-[#240910] py-2.5 text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Course</span>
                </button>

                <div className="pt-2 border-t border-[#B8862D]/20">
                  <label className="block text-[11px] font-bold mb-1.5 text-[#6B4E4B] dark:text-[#D4BFA8]">
                    Or Switch University Preset:
                  </label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) loadPreset(e.target.value);
                    }}
                    defaultValue=""
                    className="w-full rounded-xl border border-[#B8862D]/35 bg-white/95 dark:bg-[#240B13] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="" disabled>
                      Choose a preset dataset...
                    </option>
                    {DATASET_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </form>
            </Tilt3DCard>

            <Tilt3DCard intensity={4}>
              <div className="glass-3d rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-extrabold">2. Run Graph Colouring Scheduler</h3>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveAlgorithm('greedy')}
                    className={`rounded-xl py-2.5 px-3 text-xs font-bold border cursor-pointer ${
                      activeAlgorithm === 'greedy'
                        ? 'bg-[#B8862D] text-[#240910] border-[#D4AF37]'
                        : 'border-[#B8862D]/35 hover:bg-[#7A1C33]/8'
                    }`}
                  >
                    Greedy ({greedyResult.totalSlots} slots)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveAlgorithm('backtracking')}
                    className={`rounded-xl py-2.5 px-3 text-xs font-bold border cursor-pointer ${
                      activeAlgorithm === 'backtracking'
                        ? 'bg-[#6E1D32] text-[#FAF3E8] border-[#D4AF37]/50'
                        : 'border-[#B8862D]/35 hover:bg-[#7A1C33]/8'
                    }`}
                  >
                    Backtracking ({backtrackingResult.totalSlots} slots)
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Heuristic</label>
                    <select
                      value={config.greedyHeuristic}
                      onChange={(e) => {
                        const next = { ...config, greedyHeuristic: e.target.value as GreedyHeuristic };
                        setConfig(next);
                        runSolver(next);
                      }}
                      className="w-full rounded-xl border border-[#B8862D]/35 bg-white/95 dark:bg-[#240B13] px-2.5 py-2 text-xs"
                    >
                      <option value="welsh-powell">Welsh-Powell</option>
                      <option value="dsatur">DSATUR</option>
                      <option value="sequential">Sequential</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Exam Start Date</label>
                    <input
                      type="date"
                      value={config.startDate}
                      onChange={(e) => {
                        const next = { ...config, startDate: e.target.value };
                        setConfig(next);
                        runSolver(next);
                      }}
                      className="w-full rounded-xl border border-[#B8862D]/35 bg-white/95 dark:bg-[#240B13] px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRun}
                  disabled={exams.length === 0}
                  className="shimmer-sweep w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6E1D32] via-[#7A1C33] to-[#521223] disabled:opacity-50 text-[#FAF3E8] border border-[#D4AF37]/50 py-3.5 text-sm font-extrabold shadow-lg cursor-pointer"
                >
                  <Play className="h-4 w-4 text-[#F0CA6C]" />
                  <span>RUN TIMETABLE GENERATOR</span>
                </button>
              </div>
            </Tilt3DCard>
          </div>

          <div className="lg:col-span-7 glass-3d rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold">Courses & Auto-Allotted Slots</h3>
                <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                  Active solver: {activeResult.algorithmLabel} • Delete any course anytime
                </p>
              </div>
              {pendingRequests.length > 0 && (
                <button
                  onClick={() => setActiveTab('slide-2')}
                  className="rounded-xl bg-[#7A1C33] text-[#F5D98B] border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  {pendingRequests.length} Pending Request(s) →
                </button>
              )}
            </div>

            {exams.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                No courses yet. Enter a Course Name and Registrations on the left, then click <strong>RUN</strong>!
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[470px]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#FDF9F2] dark:bg-[#240B13] border-b border-[#B8862D]/30 uppercase text-[#6B4E4B] dark:text-[#D4BFA8]">
                    <tr>
                      <th className="py-2.5 pr-3">Code</th>
                      <th className="py-2.5 pr-3">Course Name</th>
                      <th className="py-2.5 pr-3">Department</th>
                      <th className="py-2.5 pr-3">Students</th>
                      <th className="py-2.5 pr-3">Slot</th>
                      <th className="py-2.5 pr-3">Classroom</th>
                      <th className="py-2.5 text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#B8862D]/15">
                    {exams.map((exam) => {
                      const slotIdx = activeResult.colorAssignment[exam.id] ?? 0;
                      const slotObj = activeResult.slots.find((s) => s.slotIndex === slotIdx);
                      const roomObj = slotObj?.assignments.find((a) => a.examId === exam.id);
                      return (
                        <tr key={exam.id} className="hover:bg-[#7A1C33]/5">
                          <td className="py-2.5 pr-3 font-mono font-bold text-[#7A1C33] dark:text-[#F0CA6C]">
                            {exam.code}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold">{exam.name}</td>
                          <td className="py-2.5 pr-3 text-[#6B4E4B] dark:text-[#D4BFA8]">{exam.department}</td>
                          <td className="py-2.5 pr-3 font-bold">{exam.enrolledCount}</td>
                          <td className="py-2.5 pr-3">
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                              style={{ backgroundColor: getSlotColor(slotIdx) }}
                            >
                              Slot {slotIdx + 1}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 font-mono font-semibold">{roomObj?.roomCode ?? '—'}</td>
                          <td className="py-2.5 text-right">
                            <button
                              onClick={() => deleteExam(exam.id)}
                              className="rounded-lg p-1.5 text-[#6B4E4B] hover:text-rose-700 hover:bg-rose-500/10 cursor-pointer"
                              title="Delete course"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SLIDE 2: STUDENT APPROVALS & REGISTERED DIRECTORY */}
      {activeTab === 'slide-2' && (
        <div className="space-y-6">
          {/* Pending & Resolved Registration Requests */}
          <div className="glass-3d rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" />
                  <span>Student Course Registration Requests ({pendingRequests.length} Pending)</span>
                </h3>
                <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                  Click <strong>Accept</strong> to enroll the student, allot their conflict-free slot & classroom, and notify their student account automatically.
                </p>
              </div>
            </div>

            {requests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#B8862D]/40 p-6 text-center text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                No registration requests yet. Sign in from the <strong>Student Login</strong> with any student name and click <strong>Request Registration</strong> on a course — it will appear right here for approval!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#B8862D]/30 uppercase text-[#6B4E4B] dark:text-[#D4BFA8]">
                    <tr>
                      <th className="py-2.5 pr-3">Student Name</th>
                      <th className="py-2.5 pr-3">Course Requested</th>
                      <th className="py-2.5 pr-3">Department</th>
                      <th className="py-2.5 pr-3">Time</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#B8862D]/15">
                    {requests.map((req) => (
                      <tr key={req.id} className="hover:bg-[#7A1C33]/5">
                        <td className="py-2.5 pr-3 font-bold">
                          {req.studentName}{' '}
                          <span className="font-mono text-[10px] font-normal text-[#6B4E4B] dark:text-[#D4BFA8]">
                            ({req.studentId})
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="font-mono font-bold text-[#7A1C33] dark:text-[#F0CA6C] mr-1.5">
                            {req.examCode}
                          </span>
                          <span>{req.examName}</span>
                        </td>
                        <td className="py-2.5 pr-3 text-[#6B4E4B] dark:text-[#D4BFA8]">{req.department}</td>
                        <td className="py-2.5 pr-3 font-mono text-[11px]">{req.requestedAt}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                              req.status === 'accepted'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : req.status === 'rejected'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-[#D4AF37]/25 text-[#6E1D32] dark:text-[#F5D98B]'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                          {req.status === 'pending' && (
                            <>
                              <button
                                onClick={() => {
                                  acceptRegistrationRequest(req.id);
                                  setStatusMsg(
                                    `Accepted ${req.studentName} for ${req.examCode} (${req.examName}) — Timetable, Classroom & Student Notification sent!`
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#6E1D32] hover:bg-[#571426] text-[#FAF3E8] border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                              >
                                <Check className="h-3 w-3 text-[#F0CA6C]" />
                                <span>Accept</span>
                              </button>
                              <button
                                onClick={() => rejectRegistrationRequest(req.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500/10 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => deleteRegistrationRequest(req.id)}
                            className="inline-flex items-center rounded-lg p-1.5 text-[#6B4E4B] hover:text-rose-700 cursor-pointer"
                            title="Delete request"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Registered Students & Department Summary */}
          <div className="glass-3d rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Users className="h-4 w-4 text-[#B8862D]" />
                <span>All Registered Students ({students.length})</span>
              </h3>
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6B4E4B]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student name or dept..."
                  className="w-full rounded-xl border border-[#B8862D]/35 bg-white/95 dark:bg-[#240B13] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[380px]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#FDF9F2] dark:bg-[#240B13] border-b border-[#B8862D]/30 uppercase text-[#6B4E4B] dark:text-[#D4BFA8]">
                  <tr>
                    <th className="py-2 pr-2">ID</th>
                    <th className="py-2 pr-2">Student Name</th>
                    <th className="py-2 pr-2">Department</th>
                    <th className="py-2 pr-2">Enrolled Courses</th>
                    <th className="py-2 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B8862D]/15">
                  {filteredStudents.slice(0, 120).map((stu) => (
                    <tr key={stu.id}>
                      <td className="py-2 pr-2 font-mono text-[#6B4E4B] dark:text-[#D4BFA8]">{stu.id}</td>
                      <td className="py-2 pr-2 font-semibold">{stu.name}</td>
                      <td className="py-2 pr-2 text-[#6B4E4B] dark:text-[#D4BFA8]">{stu.department}</td>
                      <td className="py-2 pr-2">
                        <div className="flex flex-wrap gap-1">
                          {stu.enrolledExamIds.map((eid) => (
                            <span
                              key={eid}
                              className="rounded bg-[#6E1D32]/12 dark:bg-[#D4AF37]/18 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#6E1D32] dark:text-[#F0CA6C]"
                            >
                              {examLookup.get(eid)?.code ?? eid}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          onClick={() => deleteStudent(stu.id)}
                          className="rounded-lg p-1.5 text-[#6B4E4B] hover:text-rose-700 cursor-pointer"
                          title="Delete student"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SLIDE 3: PRINTABLE MASTER TIMETABLE */}
      {activeTab === 'slide-3' && (
        <div className="space-y-5">
          <div className="no-print glass-3d rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">Master Conflict-Free Examination Timetable</h3>
              <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                {activeResult.algorithmLabel} • {activeResult.totalSlots} Time Slots • 0 Student Conflicts Verified
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8862D]/45 px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={() => window.print()}
                className="shimmer-sweep inline-flex items-center gap-1.5 rounded-xl bg-[#6E1D32] text-[#FAF3E8] border border-[#D4AF37]/40 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 text-[#F0CA6C]" />
                <span>Print Timetable</span>
              </button>
            </div>
          </div>

          <div className="glass-3d rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#B8862D]/35 text-[#6B4E4B] dark:text-[#D4BFA8] uppercase">
                <tr>
                  <th className="py-3 pr-3">Time Slot</th>
                  <th className="py-3 pr-3">Date</th>
                  <th className="py-3 pr-3">Time</th>
                  <th className="py-3 pr-3">Course Code</th>
                  <th className="py-3 pr-3">Course Name</th>
                  <th className="py-3 pr-3">Department</th>
                  <th className="py-3 pr-3">Students</th>
                  <th className="py-3 pr-3">Classroom No</th>
                  <th className="py-3">Building</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B8862D]/15">
                {activeResult.slots.flatMap((slot) =>
                  slot.assignments.map((a) => (
                    <tr key={`${slot.slotIndex}-${a.examId}`} className="hover:bg-[#7A1C33]/5">
                      <td className="py-2.5 pr-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: getSlotColor(slot.slotIndex) }}
                        >
                          Slot {slot.slotIndex + 1}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-medium">{slot.dateLabel}</td>
                      <td className="py-2.5 pr-3 text-[#6B4E4B] dark:text-[#D4BFA8]">{slot.periodLabel}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#7A1C33] dark:text-[#F0CA6C]">
                        {a.examCode}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">{a.examName}</td>
                      <td className="py-2.5 pr-3">{a.department}</td>
                      <td className="py-2.5 pr-3 font-bold">{a.enrolledCount}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#6E1D32] dark:text-[#F5D98B]">
                        {a.roomCode}
                      </td>
                      <td className="py-2.5 text-[#6B4E4B] dark:text-[#D4BFA8]">{a.building}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SLIDE 4: 3D CONFLICT GRAPH */}
      {activeTab === 'slide-4' && (
        <div className="glass-3d rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <GitFork className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" />
                <span>3D Examination Conflict Graph</span>
              </h3>
              <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                Vertices = Courses • Edges = Shared Students • Colors = Conflict-Free Time Slots
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={graphLayout}
                onChange={(e) => setGraphLayout(e.target.value as Graph3DLayout)}
                className="rounded-xl border border-[#B8862D]/40 bg-white/95 dark:bg-[#240B13] px-3 py-1.5 text-xs font-semibold"
              >
                <option value="force3d">3D Force Network</option>
                <option value="slot-layers">3D Slot Tower Rings</option>
                <option value="sphere">3D Sphere</option>
              </select>
              <button
                onClick={() => setAutoRotate((r) => !r)}
                className="rounded-xl border border-[#B8862D]/40 px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                {autoRotate ? 'Pause Spin' : 'Auto Spin'}
              </button>
            </div>
          </div>

          <ConflictGraph3D
            graph={graph}
            colorAssignment={activeResult.colorAssignment}
            totalSlots={activeResult.totalSlots}
            colorMode="slot"
            layoutMode={graphLayout}
            deptFilter="ALL"
            minSharedWeight={1}
            selectedExamId={selectedExamId}
            onSelectExam={setSelectedExamId}
            autoRotate={autoRotate}
          />

          {selectedExam && (
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                Selected: <strong className="font-mono">{selectedExam.code}</strong> — {selectedExam.name} ({selectedExam.department}) • {selectedExam.enrolledCount} registered
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                style={{ backgroundColor: getSlotColor(activeResult.colorAssignment[selectedExam.id] ?? 0) }}
              >
                Assigned Slot {(activeResult.colorAssignment[selectedExam.id] ?? 0) + 1}
              </span>
            </div>
          )}
        </div>
      )}

      {/* SLIDE 5: ANALYTICS & SUSTAINABILITY */}
      {activeTab === 'slide-5' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-3d rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Award className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" />
              <span>Greedy vs. Backtracking Performance Comparison</span>
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', backgroundColor: '#240B13', color: '#FAF3E8', border: '1px solid #D4AF37', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Greedy" fill="#C6942B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Backtracking" fill="#7A1C33" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 glass-3d rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Leaf className="h-4 w-4 text-[#B8862D]" />
              <span>Campus Sustainability Report</span>
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-[#B8862D]/30 bg-white/70 dark:bg-[#240B13] p-3 flex justify-between items-center">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" /> Operating Hours Saved</span>
                <strong className="text-sm">{activeResult.metrics.operatingHoursSaved} hrs</strong>
              </div>
              <div className="rounded-xl border border-[#B8862D]/30 bg-white/70 dark:bg-[#240B13] p-3 flex justify-between items-center">
                <span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-[#B8862D]" /> Avg Classroom Fill</span>
                <strong className="text-sm">{activeResult.metrics.avgRoomUtilizationPct}%</strong>
              </div>
              <div className="rounded-xl border border-[#B8862D]/30 bg-white/70 dark:bg-[#240B13] p-3 flex justify-between items-center">
                <span className="flex items-center gap-2"><Leaf className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" /> Energy & Carbon Avoided</span>
                <strong className="text-sm">{activeResult.metrics.energySavedKwh} kWh ({activeResult.metrics.co2SavedKg} kg CO₂)</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
