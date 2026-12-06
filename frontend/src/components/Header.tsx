import React from 'react';
import {
  User,
  Activity,
  History,
  FileText,
  Upload,
  Shield,
  Cpu,
  LogOut,
  Layers,
} from 'lucide-react';
import { motion } from 'motion/react';

export interface ActiveUser {
  id?: number;
  rut?: string;
  nombre: string;
  rol: string;
  correo: string;
}

export type AppTab = 'turnos' | 'ml' | 'historial' | 'reportes';

interface HeaderProps {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  reassignmentsCount?: number;
  currentUser: ActiveUser;
  onLogout: () => void;
  onOpenIngestModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  reassignmentsCount = 0,
  currentUser,
  onLogout,
  onOpenIngestModal,
}) => {
  const navItems: {
    id: AppTab;
    label: string;
    icon: React.ReactNode;
    accent?: boolean;
    badge?: number;
  }[] = [
    {
      id: 'turnos',
      label: 'Turnos Activos',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      id: 'ml',
      label: 'Motor ML (.pkl)',
      icon: <Cpu className="w-3.5 h-3.5" />,
      accent: true,
    },
    {
      id: 'historial',
      label: 'Historial RRHH',
      icon: <History className="w-3.5 h-3.5" />,
      badge: reassignmentsCount > 0 ? reassignmentsCount : undefined,
    },
    {
      id: 'reportes',
      label: 'Reportes',
      icon: <FileText className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <header className="bg-[#0B1120]/95 backdrop-blur-xl text-white border-b border-slate-800/90 sticky top-0 z-30 shadow-[0_8px_30px_rgb(2,6,23,0.35)]">
      {/* Subtle luminous top hairline */}
      <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent" />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand & Navigation */}
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <motion.div
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => onSelectTab('turnos')}
            className="flex items-center gap-2.5 cursor-pointer select-none group shrink-0"
          >
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/25 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_-4px_rgba(16,185,129,0.45)] group-hover:border-emerald-400/60 transition-colors">
              <Activity className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform duration-200" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0B1120]" />
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-[17px] font-bold tracking-tight text-white leading-none">
                SafeShift <span className="text-emerald-400 font-semibold">Predictor</span>
              </span>
              <span className="text-[10px] font-medium text-slate-400 tracking-wide mt-0.5 hidden sm:block">
                 Prevención Operativa · Art. 38
              </span>
            </div>
          </motion.div>

          {/* Desktop Segmented Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800/90 shadow-inner">
            {navItems.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer select-none ${
                    isActive
                      ? item.accent
                        ? 'text-emerald-300 font-semibold'
                        : 'text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="headerActiveTabIndicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={`absolute inset-0 rounded-lg ${
                        item.accent
                          ? 'bg-emerald-500/15 border border-emerald-500/35 shadow-[0_0_15px_-3px_rgba(16,185,129,0.25)]'
                          : 'bg-slate-800/95 border border-slate-700/80 shadow-sm'
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex items-center gap-1.5 ${
                      item.accent && !isActive ? 'text-emerald-400/90' : ''
                    }`}
                  >
                    <span className={item.accent ? 'text-emerald-400' : 'opacity-80'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <motion.span
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        key={item.badge}
                        className="min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-b from-rose-500 to-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs tabular-nums"
                      >
                        {item.badge}
                      </motion.span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Actions & Authenticated Session */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {onOpenIngestModal && (
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onOpenIngestModal}
              className="bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-[0_2px_10px_-2px_rgba(16,185,129,0.5),inset_0_1px_0_rgba(255,255,255,0.25)] transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Ingresar Turnos (CSV / ML)</span>
            </motion.button>
          )}

          <div className="flex items-center gap-2.5 pl-2.5 sm:pl-3.5 border-l border-slate-800">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs sm:text-[13px] font-semibold text-slate-100 leading-tight">
                {currentUser.nombre}
              </span>
              <span className="text-[11px] text-emerald-400/95 font-medium leading-tight mt-0.5">
                {currentUser.rol}
              </span>
            </div>

            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 p-[1.5px] shadow-[0_0_12px_-2px_rgba(16,185,129,0.4)]">
              <div className="w-full h-full rounded-full bg-slate-950/90 flex items-center justify-center text-emerald-400">
                {currentUser.rol.includes('RRHH') ? (
                  <Shield className="w-4 h-4" />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onLogout}
              className="ml-0.5 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title="Cerrar sesión activa"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Salir</span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="md:hidden border-t border-slate-800/80 bg-slate-950/60 px-3 py-1.5 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-emerald-300 font-semibold border border-slate-700'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
