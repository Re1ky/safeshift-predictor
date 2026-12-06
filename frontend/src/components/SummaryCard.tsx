import React from 'react';
import { Users, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { RiskLevel } from '../types/worker';

export type FilterCategory = 'ALL' | RiskLevel;

interface SummaryCardProps {
  title: string;
  value: number;
  type: 'total' | 'normal' | 'alerta' | 'critico';
  isSelected?: boolean;
  onClick?: () => void;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  type,
  isSelected,
  onClick,
}) => {
  const getCardConfig = () => {
    switch (type) {
      case 'total':
        return {
          accentBar: 'from-slate-500 to-slate-700',
          ambientGlow: 'from-slate-500/8 via-transparent to-transparent',
          iconBg: 'bg-slate-100 border-slate-200/80 text-slate-700',
          icon: <Users className="w-5 h-5 text-slate-700" />,
          ringColor: 'ring-2 ring-slate-700/80 border-slate-400',
          activePill: 'bg-slate-100 text-slate-700',
          valueColor: 'text-slate-900',
        };
      case 'normal':
        return {
          accentBar: 'from-emerald-400 to-emerald-600',
          ambientGlow: 'from-emerald-500/10 via-transparent to-transparent',
          iconBg: 'bg-emerald-50 border-emerald-200/70 text-emerald-600',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
          ringColor: 'ring-2 ring-emerald-500 border-emerald-400',
          activePill: 'bg-emerald-50 text-emerald-700',
          valueColor: 'text-slate-900',
        };
      case 'alerta':
        return {
          accentBar: 'from-amber-400 to-amber-500',
          ambientGlow: 'from-amber-500/10 via-transparent to-transparent',
          iconBg: 'bg-amber-50 border-amber-200/70 text-amber-600',
          icon: <AlertTriangle className="w-5 h-5 text-amber-600" />,
          ringColor: 'ring-2 ring-amber-500 border-amber-400',
          activePill: 'bg-amber-50 text-amber-800',
          valueColor: 'text-slate-900',
        };
      case 'critico':
        return {
          accentBar: 'from-red-500 to-rose-600',
          ambientGlow: 'from-red-500/12 via-transparent to-transparent',
          iconBg: 'bg-red-50 border-red-200/80 text-red-600',
          icon: <ShieldAlert className="w-5 h-5 text-red-600" />,
          ringColor: 'ring-2 ring-red-500 border-red-400',
          activePill: 'bg-red-50 text-red-700',
          valueColor: value > 0 ? 'text-red-600' : 'text-slate-900',
        };
    }
  };

  const config = getCardConfig();

  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`group relative overflow-hidden bg-white rounded-2xl p-5 border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_-6px_rgba(15,23,42,0.1)] transition-shadow cursor-pointer select-none ${
        isSelected ? config.ringColor : 'hover:border-slate-300/90'
      }`}
    >
      {/* Top accent gradient bar */}
      <div
        className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${config.accentBar}`}
      />

      {/* Subtle radial ambient tint */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${config.ambientGlow} opacity-75 group-hover:opacity-100 transition-opacity`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            {type === 'critico' && value > 0 && (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
              </span>
            )}
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              {title}
            </span>
          </div>

          <div className="flex items-baseline gap-2.5">
            <motion.span
              key={value}
              initial={{ opacity: 0.4, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`text-3xl sm:text-[34px] font-extrabold tracking-tight tabular-nums leading-none ${config.valueColor}`}
            >
              {value}
            </motion.span>
            {isSelected && (
              <span
                className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${config.activePill}`}
              >
                Filtro activo
              </span>
            )}
          </div>
        </div>

        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform duration-200 ${config.iconBg}`}
        >
          {config.icon}
        </div>
      </div>
    </motion.div>
  );
};
