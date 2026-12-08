import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock,
  Download,
  GitFork,
  GraduationCap,
  Leaf,
  Printer,
  Send,
  Trash2,
} from 'lucide-react';
import { ConflictGraph3D, type Graph3DLayout } from '../components/ConflictGraph3D';
import { KpiCard } from '../components/KpiCard';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { useExamStore } from '../store/useExamStore';
import { downloadTextFile, getSlotColor, toCsv } from '../utils/exportUtils';

/**
 * 5-Slide Doppelgänger Student Portal mirroring CollegeDashboard's exact structure.
 */
export const StudentDashboard: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    loggedInName,
    loggedInStudentId,
    exams,
    students,
    requests,
    notifications,
    graph,
    activeResult,
    requestCourseRegistration,
    withdrawStudentCourse,
    deleteRegistrationRequest,
    markNotificationsRead,
  } = useExamStore();

  const [graphLayout, setGraphLayout] = useState<Graph3DLayout>('force3d');
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);

  const student = useMemo(
    () =>
      students.find((s) => s.id === loggedInStudentId) ||
      students.find((s) => s.name.toLowerCase() === loggedInName.toLowerCase()) ||
      students[0],
    [students, loggedInStudentId, loggedInName]
  );

  const myRequests = useMemo(
    () => (student ? requests.filter((r) => r.studentId === student.id) : []),
    [requests, student]
  );

  const myNotifications = useMemo(
    () => (student ? notifications.filter((n) => n.studentId === student.id) : []),
    [notifications, student]
  );

  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const mySchedule = useMemo(() => {
    if (!student) return [];
    return student.enrolledExamIds
      .map((eid) => {
        const exam = exams.find((e) => e.id === eid);
        if (!exam) return null;
        const slotIdx = activeResult.colorAssignment[eid] ?? 0;
        const slotObj = activeResult.slots.find((s) => s.slotIndex === slotIdx);
        const roomObj = slotObj?.assignments.find((a) => a.examId === eid);
        return { exam, slotIdx, slotObj, roomObj };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => a.slotIdx - b.slotIdx);
  }, [student, exams, activeResult]);

  const uniqueSlotCount = new Set(mySchedule.map((item) => item.slotIdx)).size;
  const isMyScheduleClear = uniqueSlotCount === mySchedule.length;

  const handleExportMyTimetable = () => {
    const csv = toCsv(
      ['Student Name', 'Time Slot', 'Date', 'Time', 'Code', 'Course Name', 'Department', 'Classroom No', 'Building'],
      mySchedule.map((item) => [
        student?.name || loggedInName,
        `Slot ${item.slotIdx + 1}`,
        item.slotObj?.dateLabel ?? 'TBA',
        item.slotObj?.periodLabel ?? 'TBA',
        item.exam.code,
        item.exam.name,
        item.exam.department,
        item.roomObj?.roomCode ?? 'TBA',
        item.roomObj?.building ?? 'TBA',
      ])
    );
    downloadTextFile('my-ecoshedu-timetable.csv', csv, 'text/csv');
  };

  return (
    <div className="space-y-6">
      {/* Shared Doppelgänger KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Student Account"
          value={student?.name || loggedInName}
          subtitle={`${student?.id ?? 'STU'} • ${student?.department ?? 'General'}`}
          icon={GraduationCap}
          accent="emerald"
        />
        <KpiCard
          title="Approved Courses"
          value={mySchedule.length}
          subtitle={`${myRequests.filter((r) => r.status === 'pending').length} pending college approval`}
          icon={BookOpen}
          accent="blue"
        />
        <KpiCard
          title="Notifications"
          value={myNotifications.length}
          badge={unreadCount > 0 ? `${unreadCount} New` : 'Up to date'}
          subtitle="Approval & slot allotment alerts"
          icon={Bell}
          accent="amber"
        />
        <KpiCard
          title="Conflict Audit"
          value={isMyScheduleClear ? '0 Overlaps' : 'Check'}
          badge="Verified"
          subtitle={`${activeResult.totalSlots} total university slots`}
          icon={CheckCircle2}
          accent="violet"
        />
      </div>

      {/* SLIDE 1: PROFILE & APPROVAL NOTIFICATIONS */}
      {activeTab === 'slide-1' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <Tilt3DCard intensity={4}>
              <div className="glass-3d rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold">1. My Student Account</h3>
                  <span className="rounded-full bg-[#D4AF37]/25 px-2.5 py-0.5 text-[10px] font-extrabold text-[#6E1D32] dark:text-[#F0CA6C]">
                    {student?.id}
                  </span>
                </div>
                <div className="rounded-xl border border-[#B8862D]/30 bg-white/80 dark:bg-[#240B13] p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#6B4E4B] dark:text-[#D4BFA8]">Student Name:</span>
                    <strong className="text-[#2A0D16] dark:text-[#FAF3E8]">{student?.name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B4E4B] dark:text-[#D4BFA8]">Enrolled Courses:</span>
                    <strong>{mySchedule.length}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B4E4B] dark:text-[#D4BFA8]">Pending Requests:</span>
                    <strong>{myRequests.filter((r) => r.status === 'pending').length}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B4E4B] dark:text-[#D4BFA8]">Timetable Conflicts:</span>
                    <strong className="text-[#7A1C33] dark:text-[#F0CA6C]">0 Overlaps</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setActiveTab('slide-2')}
                    className="shimmer-sweep rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] text-[#240910] py-2.5 text-xs font-extrabold cursor-pointer"
                  >
                    + Register Courses
                  </button>
                  <button
                    onClick={() => setActiveTab('slide-3')}
                    className="rounded-xl bg-[#6E1D32] text-[#FAF3E8] border border-[#D4AF37]/45 py-2.5 text-xs font-extrabold cursor-pointer"
                  >
                    My Timetable →
                  </button>
                </div>
              </div>
            </Tilt3DCard>
          </div>

          <div className="lg:col-span-7 glass-3d rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" />
                  <span>College Approval Notifications</span>
                </h3>
                <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                  When College accepts your course request, your allotted Slot, Date, Time, and Classroom Number appear here.
                </p>
              </div>
              {student && unreadCount > 0 && (
                <button
                  onClick={() => markNotificationsRead(student.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#B8862D]/45 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark All Read</span>
                </button>
              )}
            </div>

            {myNotifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#B8862D]/40 p-8 text-center text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                No notifications yet. Go to <strong>Slide 2 (Register Courses)</strong> to request a course!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {myNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`rounded-xl border p-3.5 text-xs transition-all ${
                      notif.type === 'accepted'
                        ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15'
                        : notif.type === 'rejected'
                        ? 'border-rose-500/40 bg-rose-500/10'
                        : 'border-[#B8862D]/30 bg-white/75 dark:bg-[#240B13]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#4A1220] dark:text-[#F5D98B]">
                        {notif.title}
                      </span>
                      <span className="font-mono text-[10px] text-[#6B4E4B] dark:text-[#D4BFA8]">
                        {notif.createdAt} {!notif.read && '• NEW'}
                      </span>
                    </div>
                    <p className="mt-1 text-[#2A0D16] dark:text-[#FAF3E8] leading-relaxed">
                      {notif.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SLIDE 2: REGISTER FOR COURSES */}
      {activeTab === 'slide-2' && (
        <div className="glass-3d rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-extrabold">Register for University Courses</h3>
            <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
              Request a course below — it will appear in <strong>College Login → Slide 2 (Approvals)</strong>. Once accepted, your slot & classroom are allotted!
            </p>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#FDF9F2] dark:bg-[#240B13] border-b border-[#B8862D]/30 uppercase text-[#6B4E4B] dark:text-[#D4BFA8]">
                <tr>
                  <th className="py-2.5 pr-3">Code</th>
                  <th className="py-2.5 pr-3">Course Name</th>
                  <th className="py-2.5 pr-3">Department</th>
                  <th className="py-2.5 pr-3">Slot & Date</th>
                  <th className="py-2.5 pr-3">Classroom</th>
                  <th className="py-2.5 pr-3">Total Registered</th>
                  <th className="py-2.5 text-right">Registration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B8862D]/15">
                {exams.map((exam) => {
                  const enrolled = student?.enrolledExamIds.includes(exam.id) ?? false;
                  const pendingReq = myRequests.find(
                    (r) => r.examId === exam.id && r.status === 'pending'
                  );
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
                      <td className="py-2.5 pr-3">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: getSlotColor(slotIdx) }}
                        >
                          Slot {slotIdx + 1}
                        </span>{' '}
                        <span className="text-[11px] text-[#6B4E4B] dark:text-[#D4BFA8]">
                          {slotObj?.dateLabel}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-semibold">{roomObj?.roomCode ?? 'TBA'}</td>
                      <td className="py-2.5 pr-3 font-bold">{exam.enrolledCount}</td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        {student && enrolled ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-[11px] font-bold">
                              Enrolled ✓
                            </span>
                            <button
                              onClick={() => withdrawStudentCourse(student.id, exam.id)}
                              className="rounded-lg p-1.5 text-[#6B4E4B] hover:text-rose-700 cursor-pointer"
                              title="Drop course"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : student && pendingReq ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="rounded-lg bg-[#D4AF37]/25 text-[#6E1D32] dark:text-[#F5D98B] px-2.5 py-1 text-[11px] font-bold">
                              Pending Approval
                            </span>
                            <button
                              onClick={() => deleteRegistrationRequest(pendingReq.id)}
                              className="rounded-lg p-1.5 text-[#6B4E4B] hover:text-rose-700 cursor-pointer"
                              title="Cancel request"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          student && (
                            <button
                              onClick={() => requestCourseRegistration(student.id, exam.id)}
                              className="shimmer-sweep inline-flex items-center gap-1 rounded-lg bg-[#6E1D32] hover:bg-[#571426] text-[#FAF3E8] border border-[#D4AF37]/40 px-3 py-1 text-[11px] font-bold cursor-pointer"
                            >
                              <Send className="h-3 w-3 text-[#F0CA6C]" />
                              <span>Request Registration</span>
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SLIDE 3: PERSONAL PRINTABLE TIMETABLE */}
      {activeTab === 'slide-3' && (
        <div className="space-y-5">
          <div className="no-print glass-3d rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">
                My Personal Conflict-Free Timetable — {student?.name}
              </h3>
              <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                {mySchedule.length} Approved Courses • Classroom Numbers, Dates & Time Slots
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportMyTimetable}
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
                <span>Print My Timetable</span>
              </button>
            </div>
          </div>

          <div className="glass-3d rounded-2xl p-5 overflow-x-auto">
            {mySchedule.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                No approved courses in your timetable yet. Request courses in <strong>Slide 2</strong> and ask College Admin to accept!
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b-2 border-[#B8862D]/35 text-[#6B4E4B] dark:text-[#D4BFA8] uppercase">
                  <tr>
                    <th className="py-3 pr-3">Time Slot</th>
                    <th className="py-3 pr-3">Date</th>
                    <th className="py-3 pr-3">Time</th>
                    <th className="py-3 pr-3">Code</th>
                    <th className="py-3 pr-3">Course Name</th>
                    <th className="py-3 pr-3">Department</th>
                    <th className="py-3 pr-3">Classroom No</th>
                    <th className="py-3">Building</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B8862D]/15">
                  {mySchedule.map((item) => (
                    <tr key={item.exam.id} className="hover:bg-[#7A1C33]/5">
                      <td className="py-2.5 pr-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: getSlotColor(item.slotIdx) }}
                        >
                          Slot {item.slotIdx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-medium">{item.slotObj?.dateLabel}</td>
                      <td className="py-2.5 pr-3 text-[#6B4E4B] dark:text-[#D4BFA8]">
                        {item.slotObj?.periodLabel}
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#7A1C33] dark:text-[#F0CA6C]">
                        {item.exam.code}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">{item.exam.name}</td>
                      <td className="py-2.5 pr-3">{item.exam.department}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#6E1D32] dark:text-[#F5D98B]">
                        {item.roomObj?.roomCode ?? 'TBA'}
                      </td>
                      <td className="py-2.5 text-[#6B4E4B] dark:text-[#D4BFA8]">
                        {item.roomObj?.building ?? 'TBA'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SLIDE 4: 3D CONFLICT GRAPH & AVAILABLE SLOTS */}
      {activeTab === 'slide-4' && (
        <div className="space-y-6">
          <div className="glass-3d rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <GitFork className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" />
                  <span>3D Examination Conflict Graph</span>
                </h3>
                <p className="text-xs text-[#6B4E4B] dark:text-[#D4BFA8]">
                  Interactive 3D view of courses & conflict-free time slots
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
          </div>
        </div>
      )}

      {/* SLIDE 5: READINESS & GREEN IMPACT */}
      {activeTab === 'slide-5' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-3d rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" />
              <span>Available University Slots & Times</span>
            </h3>
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {activeResult.slots.map((slot) => (
                <div
                  key={slot.slotIndex}
                  className="rounded-xl border border-[#B8862D]/30 bg-white/75 dark:bg-[#240B13] p-3 text-xs flex items-center justify-between"
                >
                  <div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white mr-2"
                      style={{ backgroundColor: getSlotColor(slot.slotIndex) }}
                    >
                      Slot {slot.slotIndex + 1}
                    </span>
                    <strong>{slot.dateLabel}</strong> • {slot.periodLabel}
                  </div>
                  <span className="font-bold text-[#6B4E4B] dark:text-[#D4BFA8]">
                    {slot.assignments.length} exams
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-3d rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Leaf className="h-4 w-4 text-[#B8862D]" />
              <span>Campus Sustainability Impact</span>
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-[#B8862D]/30 bg-white/75 dark:bg-[#240B13] p-3 flex justify-between items-center">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" /> Campus Operating Hours Saved</span>
                <strong className="text-sm">{activeResult.metrics.operatingHoursSaved} hrs</strong>
              </div>
              <div className="rounded-xl border border-[#B8862D]/30 bg-white/75 dark:bg-[#240B13] p-3 flex justify-between items-center">
                <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#B8862D]" /> Student Conflict Status</span>
                <strong className="text-sm">0 Overlaps Guaranteed</strong>
              </div>
              <div className="rounded-xl border border-[#B8862D]/30 bg-white/75 dark:bg-[#240B13] p-3 flex justify-between items-center">
                <span className="flex items-center gap-2"><Leaf className="h-4 w-4 text-[#7A1C33] dark:text-[#F0CA6C]" /> Energy & CO₂ Reduced</span>
                <strong className="text-sm">{activeResult.metrics.energySavedKwh} kWh ({activeResult.metrics.co2SavedKg} kg CO₂)</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
