import React, { useState } from 'react';
import {
  Search,
  Filter,
  ChevronDown,
  Check,
  Moon,
  Sun,
  RefreshCw,
  Lock,
  X,
  Users,
  ArrowUpRight,
  AlertOctagon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Worker, RiskLevel } from '../types/worker';
import { RiskBadge } from './RiskBadge';

interface WorkerTableProps {
  workers: Worker[];
  onOpenReassign: (worker: Worker) => void;
  onOpenDetail: (worker: Worker) => void;
  selectedRiskFilter: 'ALL' | RiskLevel;
  onSelectRiskFilter: (filter: 'ALL' | RiskLevel) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalPoolCount?: number;
}

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
};

export const WorkerTable: React.FC<WorkerTableProps> = ({
  workers,
  onOpenReassign,
  onOpenDetail,
  selectedRiskFilter,
  onSelectRiskFilter,
  searchQuery,
  onSearchChange,
  totalPoolCount = 48,
}) => {
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  const filterOptions: {
    label: string;
    value: 'ALL' | RiskLevel;
    dotColor: string;
  }[] = [
    { label: 'Todos los riesgos', value: 'ALL', dotColor: 'bg-slate-400' },
    { label: 'Normal (<50%)', value: 'NORMAL', dotColor: 'bg-emerald-500' },
    { label: 'Alerta (50% - 80%)', value: 'ALERTA', dotColor: 'bg-amber-500' },
    { label: 'Crítico (>80%)', value: 'CRITICO', dotColor: 'bg-red-600' },
  ];

  const renderShiftBadge = (turno: Worker['turno']) => {
    switch (turno) {
      case 'Noche':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50/90 text-indigo-700 border border-indigo-200/70">
            <Moon className="w-3.5 h-3.5 text-indigo-500" />
            <span>Noche</span>
          </span>
        );
      case 'Día':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50/80 text-amber-800 border border-amber-200/70">
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>Día</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50/80 text-teal-800 border border-teal-200/70">
            <RefreshCw className="w-3.5 h-3.5 text-teal-600" />
            <span>{turno}</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] border border-slate-200/85 overflow-hidden">
      {/* Table Section Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center shadow-xs shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Monitoreo de Cuadrillas - Predicción del Próximo Turno
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Evaluación preventiva en tiempo real por carga horaria y rotación nocturna
              </p>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search bar */}
            <div className="relative w-full sm:w-72 lg:w-80 group">
              <Search className="w-4 h-4 text-slate-400 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar por nombre, RUT, cargo o turno..."
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-[13px] bg-white border border-slate-200/95 rounded-xl text-slate-800 placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="w-3 h-3" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Filter Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
                className={`w-full sm:w-auto inline-flex items-center justify-between sm:justify-center gap-2 px-3.5 py-2 text-xs sm:text-[13px] font-semibold rounded-xl border shadow-2xs transition-all cursor-pointer ${
                  selectedRiskFilter !== 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                    : 'bg-white text-slate-700 border-slate-200/95 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Filter
                    className={`w-3.5 h-3.5 ${
                      selectedRiskFilter !== 'ALL' ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  />
                  <span>
                    {selectedRiskFilter === 'ALL'
                      ? 'Filtrar por Riesgo'
                      : `Filtro: ${selectedRiskFilter}`}
                  </span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    filterDropdownOpen ? 'rotate-180' : ''
                  } ${selectedRiskFilter !== 'ALL' ? 'text-slate-300' : 'text-slate-500'}`}
                />
              </button>

              <AnimatePresence>
                {filterDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setFilterDropdownOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.97 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      className="absolute right-0 mt-2 w-52 bg-white border border-slate-200/90 rounded-xl shadow-[0_12px_32px_-4px_rgba(15,23,42,0.14)] z-30 py-1.5 text-xs overflow-hidden"
                    >
                      {filterOptions.map((opt) => {
                        const active = selectedRiskFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              onSelectRiskFilter(opt.value);
                              setFilterDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between font-medium transition-colors cursor-pointer ${
                              active
                                ? 'bg-slate-100/90 text-slate-900 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${opt.dotColor}`} />
                              <span>{opt.label}</span>
                            </div>
                            {active && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Table Wrapper */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200/90 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th scope="col" className="py-3.5 pl-5 pr-4">
                Rut
              </th>
              <th scope="col" className="py-3.5 px-4">
                Trabajador
              </th>
              <th scope="col" className="py-3.5 px-4">
                Turno
              </th>
              <th scope="col" className="py-3.5 px-4 text-center">
                Horas Semanales
              </th>
              <th scope="col" className="py-3.5 px-4 text-center">
                Noches Consecutivas
              </th>
              <th scope="col" className="py-3.5 px-4 text-center">
                Nivel Riesgo
              </th>
              <th scope="col" className="py-3.5 pl-4 pr-5 text-right">
                Acción
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
            {workers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                      <Search className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-600">
                      No se encontraron trabajadores que coincidan con los filtros.
                    </p>
                    <p className="text-xs text-slate-400">
                      Intenta ajustar el término de búsqueda o restablecer el filtro de riesgo.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              workers.map((w, idx) => {
                const isCritical = w.nivel === 'CRÍTICO' || w.nivel === 'CRITICO';
                const isWarning = w.nivel === 'ALERTA';
                const isBlocked = w.estadoDisponibilidad === 'BLOQUEADO_PREVENTIVO';
                const hrsPct = Math.min(100, Math.round((w.horasSemanales / 60) * 100));

                return (
                  <motion.tr
                    key={w.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.18, delay: Math.min(idx * 0.015, 0.2) }}
                    className={`group transition-colors duration-150 ${
                      isCritical
                        ? 'bg-gradient-to-r from-red-50/85 via-red-50/35 to-white hover:from-red-50 hover:via-red-50/60 hover:to-red-50/20'
                        : 'bg-white hover:bg-slate-50/90'
                    }`}
                  >
                    {/* RUT */}
                    <td className="relative py-3.5 pl-5 pr-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {isCritical && (
                        <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-red-500 to-rose-600" />
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-slate-100/80 border border-slate-200/70 text-slate-700 font-medium">
                        {w.rut}
                      </span>
                    </td>

                    {/* Trabajador */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 border shadow-2xs ${
                            isCritical
                              ? 'bg-red-100/80 text-red-700 border-red-200'
                              : isWarning
                              ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                              : 'bg-slate-100 text-slate-700 border-slate-200/80'
                          }`}
                        >
                          {getInitials(w.nombre)}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-slate-900 leading-snug">
                            {w.nombre}
                          </span>
                          {w.cargo && (
                            <span className="text-[11px] text-slate-500 truncate">
                              {w.cargo}
                            </span>
                          )}
                          {isBlocked && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-red-700 bg-red-50 border border-red-200/80 px-2 py-0.5 rounded-md font-semibold mt-1 w-fit">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Bloqueado Preventivo (Descanso 24h)</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Turno */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderShiftBadge(w.turno)}
                    </td>

                    {/* Horas Semanales */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1 min-w-[68px]">
                        <span
                          className={`tabular-nums font-bold text-[13px] ${
                            isCritical
                              ? 'text-red-700'
                              : w.horasSemanales > 45
                              ? 'text-amber-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {w.horasSemanales}{' '}
                          <span className="text-[10px] font-medium opacity-75">hrs</span>
                        </span>
                        <div className="w-14 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isCritical
                                ? 'bg-red-500'
                                : w.horasSemanales > 45
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${hrsPct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Noches Consecutivas */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[32px] px-2.5 py-0.5 rounded-lg tabular-nums font-bold text-xs border ${
                          isCritical || w.nochesConsecutivas >= 3
                            ? 'bg-red-50 text-red-700 border-red-200/80'
                            : w.nochesConsecutivas > 0
                            ? 'bg-slate-100 text-slate-700 border-slate-200/80'
                            : 'bg-slate-50 text-slate-400 border-slate-200/50'
                        }`}
                      >
                        {w.nochesConsecutivas}
                      </span>
                    </td>

                    {/* Nivel Riesgo */}
                    <td className="py-3.5 px-4 text-center">
                      <RiskBadge nivel={w.nivel} riesgo={w.riesgo} />
                    </td>

                    {/* Acción */}
                    <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                      {isCritical ? (
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => onOpenReassign(w)}
                          className="inline-flex items-center gap-1.5 bg-gradient-to-b from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold text-[11px] px-3.5 py-1.5 rounded-lg uppercase tracking-wider shadow-[0_2px_8px_-2px_rgba(220,38,38,0.5),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all cursor-pointer"
                        >
                          <AlertOctagon className="w-3.5 h-3.5" />
                          <span>REASIGNAR</span>
                        </motion.button>
                      ) : (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          type="button"
                          onClick={() => onOpenDetail(w)}
                          className="inline-flex items-center gap-1 border border-slate-200/95 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-bold text-[11px] px-3.5 py-1.5 rounded-lg uppercase tracking-wider shadow-2xs transition-all cursor-pointer"
                        >
                          <span>DETALLE</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                        </motion.button>
                      )}
                    </td>
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      <div className="px-5 py-4 border-t border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>
            Mostrando{' '}
            <span className="font-bold text-slate-800 tabular-nums">
              {workers.length}
            </span>{' '}
            de{' '}
            <span className="font-bold text-slate-800 tabular-nums">
              {totalPoolCount}
            </span>{' '}
            trabajadores monitoreados
          </span>
        </div>

        {/* Semaphoric Legend */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[11px] font-semibold">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-600 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>Normal (&lt;50%)</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-600 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
            <span>Alerta (50% - 80%)</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-600 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
            <span>Crítico (&gt;80%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
