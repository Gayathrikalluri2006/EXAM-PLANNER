import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  CalendarClock,
  CheckCircle2,
  GitFork,
  LayoutDashboard,
  LogOut,
  Moon,
  Printer,
  ShieldAlert,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useExamStore, type PortalTab } from '../store/useExamStore';
import { SparkleBackdrop } from './SparkleBackdrop';

interface PortalShellProps {
  children: React.ReactNode;
}

const SLIDE_IDS: PortalTab[] = ['slide-1', 'slide-2', 'slide-3', 'slide-4', 'slide-5'];

/**
 * Shared 5-slide doppelgänger shell for both College Admin Portal and Student Portal.
 */
export const PortalShell: React.FC<PortalShellProps> = ({ children }) => {
  const {
    userRole,
    loggedInName,
    loggedInStudentId,
    activeTab,
    slideDirection,
    setActiveTab,
    goToNextSlide,
    goToPrevSlide,
    logout,
    darkMode,
    toggleDarkMode,
    activeResult,
    exams,
    requests,
    notifications,
  } = useExamStore();

  const isCollege = userRole === 'college';
  const conflictFree = activeResult.conflictCheck.isConflictFree;

  const pendingRequestCount = requests.filter((r) => r.status === 'pending').length;
  const unreadNotifCount = notifications.filter(
    (n) => n.studentId === loggedInStudentId && !n.read
  ).length;

  const slides: Array<{
    id: PortalTab;
    label: string;
    badge?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = isCollege
    ? [
        { id: 'slide-1', label: '1. Courses & Run', icon: LayoutDashboard },
        { id: 'slide-2', label: '2. Approvals & Students', badge: pendingRequestCount, icon: UserCheck },
        { id: 'slide-3', label: '3. Timetable & Print', icon: CalendarClock },
        { id: 'slide-4', label: '4. 3D Conflict Graph', icon: GitFork },
        { id: 'slide-5', label: '5. Analytics & Green KPI', icon: BarChart3 },
      ]
    : [
        { id: 'slide-1', label: '1. Profile & Notifications', badge: unreadNotifCount, icon: Bell },
        { id: 'slide-2', label: '2. Register Courses', icon: UserCheck },
        { id: 'slide-3', label: '3. My Timetable & Print', icon: CalendarClock },
        { id: 'slide-4', label: '4. 3D Conflict Graph', icon: GitFork },
        { id: 'slide-5', label: '5. Readiness & Green KPI', icon: BarChart3 },
      ];

  const currentSlideIdx = SLIDE_IDS.indexOf(activeTab);
  const slideAnimClass =
    slideDirection === 'next' ? 'animate-slide-next-3d' : 'animate-slide-prev-3d';

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F4ECE1] dark:bg-[#14060B] text-[#2A0D16] dark:text-[#FAF3E8]">
      <SparkleBackdrop />

      {/* Unified Royal Burgundy Header */}
      <header className="no-print sticky top-0 z-30 border-b border-[#D4AF37]/35 bg-gradient-to-r from-[#4A1220] via-[#5C1628] to-[#3B0D19] text-[#FAF3E8] shadow-xl">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="animate-pulse-glow flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F0CA6C] via-[#D4AF37] to-[#9C6F1E] text-[#240910] shadow-md">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight">EcoShedu</span>
                <span className="rounded-full bg-[#D4AF37]/25 border border-[#D4AF37]/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F5D98B]">
                  {isCollege ? 'College Portal' : 'Student Portal'}
                </span>
              </div>
              <p className="text-xs text-[#E6D5BE]">
                Signed in as <strong className="text-[#F5D98B]">{loggedInName}</strong> • Slide {currentSlideIdx + 1} of {slides.length} • {exams.length} Courses
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                conflictFree
                  ? 'bg-[#D4AF37]/20 text-[#F5D98B] border-[#D4AF37]/50'
                  : 'bg-rose-500/20 text-rose-200 border-rose-400/50'
              }`}
            >
              {conflictFree ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>0 Conflicts • {activeResult.totalSlots} Slots</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>{activeResult.conflictCheck.totalConflicts} Conflicts</span>
                </>
              )}
            </div>

            <button
              onClick={() => window.print()}
              className="shimmer-sweep inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E5B85C] to-[#C6942B] text-[#240910] px-3.5 py-1.5 text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Timetable</span>
            </button>

            <button
              onClick={toggleDarkMode}
              className="rounded-xl border border-[#D4AF37]/35 bg-white/10 hover:bg-white/15 p-2 text-[#F5D98B] cursor-pointer"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-black/25 hover:bg-black/40 px-3 py-1.5 text-xs font-bold text-[#FAF3E8] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-[#F0CA6C]" />
              <span>Switch Sign In</span>
            </button>
          </div>
        </div>

        {/* 5 Mirrored Slide Pills */}
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 pb-2.5 flex flex-wrap gap-2">
          {slides.map((slide) => {
            const Icon = slide.icon;
            const active = activeTab === slide.id;
            return (
              <button
                key={slide.id}
                onClick={() => setActiveTab(slide.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#FAF4EA] text-[#4A1220] shadow-md scale-[1.02]'
                    : 'text-[#F1E4D1]/85 hover:bg-white/10'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#7A1C33]' : 'text-[#D4AF37]'}`} />
                <span>{slide.label}</span>
                {typeof slide.badge === 'number' && slide.badge > 0 && (
                  <span className="rounded-full bg-[#7A1C33] text-[#F5D98B] border border-[#D4AF37]/60 px-1.5 py-0.5 text-[10px] font-extrabold leading-none">
                    {slide.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* 3D Sliding Stage */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto p-4 lg:p-6 flex flex-col justify-between">
        <div key={`${userRole}-${activeTab}`} className={slideAnimClass}>
          {children}
        </div>

        {/* Bottom 3D Slide-Show Carousel Bar */}
        <div className="no-print mt-8 glass-3d rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={goToPrevSlide}
            disabled={currentSlideIdx === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-[#B8862D]/45 bg-[#FDF9F2] dark:bg-[#240B13] disabled:opacity-40 px-4 py-2 text-xs font-bold text-[#4A1220] dark:text-[#FAF3E8] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#B8862D]" />
            <span>Previous Slide</span>
          </button>

          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setActiveTab(s.id)}
                title={s.label}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  activeTab === s.id
                    ? 'w-8 bg-gradient-to-r from-[#7A1C33] to-[#D4AF37]'
                    : 'w-2.5 bg-[#B8862D]/35 hover:bg-[#B8862D]/65'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          <button
            onClick={goToNextSlide}
            disabled={currentSlideIdx === slides.length - 1}
            className="shimmer-sweep inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6E1D32] to-[#521223] disabled:opacity-40 text-[#FAF3E8] border border-[#D4AF37]/45 px-4 py-2 text-xs font-bold shadow-sm cursor-pointer"
          >
            <span>Next Slide</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#F0CA6C]" />
          </button>
        </div>
      </main>
    </div>
  );
};
