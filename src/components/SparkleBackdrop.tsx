import React from 'react';

const SPARKLES = Array.from({ length: 28 }).map((_, i) => ({
  id: i,
  left: `${(i * 37 + 7) % 96}%`,
  top: `${(i * 53 + 11) % 92}%`,
  size: i % 3 === 0 ? 7 : i % 2 === 0 ? 5 : 3.5,
  delay: `${(i * 0.43) % 4.5}s`,
  duration: `${3.2 + (i % 4) * 0.9}s`,
}));

/**
 * Ambient champagne-gold glitter & light motes strictly placed in the background
 * layer (z-0, pointer-events-none) so cards and text remain razor-sharp.
 */
export const SparkleBackdrop: React.FC = () => {
  return (
    <div className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-grid-3d opacity-75 dark:opacity-50" />
      <div className="animate-aurora absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full bg-[#7A1C33]/16 blur-3xl" />
      <div className="animate-aurora absolute top-1/4 -right-24 h-[440px] w-[440px] rounded-full bg-[#D4AF37]/20 blur-3xl" />
      <div className="animate-aurora absolute -bottom-24 left-1/3 h-[380px] w-[380px] rounded-full bg-[#B8862D]/14 blur-3xl" />

      {SPARKLES.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full bg-gradient-to-br from-[#FFF3C4] via-[#F0CA6C] to-[#D4AF37]"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            boxShadow: '0 0 12px 2px rgba(212, 175, 55, 0.55)',
            animation: `glitterTwinkle ${s.duration} ease-in-out ${s.delay} infinite`,
          }}
        />
      ))}
    </div>
  );
};
