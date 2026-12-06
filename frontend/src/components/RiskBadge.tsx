import React from 'react';
import { RiskLevel } from '../types/worker';

interface RiskBadgeProps {
  nivel: RiskLevel;
  riesgo?: number;
  label?: string;
  variant?: 'table' | 'substitute';
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  nivel,
  riesgo,
  label,
  variant = 'table',
}) => {
  if (variant === 'substitute') {
    if (nivel === 'NORMAL') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border border-emerald-500/30 bg-emerald-50/90 text-emerald-700 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          {label || 'RIESGO BAJO'}
        </span>
      );
    }
    if (nivel === 'ALERTA') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border border-amber-300 bg-amber-50 text-amber-700 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          {label || 'RIESGO MEDIO'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border border-red-400/40 bg-red-50 text-red-700 shadow-2xs">
        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
        {label || 'RIESGO ALTO'}
      </span>
    );
  }

  // Standard table badge with percentage
  switch (nivel) {
    case 'NORMAL':
      return (
        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] tracking-wide whitespace-nowrap tabular-nums">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span>{label || `NORMAL ${riesgo !== undefined ? `${riesgo}%` : ''}`}</span>
        </span>
      );
    case 'ALERTA':
      return (
        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] tracking-wide whitespace-nowrap tabular-nums">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
          <span>{label || `ALERTA ${riesgo !== undefined ? `${riesgo}%` : ''}`}</span>
        </span>
      );
    case 'CRITICO':
    case 'CRÍTICO':
      return (
        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200 shadow-[0_1px_3px_rgba(220,38,38,0.1),inset_0_1px_0_rgba(255,255,255,0.8)] tracking-wide whitespace-nowrap tabular-nums">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
          </span>
          <span>{label || `CRÍTICO ${riesgo !== undefined ? `${riesgo}%` : ''}`}</span>
        </span>
      );
    default:
      return null;
  }
};
