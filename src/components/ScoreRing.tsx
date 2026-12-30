import { useEffect, useState } from 'react';

interface ScoreRingProps {
  score: number | null;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function getScoreColor(score: number | null): {
  stroke: string;
  textClass: string;
  label: string;
} {
  if (score === null) {
    return { stroke: '#525252', textClass: 'text-neutral-400', label: 'Unavailable' };
  }
  if (score >= 80) {
    return { stroke: '#22C55E', textClass: 'text-[#22C55E]', label: 'Strong' };
  }
  if (score >= 60) {
    return { stroke: '#FFD600', textClass: 'text-[#FFD600]', label: 'Fair' };
  }
  return { stroke: '#EF4444', textClass: 'text-[#EF4444]', label: 'Needs Work' };
}

export function ScoreRing({ score, size = 112, strokeWidth = 8, label }: ScoreRingProps) {
  const [displayValue, setDisplayValue] = useState(score === null ? 0 : 0);

  useEffect(() => {
    if (score === null) return;
    let frame = 0;
    const target = Math.max(0, Math.min(100, Math.round(score)));
    const duration = 550;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = score === null ? 0 : Math.max(0, Math.min(100, displayValue));
  const offset = circumference - (pct / 100) * circumference;
  const meta = getScoreColor(score);

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#262626"
            strokeWidth={strokeWidth}
          />
          {score !== null && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={meta.stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 180ms ease-out' }}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-mono font-semibold tabular-nums leading-none ${size >= 110 ? 'text-3xl' : 'text-xl'} text-white`}>
            {score === null ? '—' : displayValue}
          </span>
          <span className={`text-[11px] font-medium mt-1 ${meta.textClass}`}>
            {meta.label}
          </span>
        </div>
      </div>
      {label && <span className="text-xs text-[#A3A3A3] text-center">{label}</span>}
    </div>
  );
}
