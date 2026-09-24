import React from 'react';
import { SeverityLevel } from '../../types';
import { AlertTriangle, AlertCircle, Info, ShieldAlert } from 'lucide-react';

interface SeverityBadgeProps {
  severity: SeverityLevel | string;
  threatScore?: number;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  threatScore,
  size = 'md',
  showIcon = true,
}) => {
  const normSeverity = severity || 'Moderate';

  let badgeStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600';
  let dotStyle = 'bg-slate-400 dark:bg-slate-300';
  let IconComponent = Info;

  switch (normSeverity) {
    case 'Critical':
      badgeStyle = 'bg-rose-100 dark:bg-rose-950/90 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-500/80 shadow-glow-rose';
      dotStyle = 'bg-rose-500 dark:bg-rose-400 animate-pulse';
      IconComponent = ShieldAlert;
      break;
    case 'High':
      badgeStyle = 'bg-amber-100 dark:bg-amber-950/90 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/80 shadow-glow-amber';
      dotStyle = 'bg-amber-500 dark:bg-amber-400';
      IconComponent = AlertTriangle;
      break;
    case 'Moderate':
      badgeStyle = 'bg-yellow-100 dark:bg-yellow-950/80 text-yellow-800 dark:text-yellow-100 border-yellow-300 dark:border-yellow-500/80';
      dotStyle = 'bg-yellow-500 dark:bg-yellow-400';
      IconComponent = AlertCircle;
      break;
    case 'Low':
      badgeStyle = 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/80 shadow-glow-emerald';
      dotStyle = 'bg-emerald-500 dark:bg-emerald-400';
      IconComponent = Info;
      break;
  }

  const sizeStyles = {
    sm: 'text-[11px] px-2.5 py-0.5 font-bold',
    md: 'text-xs px-3 py-1 font-bold',
    lg: 'text-xs px-3.5 py-1.5 font-extrabold',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${badgeStyle} ${sizeStyles[size]} transition-all`}>
      <span className={`w-2 h-2 rounded-full ${dotStyle} shrink-0`} />
      <span className="tracking-wide">{normSeverity}</span>
      {threatScore !== undefined && (
        <span className="text-[10px] font-mono opacity-90 font-semibold ml-0.5">
          ({threatScore}/100)
        </span>
      )}
    </span>
  );
};
