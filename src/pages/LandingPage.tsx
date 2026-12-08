import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  GraduationCap,
  Leaf,
  Sparkles,
} from 'lucide-react';
import { ConflictGraph3D } from '../components/ConflictGraph3D';
import { SparkleBackdrop } from '../components/SparkleBackdrop';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { useExamStore } from '../store/useExamStore';

export const LandingPage: React.FC = () => {
  const { exams, students, requests, activeResult, graph, loginAsCollege, loginAsStudent } =
    useExamStore();

  const [collegeName, setCollegeName] = useState('Examination Controller');
  const [studentName, setStudentName] = useState(students[0]?.name || 'Aarav Sharma');

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const handleCollegeLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsCollege(collegeName);
  };

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsStudent(studentName);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#F6EFE4] via-[#EFE3D0] to-[#E6D4B8] dark:from-[#16060B] dark:via-[#240A13] dark:to-[#120408] text-[#2A0D16] dark:text-[#FAF3E8]">
      <SparkleBackdrop />

      {/* Top Crest Bar */}
      <header className="relative z-10 max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="animate-pulse-glow flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F0CA6C] via-[#D4AF37] to-[#9C6F1E] text-[#240910] shadow-lg">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#4A1220] dark:text-[#FAF3E8]">
              EcoShedu
            </span>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8C6216] dark:text-[#D4AF37]">
              Graph Colouring Examination Portal
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF9F2] dark:bg-[#240B13] border border-[#D4AF37]/45 px-3 py-1.5 text-[#6E1D32] dark:text-[#F0CA6C]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#B8862D]" />
            <span>0 Student Conflicts</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF9F2] dark:bg-[#240B13] border border-[#D4AF37]/45 px-3 py-1.5 text-[#6E1D32] dark:text-[#F0CA6C]">
            <Leaf className="h-3.5 w-3.5 text-[#B8862D]" />
            <span>{activeResult.metrics.energySavedKwh} kWh Saved</span>
          </span>
        </div>
      </header>

      {/* Main Hero + Dual Sign-In Portal */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-2 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero + Two Sign-In Cards */}
          <div className="lg:col-span-6 space-y-6 animate-page-3d">
            <div className="shimmer-sweep inline-flex items-center gap-2 rounded-full bg-[#6E1D32]/12 dark:bg-[#D4AF37]/15 border border-[#D4AF37]/45 px-3.5 py-1.5 text-xs font-bold text-[#6E1D32] dark:text-[#F0CA6C]">
              <Sparkles className="h-3.5 w-3.5 text-[#B8862D]" />
              <span>5-Slide 3D Dual Portal • Greedy & Backtracking</span>
            </div>

            <div>
              <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-[#3E0F1C] dark:text-[#FAF3E8]">
                Eco<span className="text-[#B8862D] dark:text-[#E5B85C]">Shedu</span>
              </h1>
              <p className="mt-2 text-base sm:text-lg font-bold text-[#6E1D32] dark:text-[#E6D5BE]">
                Sustainable University Examination Timetabling
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#5C403E] dark:text-[#D4BFA8] max-w-xl">
                Students sign in to request courses and receive instant slot & classroom approval alerts.
                College admins sign in to approve registrations, run graph colouring, and print conflict-free timetables.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sign In 1: College Admin */}
              <Tilt3DCard intensity={7}>
                <form
                  onSubmit={handleCollegeLogin}
                  className="glass-3d rounded-2xl p-5 space-y-3.5 h-full flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#6E1D32]/12 dark:bg-[#D4AF37]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#6E1D32] dark:text-[#F0CA6C]">
                        College Login
                      </span>
                      <div className="flex items-center gap-1.5">
                        {pendingCount > 0 && (
                          <span className="rounded-full bg-[#7A1C33] text-[#F5D98B] px-2 py-0.5 text-[10px] font-extrabold">
                            {pendingCount} Pending
                          </span>
                        )}
                        <Building2 className="h-5 w-5 text-[#7A1C33] dark:text-[#F0CA6C]" />
                      </div>
                    </div>
                    <h2 className="text-base font-extrabold">College Admin</h2>
                    <p className="text-[11px] text-[#6B4E4B] dark:text-[#D4BFA8]">
                      Enter courses, accept student requests, allot classrooms, and print master timetables.
                    </p>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Admin / College Name</label>
                      <input
                        type="text"
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        placeholder="Examination Controller"
                        className="w-full rounded-xl border border-[#B8862D]/40 bg-white/95 dark:bg-[#240B13] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B8862D]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="shimmer-sweep w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6E1D32] to-[#521223] text-[#FAF3E8] border border-[#D4AF37]/50 py-2.5 text-xs font-extrabold shadow-md cursor-pointer"
                  >
                    <span>Enter College Portal</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F0CA6C]" />
                  </button>
                </form>
              </Tilt3DCard>

              {/* Sign In 2: Student */}
              <Tilt3DCard intensity={7}>
                <form
                  onSubmit={handleStudentLogin}
                  className="glass-3d rounded-2xl p-5 space-y-3.5 h-full flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#B8862D]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#7A1C33] dark:text-[#F0CA6C]">
                        Student Login
                      </span>
                      <GraduationCap className="h-5 w-5 text-[#B8862D]" />
                    </div>
                    <h2 className="text-base font-extrabold">Student Account</h2>
                    <p className="text-[11px] text-[#6B4E4B] dark:text-[#D4BFA8]">
                      Sign in with your name, register for courses, get approval notifications & print your timetable.
                    </p>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Your Student Name</label>
                      <input
                        type="text"
                        required
                        list="student-suggestions"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Enter your name (e.g. Ananya)..."
                        className="w-full rounded-xl border border-[#B8862D]/40 bg-white/95 dark:bg-[#240B13] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B8862D]"
                      />
                      <datalist id="student-suggestions">
                        {students.slice(0, 20).map((s) => (
                          <option key={s.id} value={s.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="shimmer-sweep w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] text-[#240910] py-2.5 text-xs font-extrabold shadow-md cursor-pointer"
                  >
                    <span>Enter Student Portal</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
              </Tilt3DCard>
            </div>
          </div>

          {/* Right Live 3D Conflict Graph Preview */}
          <div className="lg:col-span-6 space-y-2">
            <Tilt3DCard intensity={4}>
              <div className="rounded-3xl p-2 bg-gradient-to-br from-[#D4AF37]/50 via-[#7A1C33]/35 to-[#D4AF37]/35 shadow-2xl">
                <ConflictGraph3D
                  graph={graph}
                  colorAssignment={activeResult.colorAssignment}
                  totalSlots={activeResult.totalSlots}
                  colorMode="slot"
                  layoutMode="force3d"
                  deptFilter="ALL"
                  minSharedWeight={1}
                  selectedExamId={null}
                  onSelectExam={() => {}}
                  autoRotate={true}
                />
              </div>
            </Tilt3DCard>
            <p className="text-center text-[11px] font-semibold text-[#6B4E4B] dark:text-[#D4BFA8]">
              Live 3D Conflict Graph • {exams.length} Courses • {students.length} Students • {activeResult.totalSlots} Conflict-Free Slots
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
