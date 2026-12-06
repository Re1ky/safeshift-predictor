import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  X,
  ChevronDown,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Worker, ReassignmentPayload } from '../types/worker';
import { SUBSTITUTE_CANDIDATES } from '../data/mockWorkers';
import { RiskBadge } from './RiskBadge';

interface ReassignmentModalProps {
  isOpen: boolean;
  worker: Worker | null;
  availableSubstitutes?: Worker[];
  onClose: () => void;
  onConfirm: (payload: ReassignmentPayload) => Promise<void> | void;
}

export const ReassignmentModal: React.FC<ReassignmentModalProps> = ({
  isOpen,
  worker,
  availableSubstitutes = [],
  onClose,
  onConfirm,
}) => {
  const [actionPreventiva, setActionPreventiva] = useState(
    'Bloqueado Preventivo (Descanso 24h)',
  );

  // Construye lista de candidatos reales desde PostgreSQL con riesgo NORMAL y DISPONIBLE (RF05)
  const candidates =
    availableSubstitutes.length > 0
      ? availableSubstitutes.map((w) => ({
          id: w.id,
          nombre: w.nombre,
          rut: w.rut,
          cargo: w.cargo,
          riesgo: w.riesgo,
          nivel: 'NORMAL' as const,
          riskLabel: `RIESGO BAJO (${w.riesgo}%)`,
        }))
      : SUBSTITUTE_CANDIDATES.map((c) => ({
          ...c,
          cargo: 'Operario Disponible',
        }));

  const [selectedSubstituteId, setSelectedSubstituteId] = useState(
    candidates[0]?.id || 'w-10',
  );
  const [motivo, setMotivo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (candidates.length > 0) {
      setSelectedSubstituteId(candidates[0].id);
    }
  }, [worker, availableSubstitutes.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker) return;
    setIsSubmitting(true);

    await onConfirm({
      workerId: worker.id,
      accionPreventiva: actionPreventiva,
      substituteId: selectedSubstituteId,
      motivo:
        motivo.trim() ||
        'Protocolo de prevención de fatiga extrema aplicado (Art. 38 Código del Trabajo).',
    });

    setIsSubmitting(false);
    setMotivo('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && worker && (
        <motion.div
          key="reassign-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => !isSubmitting && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <motion.div
            key="reassign-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="bg-white rounded-2xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.45)] max-w-xl w-full overflow-hidden border border-slate-200/90 flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="relative bg-gradient-to-r from-red-600 via-red-600 to-rose-700 text-white px-5 py-4 flex items-center justify-between shrink-0 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shadow-2xs">
                  <ShieldAlert className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2
                    id="modal-title"
                    className="text-xs sm:text-sm font-bold tracking-wider uppercase text-white"
                  >
                    GESTIÓN PREVENTIVA: REASIGNACIÓN DE TURNO
                  </h2>
                  <p className="text-[11px] text-red-100/90 font-medium">
                    Transacción atómica ACID con validación de concurrencia
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {/* Summary Alert Box (Explicabilidad de Caja Blanca) */}
              <div className="bg-gradient-to-br from-red-50/90 to-rose-50/50 border border-red-200/90 rounded-xl p-4 text-xs shadow-2xs">
                <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-red-200/60">
                  <div className="flex items-center gap-1.5 text-red-900 font-bold">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Explicabilidad del Diagnóstico ML (Caja Blanca)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold tracking-wide tabular-nums">
                    CRÍTICO {worker.riesgo}%
                  </span>
                </div>

                <ul className="space-y-2 text-slate-800 font-medium text-xs sm:text-[13px]">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                    <span>
                      <strong className="text-slate-900">Trabajador en Riesgo:</strong>{' '}
                      {worker.nombre} ({worker.cargo}) —{' '}
                      <span className="font-mono text-xs text-slate-600">
                        RUT: {worker.rut}
                      </span>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                    <span>
                      <strong className="text-slate-900">Diagnóstico Motor (.pkl):</strong>{' '}
                      Nivel de Fatiga CRÍTICO ({worker.riesgo}%)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                    <span>
                      <strong className="text-slate-900">Factores Gatillantes:</strong>{' '}
                      {worker.nochesConsecutivas} Turnos nocturnos seguidos +{' '}
                      {worker.horasSemanales} Horas semanales acumuladas +{' '}
                      {worker.ultimoDescansoHoras ?? 8}h de descanso previo
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                    <span>
                      <strong className="text-slate-900">Protocolo RRHH:</strong>{' '}
                      Descanso compensatorio obligatorio (Art. 38 Código del Trabajo)
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-4">
                <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase block">
                  ACCIÓN VINCULANTE DEL SUPERVISOR:
                </span>

                {/* Step 1: Action Selector */}
                <div>
                  <label
                    htmlFor="action-preventiva"
                    className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold inline-flex items-center justify-center">
                      1
                    </span>
                    <span>Paso 1: Nuevo Estado del Trabajador en PostgreSQL</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                      <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
                    </div>
                    <select
                      id="action-preventiva"
                      value={actionPreventiva}
                      onChange={(e) => setActionPreventiva(e.target.value)}
                      className="w-full bg-slate-50/70 hover:bg-white border border-slate-200/95 rounded-xl pl-8 pr-9 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 appearance-none shadow-2xs transition-all cursor-pointer"
                    >
                      <option value="Bloqueado Preventivo (Descanso 24h)">
                        Bloqueado Preventivo (Descanso 24h)
                      </option>
                      <option value="Permiso Compensatorio (Descanso 48h)">
                        Permiso Compensatorio (Descanso 48h)
                      </option>
                      <option value="Cambio a Turno Diurno Liviano">
                        Cambio a Turno Diurno Liviano
                      </option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Step 2: Select Substitute dynamically filtered from DB */}
                <div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-2">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Paso 2: Seleccionar Trabajador Sustituto (Filtro Dinámico en BD: Riesgo Bajo &amp; Disponible — {candidates.length} candidatos)
                    </span>
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {candidates.map((cand) => {
                      const isChecked = selectedSubstituteId === cand.id;
                      return (
                        <label
                          key={cand.id}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all duration-150 ${
                            isChecked
                              ? 'border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500 shadow-2xs'
                              : 'border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="substitute"
                              value={cand.id}
                              checked={isChecked}
                              onChange={() => setSelectedSubstituteId(cand.id)}
                              className="sr-only"
                            />
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                                isChecked
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                            </div>
                            <div>
                              <span className="text-xs sm:text-sm font-bold text-slate-900 block leading-snug">
                                {cand.nombre}
                              </span>
                              <span className="text-[11px] text-slate-500 font-medium">
                                {cand.cargo} · <span className="font-mono">RUT: {cand.rut}</span>
                              </span>
                            </div>
                          </div>

                          <RiskBadge
                            nivel={cand.nivel}
                            label={cand.riskLabel}
                            variant="substitute"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3: Movement Reason */}
                <div>
                  <label
                    htmlFor="motivo-movimiento"
                    className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold inline-flex items-center justify-center">
                      3
                    </span>
                    <span>Paso 3: Motivo del Movimiento (Auditoría Art. 38)</span>
                  </label>
                  <textarea
                    id="motivo-movimiento"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    rows={2}
                    placeholder="Describa brevemente la justificación médica o de seguridad para esta reasignación obligatoria..."
                    className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl p-3 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 resize-none shadow-2xs transition-all"
                  />
                </div>
              </div>

              {/* Modal Footer Buttons */}
              <div className="border-t border-slate-200/80 pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-gradient-to-b from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_14px_-2px_rgba(220,38,38,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all cursor-pointer disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Ejecutando Transacción ACID...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4" />
                      <span>Confirmar Reasignación y Actualizar BD</span>
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
