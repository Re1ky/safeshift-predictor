import React from 'react';
import {
  X,
  User,
  Clock,
  Moon,
  ShieldCheck,
  AlertCircle,
  Calendar,
  AlertOctagon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Worker } from '../types/worker';
import { RiskBadge } from './RiskBadge';

interface WorkerDetailModalProps {
  isOpen: boolean;
  worker: Worker | null;
  onClose: () => void;
  onOpenReassign?: (worker: Worker) => void;
}

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
};

export const WorkerDetailModal: React.FC<WorkerDetailModalProps> = ({
  isOpen,
  worker,
  onClose,
  onOpenReassign,
}) => {
  const isCritical =
    worker?.nivel === 'CRÍTICO' || worker?.nivel === 'CRITICO';

  return (
    <AnimatePresence>
      {isOpen && worker && (
        <motion.div
          key="detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            key="detail-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="bg-white rounded-2xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.45)] max-w-lg w-full overflow-hidden border border-slate-200/90"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0B1120] to-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <User className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold tracking-wider uppercase">
                    Ficha del Trabajador
                  </h3>
                  <p className="text-[11px] text-slate-400">
                     Expediente operativo sincronizado en tiempo real
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Cerrar ficha"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 sm:p-6 space-y-5">
              {/* Identity Info */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-extrabold border shadow-2xs shrink-0 ${
                      isCritical
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-emerald-50/70 text-emerald-800 border-emerald-200/80'
                    }`}
                  >
                    {getInitials(worker.nombre)}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900 leading-snug">
                      {worker.nombre}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {worker.cargo} ·{' '}
                      <span className="font-mono text-slate-600">
                        RUT: {worker.rut}
                      </span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded-lg">
                        Turno: {worker.turno}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded-lg">
                        Estado: {worker.estadoDisponibilidad}
                      </span>
                    </div>
                  </div>
                </div>
                <RiskBadge nivel={worker.nivel} riesgo={worker.riesgo} />
              </div>

              {/* Operational Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 hover:border-slate-300/80 transition-colors">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-semibold">Horas Semanales</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {worker.horasSemanales} hrs
                  </p>
                  <span
                    className={`inline-block mt-1 text-[11px] font-medium ${
                      worker.horasSemanales > 45
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {worker.horasSemanales > 45
                      ? '⚠️ Excede límite ordinario'
                      : '✓ Dentro de límite ordinario'}
                  </span>
                </div>

                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 hover:border-slate-300/80 transition-colors">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1.5">
                    <Moon className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="font-semibold">Noches Seguidas</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {worker.nochesConsecutivas} noches
                  </p>
                  <span
                    className={`inline-block mt-1 text-[11px] font-medium ${
                      worker.nochesConsecutivas >= 3
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {worker.nochesConsecutivas >= 3
                      ? '⚠️ Alto desgaste circadiano'
                      : '✓ Normal'}
                  </span>
                </div>

                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 hover:border-slate-300/80 transition-colors">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-teal-600" />
                    <span className="font-semibold">Último Descanso</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {worker.ultimoDescansoHoras || 12} hrs
                  </p>
                  <span className="inline-block mt-1 text-[11px] text-slate-500">
                    Ventana de reposo
                  </span>
                </div>

                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 hover:border-slate-300/80 transition-colors">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1.5">
                    <ShieldCheck
                      className={`w-3.5 h-3.5 ${
                        isCritical ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    />
                    <span className="font-semibold">Cumplimiento Legal</span>
                  </div>
                  <p
                    className={`text-sm font-extrabold mt-0.5 ${
                      isCritical ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {isCritical ? 'Art. 38 En Infracción' : 'Conforme Art. 38'}
                  </p>
                  <span className="inline-block mt-1 text-[11px] text-slate-500">
                    Código del Trabajo
                  </span>
                </div>
              </div>

              {/* Reassignment info if applied */}
              {worker.accionPreventiva && (
                <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-1 shadow-2xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-1">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Medida Preventiva Aplicada</span>
                  </div>
                  <p>
                    <strong>Acción:</strong> {worker.accionPreventiva}
                  </p>
                  {worker.sustitutoAsignado && (
                    <p>
                      <strong>Sustituto:</strong> {worker.sustitutoAsignado}
                    </p>
                  )}
                  {worker.motivoReasignacion && (
                    <p>
                      <strong>Motivo:</strong> {worker.motivoReasignacion}
                    </p>
                  )}
                </div>
              )}

              {/* Action button if critical */}
              {isCritical && onOpenReassign && (
                <div className="pt-1">
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReassign(worker);
                    }}
                    className="w-full bg-gradient-to-b from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold text-xs py-2.5 rounded-xl shadow-[0_4px_14px_-2px_rgba(220,38,38,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <AlertOctagon className="w-4 h-4" />
                    <span>Reasignar Trabajador Inmediatamente</span>
                  </motion.button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-slate-50/80 border-t border-slate-200/80 px-5 py-3.5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 bg-white text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
