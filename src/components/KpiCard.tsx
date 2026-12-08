import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Tilt3DCard } from './Tilt3DCard';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'emerald' | 'blue' | 'amber' | 'violet' | 'rose' | 'slate';
  badge?: string;
}

const ACCENT_CLASSES: Record<NonNullable<KpiCardProps['accent']>, string> = {
  emerald: 'bg-[#7A1C33]/12 text-[#7A1C33] dark:text-[#E5B85C] dark:bg-[#D4AF37]/15 border-[#7A1C33]/25 dark:border-[#D4AF37]/30',
  blue: 'bg-[#B8862D]/14 text-[#8C6216] dark:text-[#E5B85C] border-[#B8862D]/30',
  amber: 'bg-[#9E3B33]/12 text-[#9E3B33] dark:text-[#E89B7C] border-[#9E3B33]/25',
  violet: 'bg-[#5C2A4D]/12 text-[#5C2A4D] dark:text-[#DFB4CF] border-[#5C2A4D]/25',
  rose: 'bg-rose-700/12 text-rose-800 dark:text-rose-300 border-rose-700/25',
  slate: 'bg-[#8C5A2B]/12 text-[#6E4726] dark:text-[#DFCBB2] border-[#8C5A2B]/25',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'emerald',
  badge,
}) => {
  return (
    <Tilt3DCard glowColor="rgba(212, 175, 55, 0.22)" intensity={8}>
      <div className="glass-3d rounded-2xl p-4 h-full transition-shadow hover:shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4E4B] dark:text-[#D4BFA8]">
              {title}
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-[#2A0D16] dark:text-[#FAF3E8]">
                {value}
              </span>
              {badge && (
                <span className="inline-flex items-center rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 px-2 py-0.5 text-[11px] font-bold text-[#7A1C33] dark:text-[#F0CA6C]">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="mt-1 text-xs text-[#6B4E4B] dark:text-[#C5AE96] truncate">
                {subtitle}
              </p>
            )}
          </div>
          <div className={`shrink-0 rounded-xl border p-2.5 shadow-sm ${ACCENT_CLASSES[accent]}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </div>
    </Tilt3DCard>
  );
};
