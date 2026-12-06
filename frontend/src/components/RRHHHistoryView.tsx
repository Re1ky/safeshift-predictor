import React from 'react';
import {
  ShieldCheck,
  ArrowLeft,
  Download,
  FileText,
  UserCheck,
  Clock,
  CheckCircle2,
  Database,
} from 'lucide-react';
import { motion } from 'motion/react';

export interface HistoryRecord {
  id: string;
  fecha: string;
  trabajadorOrigen: string;
  rutOrigen: string;
  trabajadorReemplazo: string;
  accion: string;
  motivo: string;
  supervisor: string;
}

interface RRHHHistoryViewProps {
  records: HistoryRecord[];
  onBackToTurnos: () => void;
}

export function RRHHHistoryView({
  records,
  onBackToTurnos,
}: RRHHHistoryViewProps) {
  // Función que genera y descarga el archivo CSV codificado en UTF-8 con BOM para Excel
  const handleExportCSV = () => {
    const headers = [
      'ID_Registro',
      'Fecha_Hora',
      'Trabajador_Bloqueado',
      'RUT_Trabajador',
      'Sustituto_Asignado',
      'Medida_Preventiva',
      'Motivo_Legal_Art38',
      'Supervisor_Autorizador',
    ];

    const escapeCSV = (val: string) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = records.map((r) =>
      [
        escapeCSV(r.id),
        escapeCSV(r.fecha),
        escapeCSV(r.trabajadorOrigen),
        escapeCSV(r.rutOrigen),
        escapeCSV(r.trabajadorReemplazo),
        escapeCSV(r.accion),
        escapeCSV(r.motivo),
        escapeCSV(r.supervisor),
      ].join(';')
    );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Auditoria_RRHH_Art38_SafeShift.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera de la vista con botón de Exportación CSV */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-600 shadow-2xs shrink-0 mt-0.5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Historial Transaccional RRHH y Cumplimiento Art. 38
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Registro inmutable de bloqueos preventivos y reasignaciones auditables ante la Dirección del Trabajo (PostgreSQL).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleExportCSV}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 disabled:opacity-50 text-white shadow-[0_2px_10px_-2px_rgba(16,185,129,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Auditoría RRHH (.CSV)</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onBackToTurnos}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Turnos Activos</span>
          </motion.button>
        </div>
      </div>

      {/* Tarjetas de resumen normativo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/85 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.04)] flex items-center gap-4"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 to-emerald-600" />
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Intervenciones (BD)
            </p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {records.length} registros
            </p>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/85 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.04)] flex items-center gap-4"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-400 to-indigo-600" />
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center text-blue-600 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Normativa Aplicada
            </p>
            <p className="text-sm font-extrabold text-slate-900 mt-0.5">
              Art. 38 Código del Trabajo
            </p>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/85 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.04)] flex items-center gap-4"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 to-amber-500" />
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Persistencia Transaccional
            </p>
            <p className="text-sm font-extrabold text-emerald-700 flex items-center gap-1.5 mt-0.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>ACID Verificado (Prisma ORM)</span>
            </p>
          </div>
        </motion.div>
      </div>

      {/* Tabla de Historial RRHH */}
      <div className="bg-white rounded-2xl border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Database className="w-4 h-4 text-slate-700" />
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
              Bitácora de Reasignaciones y Bloqueos Preventivos
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg">
            Tabla: <code className="font-mono text-emerald-700 font-bold">HistorialReasignacion</code>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200/90 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-5 pr-4">ID</th>
                <th className="py-3.5 px-4">Fecha / Hora</th>
                <th className="py-3.5 px-4">Trabajador Bloqueado</th>
                <th className="py-3.5 px-4">Sustituto Asignado</th>
                <th className="py-3.5 px-4">Medida Preventiva</th>
                <th className="py-3.5 px-4">Motivo / Fundamento Legal</th>
                <th className="py-3.5 pl-4 pr-5">Autorizado Por</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((rec, idx) => (
                <motion.tr
                  key={rec.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(idx * 0.02, 0.2) }}
                  className="hover:bg-slate-50/90 transition-colors"
                >
                  <td className="py-3.5 pl-5 pr-4 font-mono text-xs text-slate-500">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70">
                      {rec.id}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-700 tabular-nums text-xs">
                    {rec.fecha}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">
                      {rec.trabajadorOrigen}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      RUT: {rec.rutOrigen}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {rec.trabajadorReemplazo}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200/80">
                      {rec.accion}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 max-w-xs text-xs leading-relaxed">
                    {rec.motivo}
                  </td>
                  <td className="py-3.5 pl-4 pr-5 font-semibold text-slate-700 whitespace-nowrap text-xs">
                    {rec.supervisor}
                  </td>
                </motion.tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                      <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-slate-400" />
                      </div>
                      <p className="text-sm font-semibold text-slate-600">
                        No hay registros de reasignación en la base de datos.
                      </p>
                      <p className="text-xs text-slate-400">
                        Las intervenciones preventivas confirmadas aparecerán aquí automáticamente.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
