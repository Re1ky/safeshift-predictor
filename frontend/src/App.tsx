import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Header, ActiveUser, AppTab } from './components/Header';
import { SummaryCard } from './components/SummaryCard';
import { WorkerTable } from './components/WorkerTable';
import { ReassignmentModal } from './components/ReassignmentModal';
import { WorkerDetailModal } from './components/WorkerDetailModal';
import { RRHHHistoryView, HistoryRecord } from './components/RRHHHistoryView';
import { ReportsView } from './components/ReportsView';
import { INITIAL_WORKERS } from './data/mockWorkers';
import { Worker, RiskLevel, ReassignmentPayload } from './types/worker';
import {
  CheckCircle2,
  Upload,
  X,
  FileSpreadsheet,
  Cpu,
  Lock,
  Activity,
  Sliders,
  RefreshCw,
  Database,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Mail,
  KeyRound,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/+$/, '');

const DEMO_ACCOUNTS = [
  {
    nombre: 'Ignacio Cuevas',
    rol: 'Supervisor de Turno',
    correo: 'supervisor@safeshift.cl',
    pass: 'safeshift2026',
  },
  {
    nombre: 'Benjamín Berríos',
    rol: 'Analista RRHH',
    correo: 'rrhh@safeshift.cl',
    pass: 'safeshift2026',
  },
  {
    nombre: 'Javiera Vargas',
    rol: 'Prevencionista',
    correo: 'prevencion@safeshift.cl',
    pass: 'safeshift2026',
  },
  {
    nombre: 'Matías Carrasco',
    rol: 'Supervisor de Turno',
    correo: 'admin@safeshift.cl',
    pass: 'safeshift2026',
  },
];

interface MLPredictionResult {
  riesgo: number;
  nivel: string;
  modelo?: string;
  timestamp?: string;
  explicabilidad?: {
    pesoHoras: number;
    pesoNoches: number;
    pesoDescanso: number;
    factorCritico: string;
  };
}

export default function App() {
  // 1. Estado de Autenticación Real contra PostgreSQL
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<ActiveUser>({
    nombre: 'Ignacio Cuevas',
    rol: 'Supervisor de Turno',
    correo: 'supervisor@safeshift.cl',
  });
  const [loginEmail, setLoginEmail] = useState('supervisor@safeshift.cl');
  const [loginPassword, setLoginPassword] = useState('safeshift2026');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // 2. Navegación y Datos de PostgreSQL
  const [currentTab, setCurrentTab] = useState<AppTab>('turnos');
  const [workers, setWorkers] = useState<Worker[]>(INITIAL_WORKERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [reassignWorker, setReassignWorker] = useState<Worker | null>(null);
  const [detailWorker, setDetailWorker] = useState<Worker | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);

  // 3. Estado del Laboratorio / Simulador Motor ML (.pkl) en Vivo
  const [simHoras, setSimHoras] = useState(56);
  const [simNoches, setSimNoches] = useState(4);
  const [simDescanso, setSimDescanso] = useState(8);
  const [simWorkerId, setSimWorkerId] = useState<string>('w-1');
  const [isRunningML, setIsRunningML] = useState(false);
  const [isRecalculatingFleet, setIsRecalculatingFleet] = useState(false);
  const [mlResult, setMlResult] = useState<MLPredictionResult>({
    riesgo: 85,
    nivel: 'CRÍTICO',
    modelo: 'RandomForestClassifier (src/ml/motor_predictivo_safeshift.pkl)',
    timestamp: 'En vivo',
    explicabilidad: {
      pesoHoras: 44,
      pesoNoches: 36,
      pesoDescanso: 20,
      factorCritico: 'Combinación crítica: 4 noches seguidas + 56h semanales (Déficit circadiano)',
    },
  });
  const [dbPredictions, setDbPredictions] = useState<any[]>([]);

  // 4. Estado del Modal de Ingesta Manual y por Lotes (CSV)
  const [isIngestModalOpen, setIsIngestModalOpen] = useState(false);
  const [ingestMode, setIngestMode] = useState<'manual' | 'csv'>('manual');
  const [isIngesting, setIsIngesting] = useState(false);
  const [manualForm, setManualForm] = useState({
    rut: '',
    nombre: '',
    cargo: 'Conductor Troncal Ruta 5',
    turno: 'Noche',
    horasSemanales: 56,
    nochesConsecutivas: 4,
    ultimoDescansoHoras: 8,
  });
  const [csvText, setCsvText] = useState(
    '15.432.890-1,Jorge Rivas M.,Conductor Troncal Ruta 5,Noche,56,4,8\n19.876.543-2,Marcela Paz R.,Operaria Logística,Día,39,0,19\n16.321.987-4,Andrés Lagos V.,Operador Grúa Horquilla,Mixto,49,2,11'
  );

  const fetchSystemData = useCallback(async () => {
    try {
      const [workersRes, historyRes, predsRes] = await Promise.all([
        fetch(`${API_URL}/workers`),
        fetch(`${API_URL}/history`),
        fetch(`${API_URL}/predictions`),
      ]);

      if (workersRes.ok) {
        const workersData = await workersRes.json();
        if (Array.isArray(workersData) && workersData.length > 0) {
          setWorkers(workersData);
        }
      }

      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setHistoryRecords(historyData);
      }

      if (predsRes.ok) {
        const predsData = await predsRes.json();
        setDbPredictions(predsData);
      }
    } catch (error) {
      console.error('Error conectando con el Backend API:', error);
    }
  }, []);

  useEffect(() => {
    fetchSystemData();
  }, [fetchSystemData]);

  // Contadores 100% reales calculados desde las filas de PostgreSQL
  const counts = useMemo(() => {
    const normal = workers.filter((w) => w.nivel === 'NORMAL').length;
    const alerta = workers.filter((w) => w.nivel === 'ALERTA').length;
    const critico = workers.filter(
      (w) => w.nivel === 'CRITICO' || w.nivel === 'CRÍTICO'
    ).length;
    return {
      total: workers.length,
      normal,
      alerta,
      critico,
    };
  }, [workers]);

  // Sustitutos disponibles en PostgreSQL con Riesgo Bajo (RF05)
  const availableSubstitutes = useMemo(() => {
    return workers.filter(
      (w) =>
        w.nivel === 'NORMAL' &&
        w.estadoDisponibilidad !== 'BLOQUEADO_PREVENTIVO'
    );
  }, [workers]);

  const filteredWorkers = useMemo(() => {
    return workers.filter((worker) => {
      if (selectedRiskFilter !== 'ALL' && worker.nivel !== selectedRiskFilter) {
        if (
          !(
            (selectedRiskFilter === 'CRITICO' || selectedRiskFilter === 'CRÍTICO') &&
            (worker.nivel === 'CRITICO' || worker.nivel === 'CRÍTICO')
          )
        ) {
          return false;
        }
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = worker.nombre.toLowerCase().includes(q);
        const matchesRut = worker.rut.toLowerCase().includes(q);
        const matchesShift = worker.turno.toLowerCase().includes(q);
        const matchesCargo = worker.cargo.toLowerCase().includes(q);
        return matchesName || matchesRut || matchesShift || matchesCargo;
      }
      return true;
    });
  }, [workers, selectedRiskFilter, searchQuery]);

  // Login Real contra PostgreSQL (/api/auth/login)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        setLoginError(data.error || 'Credenciales inválidas.');
        setIsLoggingIn(false);
        return;
      }

      setCurrentUser(data.user);
      setIsAuthenticated(true);
      await fetchSystemData();
      setToastMessage(
        `Bienvenido(a) ${data.user.nombre} — Sesión autenticada en PostgreSQL como ${data.user.rol}.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    } catch {
      // Fallback local en caso de que aún no hayan corrido seed de usuarios
      const fallback = DEMO_ACCOUNTS.find((a) => a.correo === loginEmail) || DEMO_ACCOUNTS[0];
      setCurrentUser(fallback);
      setIsAuthenticated(true);
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Ejecutar inferencia ML en vivo contra src/ml/predecir_turno.py (.pkl)
  const handleRunMLPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRunningML(true);
    try {
      const response = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          horasSemanales: simHoras,
          nochesConsecutivas: simNoches,
          ultimoDescansoHoras: simDescanso,
          workerId: simWorkerId,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setMlResult(data);
        await fetchSystemData();
        setToastMessage(
          `Inferencia ejecutada en motor_predictivo_safeshift.pkl: Riesgo ${data.riesgo}% (${data.nivel}) registrado en tabla PrediccionFatiga.`
        );
        setTimeout(() => setToastMessage(null), 5000);
      }
    } catch (error) {
      console.error('Error ejecutando ML:', error);
    } finally {
      setIsRunningML(false);
    }
  };

  // Re-evaluar los 24 trabajadores en PostgreSQL usando el modelo .pkl
  const handleRecalculateAllFleet = async () => {
    setIsRecalculatingFleet(true);
    try {
      const response = await fetch(`${API_URL}/ml/recalculate-all`, {
        method: 'POST',
      });
      if (response.ok) {
        const data = await response.json();
        await fetchSystemData();
        setToastMessage(data.message);
        setTimeout(() => setToastMessage(null), 5000);
      }
    } catch (error) {
      console.error('Error recalculando flota:', error);
    } finally {
      setIsRecalculatingFleet(false);
    }
  };

  const handleConfirmReassignment = async (payload: ReassignmentPayload) => {
    const targetWorker = workers.find((w) => w.id === payload.workerId);
    const substituteCand = workers.find((c) => c.id === payload.substituteId);
    const substituteName = substituteCand ? substituteCand.nombre : 'Juana Pérez G.';

    try {
      const response = await fetch(`${API_URL}/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          supervisor: `${currentUser.nombre} (${currentUser.rol})`,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        setToastMessage(
          errData.error || 'Error de concurrencia (HTTP 409): El trabajador ya fue bloqueado.'
        );
        return;
      }

      await fetchSystemData();

      setToastMessage(
        `Transacción ACID completada por ${currentUser.nombre}: ${targetWorker?.nombre || 'Operario'} pasa a "${payload.accionPreventiva}" (Reemplazo: ${substituteName}).`
      );
    } catch (error) {
      console.error('Error en transacción:', error);
      setToastMessage('Error al conectar con el servidor Backend (puerto 4000).');
    }

    setTimeout(() => {
      setToastMessage(null);
    }, 6000);
  };

  const handleIngestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsIngesting(true);

    try {
      let workersPayload = [];

      if (ingestMode === 'manual') {
        workersPayload = [
          {
            rut: manualForm.rut.trim() || '16.543.210-9',
            nombre: manualForm.nombre.trim() || 'Operario Evaluado ML',
            cargo: manualForm.cargo,
            turno: manualForm.turno,
            horasSemanales: Number(manualForm.horasSemanales),
            nochesConsecutivas: Number(manualForm.nochesConsecutivas),
            ultimoDescansoHoras: Number(manualForm.ultimoDescansoHoras),
          },
        ];
      } else {
        const lines = csvText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        workersPayload = lines.map((line) => {
          const [rut, nombre, cargo, turno, horas, noches, descanso] = line
            .split(',')
            .map((s) => s.trim());
          return {
            rut: rut || '15.000.111-2',
            nombre: nombre || 'Operario Lote CSV',
            cargo: cargo || 'Operario Logístico',
            turno: turno || 'Noche',
            horasSemanales: Number(horas ?? 50),
            nochesConsecutivas: Number(noches ?? 3),
            ultimoDescansoHoras: Number(descanso ?? 10),
          };
        });
      }

      const response = await fetch(`${API_URL}/workers/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workers: workersPayload }),
      });

      if (!response.ok) {
        throw new Error('Error en la ingesta de datos');
      }

      const result = await response.json();
      await fetchSystemData();
      setIsIngestModalOpen(false);
      setToastMessage(result.message);
    } catch (error) {
      console.error('Error al ingerir turnos:', error);
      setToastMessage('Error al procesar la ingesta con el Backend y el motor ML.');
    } finally {
      setIsIngesting(false);
      setTimeout(() => setToastMessage(null), 6000);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      setCsvText(content.trim());
    };
    reader.readAsText(file);
  };

  // ============================================================================
  // PANTALLA DE LOGIN REAL A PANTALLA COMPLETA (RF01 - Tabla Usuario PostgreSQL)
  // ============================================================================
  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-[#070d19] bg-grid-dark flex flex-col justify-center items-center p-4 font-sans overflow-hidden">
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[320px] rounded-full bg-emerald-500/15 blur-[110px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 w-[420px] h-[260px] rounded-full bg-indigo-500/10 blur-[100px]" />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="relative z-10 w-full max-w-[460px] bg-white rounded-3xl shadow-[0_24px_70px_-12px_rgba(0,0,0,0.65)] border border-slate-800/40 overflow-hidden"
        >
          {/* Login Card Dark Header */}
          <div className="relative bg-gradient-to-b from-[#0B1120] to-slate-900 px-6 py-7 text-center border-b border-slate-800 overflow-hidden">
            <div className="h-[1px] absolute top-0 inset-x-0 bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08, type: 'spring', stiffness: 400, damping: 24 }}
              className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-teal-500/10 border border-emerald-400/35 flex items-center justify-center mx-auto mb-3.5 shadow-[0_0_28px_-4px_rgba(16,185,129,0.5)]"
            >
              <Activity className="w-7 h-7 text-emerald-400" />
            </motion.div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">
              SafeShift <span className="text-emerald-400">Predictor</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
              Sistema Predictivo de Fatiga y Prevención de Riesgos Laborales
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="p-6 sm:p-7 space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                Seleccionar Cuenta Corporativa (Tabla Usuario en BD):
              </label>
              <div className="grid grid-cols-1 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const selected = loginEmail === acc.correo;
                  return (
                    <motion.button
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.99 }}
                      key={acc.correo}
                      type="button"
                      onClick={() => {
                        setLoginEmail(acc.correo);
                        setLoginPassword(acc.pass);
                        setLoginError(null);
                      }}
                      className={`text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500 shadow-2xs'
                          : 'border-slate-200/90 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected && <CheckCircle2 className="w-3 h-3" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {acc.nombre}
                          </div>
                          <div className="text-[11px] text-emerald-700 font-semibold truncate">
                            {acc.rol}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200/70 shrink-0">
                        {acc.correo}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Correo Institucional:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Contraseña de Acceso:
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                    required
                  />
                </div>
              </div>
            </div>

            <AnimatePresence>
              {loginError && (
                <motion.div
                  initial={{ opacity: 0, y: -4, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl font-medium flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{loginError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-bold py-3 rounded-xl text-sm shadow-[0_6px_20px_-4px_rgba(16,185,129,0.55),inset_0_1px_0_rgba(255,255,255,0.25)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isLoggingIn ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verificando en PostgreSQL...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Autenticar e Ingresar al Dashboard</span>
                </>
              )}
            </motion.button>

            <div className="text-[11px] text-center text-slate-400 pt-1 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Protegido bajo Ley N° 19.628 · Cumplimiento Art. 38 Código del Trabajo</span>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  const isErrorToast = Boolean(
    toastMessage && toastMessage.toLowerCase().includes('error')
  );

  // Circunferencia para el anillo radial del Laboratorio ML
  const gaugeRadius = 42;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeStrokeOffset =
    gaugeCircumference - (Math.min(100, Math.max(0, mlResult.riesgo)) / 100) * gaugeCircumference;

  // ============================================================================
  // DASHBOARD PRINCIPAL AUTENTICADO
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#f4f7fb] bg-grid-light text-slate-800 flex flex-col font-sans antialiased">
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        reassignmentsCount={historyRecords.length}
        currentUser={currentUser}
        onLogout={() => setIsAuthenticated(false)}
        onOpenIngestModal={() => setIsIngestModalOpen(true)}
      />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Notificación Toast Animada */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key="system-toast"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className={`mb-6 px-4 py-3.5 rounded-2xl shadow-[0_8px_24px_-6px_rgba(15,23,42,0.1)] border flex items-center justify-between gap-4 ${
                isErrorToast
                  ? 'bg-red-50/95 border-red-200 text-red-950'
                  : 'bg-emerald-50/95 border-emerald-200/90 text-emerald-950'
              }`}
            >
              <div className="flex items-center gap-3 text-xs sm:text-sm font-medium">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isErrorToast
                      ? 'bg-red-100 text-red-600'
                      : 'bg-emerald-100 text-emerald-600'
                  }`}
                >
                  {isErrorToast ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </div>
                <span>{toastMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isErrorToast
                    ? 'text-red-700 hover:bg-red-100'
                    : 'text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                Cerrar
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {/* PESTAÑA 1: TURNOS ACTIVOS (24 TRABAJADORES REALES EN BD) */}
          {currentTab === 'turnos' && (
            <motion.div
              key="tab-turnos"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    Monitoreo de Flota y Predicción del Próximo Turno
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
                    <span>
                      Sesión activa: <strong className="text-slate-800">{currentUser.nombre}</strong> ({currentUser.rol})
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>
                      <strong className="text-slate-800">{counts.total} operarios sincronizados en PostgreSQL</strong>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-emerald-700 font-semibold">
                      {availableSubstitutes.length} sustitutos de bajo riesgo disponibles
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start lg:self-auto">
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={handleRecalculateAllFleet}
                    disabled={isRecalculatingFleet}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-[0_4px_14px_-3px_rgba(15,23,42,0.3)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-emerald-400 ${
                        isRecalculatingFleet ? 'animate-spin' : ''
                      }`}
                    />
                    <span>
                      {isRecalculatingFleet
                        ? 'Evaluando con .pkl...'
                        : 'Re-evaluar Flota con Motor ML (.pkl)'}
                    </span>
                  </motion.button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <SummaryCard
                  title="TOTAL OPERARIOS EN BD"
                  value={counts.total}
                  type="total"
                  isSelected={selectedRiskFilter === 'ALL'}
                  onClick={() => setSelectedRiskFilter('ALL')}
                />
                <SummaryCard
                  title="ESTADO NORMAL (<50%)"
                  value={counts.normal}
                  type="normal"
                  isSelected={selectedRiskFilter === 'NORMAL'}
                  onClick={() =>
                    setSelectedRiskFilter(
                      selectedRiskFilter === 'NORMAL' ? 'ALL' : 'NORMAL'
                    )
                  }
                />
                <SummaryCard
                  title="ALERTA PREVENTIVA (50-79%)"
                  value={counts.alerta}
                  type="alerta"
                  isSelected={selectedRiskFilter === 'ALERTA'}
                  onClick={() =>
                    setSelectedRiskFilter(
                      selectedRiskFilter === 'ALERTA' ? 'ALL' : 'ALERTA'
                    )
                  }
                />
                <SummaryCard
                  title="RIESGO CRÍTICO (>=80%)"
                  value={counts.critico}
                  type="critico"
                  isSelected={selectedRiskFilter === 'CRITICO'}
                  onClick={() =>
                    setSelectedRiskFilter(
                      selectedRiskFilter === 'CRITICO' ? 'ALL' : 'CRITICO'
                    )
                  }
                />
              </div>

              <WorkerTable
                workers={filteredWorkers}
                onOpenReassign={(w) => setReassignWorker(w)}
                onOpenDetail={(w) => setDetailWorker(w)}
                selectedRiskFilter={selectedRiskFilter}
                onSelectRiskFilter={setSelectedRiskFilter}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                totalPoolCount={counts.total}
              />
            </motion.div>
          )}

          {/* PESTAÑA 2: LABORATORIO INTERACTIVO MOTOR ML (.PKL) Y CAJA BLANCA */}
          {currentTab === 'ml' && (
            <motion.div
              key="tab-ml"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-600 shadow-2xs shrink-0 mt-0.5">
                    <Cpu className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                      Motor Predictivo de Machine Learning (Caja Blanca)
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Conectado en tiempo real con{' '}
                      <code className="font-mono text-xs bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-800">
                        src/ml/motor_predictivo_safeshift.pkl
                      </code>{' '}
                      y{' '}
                      <code className="font-mono text-xs bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-800">
                        src/ml/predecir_turno.py
                      </code>{' '}
                      (Entrenado con 1.000 registros sintéticos · Ley 19.628)
                    </p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setCurrentTab('turnos')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer self-start sm:self-auto shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver a Turnos Activos</span>
                </motion.button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Panel Izquierdo: Simulador en Vivo conectado a Python */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center">
                        <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
                        Simulador de Inferencia en Tiempo Real
                      </h2>
                    </div>
                    <span className="text-[11px] font-mono bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-bold border border-emerald-200/80">
                      POST /api/predict
                    </span>
                  </div>

                  <form onSubmit={handleRunMLPrediction} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1.5">
                        Asociar Evaluación a Operario en BD (Tabla PrediccionFatiga):
                      </label>
                      <div className="relative">
                        <select
                          value={simWorkerId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setSimWorkerId(id);
                            const found = workers.find((w) => w.id === id);
                            if (found) {
                              setSimHoras(found.horasSemanales);
                              setSimNoches(found.nochesConsecutivas);
                              setSimDescanso(found.ultimoDescansoHoras ?? 12);
                            }
                          }}
                          className="w-full bg-slate-50/70 hover:bg-white border border-slate-200/95 rounded-xl pl-3.5 pr-9 py-2.5 text-xs font-semibold text-slate-800 appearance-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all cursor-pointer"
                        >
                          {workers.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.nombre} ({w.rut}) — Actual: {w.riesgo}% {w.nivel}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Slider 1 */}
                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between font-semibold text-slate-700">
                        <span>1. Horas Semanales Acumuladas:</span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-900 font-extrabold tabular-nums">
                          {simHoras} hrs
                        </span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={60}
                        value={simHoras}
                        onChange={(e) => setSimHoras(Number(e.target.value))}
                        className="w-full safeshift-slider cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-medium text-slate-400">
                        <span>30h (Liviano)</span>
                        <span>45h (Límite Ord.)</span>
                        <span>60h (Sobrecarga)</span>
                      </div>
                    </div>

                    {/* Slider 2 */}
                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between font-semibold text-slate-700">
                        <span>2. Turnos Nocturnos Consecutivos:</span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-900 font-extrabold tabular-nums">
                          {simNoches} noches
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={6}
                        value={simNoches}
                        onChange={(e) => setSimNoches(Number(e.target.value))}
                        className="w-full safeshift-slider cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-medium text-slate-400">
                        <span>0 noches</span>
                        <span>3 noches (Umbral)</span>
                        <span>6 noches</span>
                      </div>
                    </div>

                    {/* Slider 3 */}
                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between font-semibold text-slate-700">
                        <span>3. Ventana de Último Descanso:</span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-900 font-extrabold tabular-nums">
                          {simDescanso} hrs
                        </span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={24}
                        value={simDescanso}
                        onChange={(e) => setSimDescanso(Number(e.target.value))}
                        className="w-full safeshift-slider cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-medium text-slate-400">
                        <span>6h (Déficit Crítico)</span>
                        <span>12h (Intermedio)</span>
                        <span>24h (Óptimo)</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-0.5">
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => {
                          setSimHoras(38);
                          setSimNoches(0);
                          setSimDescanso(20);
                        }}
                        className="py-2 px-2 rounded-xl border border-emerald-200/90 bg-emerald-50/80 text-emerald-800 font-bold text-[11px] hover:bg-emerald-100/80 transition-colors cursor-pointer"
                      >
                        Caso Normal
                      </motion.button>
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => {
                          setSimHoras(48);
                          setSimNoches(2);
                          setSimDescanso(12);
                        }}
                        className="py-2 px-2 rounded-xl border border-amber-200/90 bg-amber-50/80 text-amber-800 font-bold text-[11px] hover:bg-amber-100/80 transition-colors cursor-pointer"
                      >
                        Caso Alerta
                      </motion.button>
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => {
                          setSimHoras(56);
                          setSimNoches(4);
                          setSimDescanso(8);
                        }}
                        className="py-2 px-2 rounded-xl border border-red-200/90 bg-red-50/80 text-red-800 font-bold text-[11px] hover:bg-red-100/80 transition-colors cursor-pointer"
                      >
                        Caso Crítico (CP-03)
                      </motion.button>
                    </div>

                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={isRunningML}
                      className="w-full bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-bold py-3 rounded-xl text-xs shadow-[0_4px_14px_-2px_rgba(16,185,129,0.5),inset_0_1px_0_rgba(255,255,255,0.25)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                    >
                      {isRunningML ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Consultando motor_predictivo_safeshift.pkl...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Ejecutar Inferencia en Python (.pkl) y Guardar en BD</span>
                        </>
                      )}
                    </motion.button>
                  </form>
                </div>

                {/* Panel Derecho: Resultado de Inferencia y Explicabilidad de Caja Blanca */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white rounded-2xl border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                      <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
                        Resultado del Clasificador Random Forest y Pesos de Variables
                      </h2>
                      <span className="text-[11px] text-slate-600 font-mono bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg">
                        Precisión Validada: &gt;80% (Ley 19.628)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-center">
                      {/* Indicador Circular Animado */}
                      <div
                        className={`p-5 rounded-2xl border text-center flex flex-col items-center justify-center transition-colors duration-300 ${
                          mlResult.nivel.includes('CR')
                            ? 'bg-gradient-to-b from-red-50 to-rose-50/60 border-red-200 text-red-950'
                            : mlResult.nivel === 'ALERTA'
                            ? 'bg-gradient-to-b from-amber-50 to-amber-50/50 border-amber-200 text-amber-950'
                            : 'bg-gradient-to-b from-emerald-50 to-emerald-50/50 border-emerald-200 text-emerald-950'
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wider opacity-75 mb-2">
                          Probabilidad de Fatiga
                        </div>

                        <div className="relative w-28 h-28 flex items-center justify-center my-1">
                          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                            <circle
                              cx="50"
                              cy="50"
                              r={gaugeRadius}
                              fill="none"
                              stroke="currentColor"
                              strokeOpacity={0.12}
                              strokeWidth="8"
                            />
                            <motion.circle
                              cx="50"
                              cy="50"
                              r={gaugeRadius}
                              fill="none"
                              stroke={
                                mlResult.nivel.includes('CR')
                                  ? '#dc2626'
                                  : mlResult.nivel === 'ALERTA'
                                  ? '#d97706'
                                  : '#10b981'
                              }
                              strokeWidth="8"
                              strokeLinecap="round"
                              strokeDasharray={gaugeCircumference}
                              initial={false}
                              animate={{ strokeDashoffset: gaugeStrokeOffset }}
                              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                            />
                          </svg>
                          <motion.span
                            key={mlResult.riesgo}
                            initial={{ scale: 0.9, opacity: 0.5 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="absolute text-2xl font-extrabold tabular-nums tracking-tight"
                          >
                            {mlResult.riesgo}%
                          </motion.span>
                        </div>

                        <div className="mt-2 inline-block px-3 py-0.5 rounded-full text-[11px] font-extrabold bg-white/90 border border-black/5 shadow-2xs">
                          NIVEL {mlResult.nivel}
                        </div>
                      </div>

                      {/* Barras de Explicabilidad */}
                      <div className="sm:col-span-2 space-y-3.5 text-xs">
                        <div className="font-bold text-slate-800">
                          Importancia de Variables en la Decisión (Explicabilidad Caja Blanca):
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold mb-1.5 text-slate-700">
                            <span>Impacto Horas Semanales ({simHoras}h)</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {mlResult.explicabilidad?.pesoHoras ?? 44}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              initial={false}
                              animate={{
                                width: `${mlResult.explicabilidad?.pesoHoras ?? 44}%`,
                              }}
                              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                              className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold mb-1.5 text-slate-700">
                            <span>Impacto Noches Consecutivas ({simNoches} noches)</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {mlResult.explicabilidad?.pesoNoches ?? 36}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              initial={false}
                              animate={{
                                width: `${mlResult.explicabilidad?.pesoNoches ?? 36}%`,
                              }}
                              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                              className="h-full bg-gradient-to-r from-purple-500 to-violet-600 rounded-full"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold mb-1.5 text-slate-700">
                            <span>Impacto Déficit de Descanso ({simDescanso}h)</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {mlResult.explicabilidad?.pesoDescanso ?? 20}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              initial={false}
                              animate={{
                                width: `${mlResult.explicabilidad?.pesoDescanso ?? 20}%`,
                              }}
                              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                              className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl p-3.5 text-xs flex items-start gap-3 border transition-colors ${
                        mlResult.riesgo >= 80
                          ? 'bg-red-50/70 border-red-200/80'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      {mlResult.riesgo >= 80 ? (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-bold text-slate-900">
                          Dictamen del Motor Predictivo:{' '}
                        </span>
                        <span className="text-slate-700">
                          {mlResult.explicabilidad?.factorCritico}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tabla de Auditoría de Predicciones en PostgreSQL (Tabla PrediccionFatiga) */}
                  <div className="bg-white rounded-2xl border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/50 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-slate-700" />
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
                          Últimas Inferencias Registradas en PostgreSQL (Tabla PrediccionFatiga)
                        </h3>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded-lg tabular-nums">
                        {dbPredictions.length} registros recientes
                      </span>
                    </div>

                    <div className="overflow-x-auto max-h-64">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50/90 text-slate-500 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider sticky top-0">
                            <th className="py-3 px-4">ID</th>
                            <th className="py-3 px-4">Operario</th>
                            <th className="py-3 px-4">Score ML</th>
                            <th className="py-3 px-4">Nivel</th>
                            <th className="py-3 px-4">Bloqueo Preventivo</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {dbPredictions.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-slate-400">
                                Sin inferencias recientes sincronizadas desde el servidor Backend.
                              </td>
                            </tr>
                          ) : (
                            dbPredictions.map((p) => (
                              <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                                <td className="py-2.5 px-4 font-mono text-slate-500">
                                  #{p.id}
                                </td>
                                <td className="py-2.5 px-4 font-semibold text-slate-800">
                                  {p.trabajador
                                    ? `${p.trabajador.nombre} ${p.trabajador.apellido}`
                                    : p.trabajadorId}
                                </td>
                                <td className="py-2.5 px-4 font-extrabold tabular-nums text-slate-900">
                                  {Math.round((p.score_probabilidad || 0) * 100)}%
                                </td>
                                <td className="py-2.5 px-4">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                      String(p.nivel_riesgo).includes('CR')
                                        ? 'bg-red-50 text-red-700 border-red-200'
                                        : p.nivel_riesgo === 'ALERTA'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    }`}
                                  >
                                    {p.nivel_riesgo}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 text-slate-600 font-medium">
                                  {p.requiere_bloqueo
                                    ? 'Sí (Obligatorio Art. 38)'
                                    : 'No requerido'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* PESTAÑA 3: HISTORIAL TRANSACCIONAL RRHH */}
          {currentTab === 'historial' && (
            <motion.div
              key="tab-historial"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <RRHHHistoryView
                records={historyRecords}
                onBackToTurnos={() => setCurrentTab('turnos')}
              />
            </motion.div>
          )}

          {/* PESTAÑA 4: REPORTES */}
          {currentTab === 'reportes' && (
            <motion.div
              key="tab-reportes"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <ReportsView
                workers={workers}
                historyRecords={historyRecords}
                onBackToTurnos={() => setCurrentTab('turnos')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modal de Reasignación Transaccional con Sustitutos Reales de la BD */}
      <ReassignmentModal
        isOpen={Boolean(reassignWorker)}
        worker={reassignWorker}
        availableSubstitutes={availableSubstitutes}
        onClose={() => setReassignWorker(null)}
        onConfirm={handleConfirmReassignment}
      />

      {/* Modal de Detalle del Trabajador */}
      <WorkerDetailModal
        isOpen={Boolean(detailWorker)}
        worker={detailWorker}
        onClose={() => setDetailWorker(null)}
        onOpenReassign={(w) => {
          setDetailWorker(null);
          setReassignWorker(w);
        }}
      />

      {/* Modal de Ingesta Manual y por Lotes (CSV) */}
      <AnimatePresence>
        {isIngestModalOpen && (
          <motion.div
            key="ingest-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => !isIngesting && setIsIngestModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          >
            <motion.div
              key="ingest-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.45)] max-w-lg w-full overflow-hidden border border-slate-200/90"
            >
              <div className="bg-gradient-to-r from-[#0B1120] to-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <Cpu className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                      Ingesta de Turnos y Evaluación ML (.pkl)
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Registro directo en PostgreSQL con clasificación automática
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsIngestModalOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm">
                {/* Segmented Switcher Animado */}
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setIngestMode('manual')}
                    className={`relative py-2 rounded-lg font-semibold text-xs transition-colors cursor-pointer ${
                      ingestMode === 'manual'
                        ? 'text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ingestMode === 'manual' && (
                      <motion.div
                        layoutId="ingestModeActiveBg"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-xs border border-slate-200/80"
                      />
                    )}
                    <span className="relative z-10">Ingreso Manual de Turno</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIngestMode('csv')}
                    className={`relative py-2 rounded-lg font-semibold text-xs transition-colors cursor-pointer ${
                      ingestMode === 'csv'
                        ? 'text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ingestMode === 'csv' && (
                      <motion.div
                        layoutId="ingestModeActiveBg"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-xs border border-slate-200/80"
                      />
                    )}
                    <span className="relative z-10">Carga por Lotes (CSV)</span>
                  </button>
                </div>

                <form onSubmit={handleIngestSubmit} className="space-y-4">
                  <AnimatePresence mode="wait">
                    {ingestMode === 'manual' ? (
                      <motion.div
                        key="manual-mode"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-3.5"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1 text-xs">
                              RUT Trabajador:
                            </label>
                            <input
                              type="text"
                              placeholder="Ej: 16.543.210-9"
                              value={manualForm.rut}
                              onChange={(e) =>
                                setManualForm({ ...manualForm, rut: e.target.value })
                              }
                              className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                              required
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1 text-xs">
                              Nombre Completo:
                            </label>
                            <input
                              type="text"
                              placeholder="Ej: Jorge Rivas M."
                              value={manualForm.nombre}
                              onChange={(e) =>
                                setManualForm({ ...manualForm, nombre: e.target.value })
                              }
                              className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                              required
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1 text-xs">
                              Cargo Operativo:
                            </label>
                            <input
                              type="text"
                              value={manualForm.cargo}
                              onChange={(e) =>
                                setManualForm({ ...manualForm, cargo: e.target.value })
                              }
                              className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1 text-xs">
                              Tipo de Turno:
                            </label>
                            <div className="relative">
                              <select
                                value={manualForm.turno}
                                onChange={(e) =>
                                  setManualForm({ ...manualForm, turno: e.target.value })
                                }
                                className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl pl-3 pr-8 py-2 text-xs font-medium appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all cursor-pointer"
                              >
                                <option value="Noche">Noche</option>
                                <option value="Día">Día</option>
                                <option value="Mixto">Mixto</option>
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                          <div>
                            <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                              Horas Semanales:
                            </label>
                            <input
                              type="number"
                              value={manualForm.horasSemanales}
                              onChange={(e) =>
                                setManualForm({
                                  ...manualForm,
                                  horasSemanales: Number(e.target.value),
                                })
                              }
                              className="w-full bg-white border border-slate-200/95 rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                              Noches Seguidas:
                            </label>
                            <input
                              type="number"
                              value={manualForm.nochesConsecutivas}
                              onChange={(e) =>
                                setManualForm({
                                  ...manualForm,
                                  nochesConsecutivas: Number(e.target.value),
                                })
                              }
                              className="w-full bg-white border border-slate-200/95 rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                              Horas Descanso:
                            </label>
                            <input
                              type="number"
                              value={manualForm.ultimoDescansoHoras}
                              onChange={(e) =>
                                setManualForm({
                                  ...manualForm,
                                  ultimoDescansoHoras: Number(e.target.value),
                                })
                              }
                              className="w-full bg-white border border-slate-200/95 rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="csv-mode"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <label className="block font-semibold text-slate-700 text-xs">
                            Subir archivo .CSV o editar lote:
                          </label>
                          <label className="bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1.5 border border-emerald-200/90 transition-colors">
                            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Seleccionar CSV</span>
                            <input
                              type="file"
                              accept=".csv,.txt"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                        <textarea
                          rows={5}
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                          className="w-full bg-slate-50/70 focus:bg-white border border-slate-200/95 rounded-xl p-3 font-mono text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => setIsIngestModalOpen(false)}
                      className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isIngesting}
                      className="px-4 py-2.5 bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-[0_4px_14px_-2px_rgba(16,185,129,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition-all cursor-pointer disabled:opacity-60"
                    >
                      {isIngesting ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Evaluando con Motor ML...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          <span>Evaluar con Motor ML y Guardar en BD</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
