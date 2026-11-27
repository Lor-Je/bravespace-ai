import React from 'react';
import { UserRole, User } from '../../types';
import { PersonaSwitcher } from './PersonaSwitcher';
import { ThemeToggle } from './ThemeToggle';
import {
  ShieldCheck, Shield, FileText, Search, Users, Activity,
  HeartHandshake, LogOut, LayoutDashboard, Lock, LogIn, ChevronRight, Sliders
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  currentUser: User | null;
  activeView: string;
  onNavigate: (view: string) => void;
  onSelectRole: (role: UserRole, email?: string, password?: string) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  currentUser,
  activeView,
  onNavigate,
  onSelectRole,
  onLogout,
}) => {
  const isStaffLoggedIn = currentUser !== null && currentRole !== 'Student';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo */}
          <div
            onClick={() => onNavigate(isStaffLoggedIn ? (currentRole === 'Admin' ? 'analytics' : 'cases') : 'report')}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold shadow-sm">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1 leading-none">
                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
                  BraveSpace
                </span>
                <span className="font-bold text-sm text-sky-600 dark:text-sky-400">
                  AI
                </span>
              </div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium tracking-wide mt-0.5">
                University of Cebu
              </div>
            </div>
          </div>

          {/* Clean Navigation Links based on Login State */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/70 dark:bg-slate-800/60 p-1 rounded-lg text-xs font-medium">
            {!isStaffLoggedIn ? (
              /* Public Student Links */
              <>
                <button
                  onClick={() => onNavigate('report')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'report'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-sky-500" /> Anonymous Report
                </button>

                <button
                  onClick={() => onNavigate('tracker')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'tracker'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 text-sky-500" /> Track Case Token
                </button>

                <button
                  onClick={() => onNavigate('hotlines')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'hotlines'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-rose-500" /> Support Resources
                </button>
              </>
            ) : currentRole === 'Counselor' ? (
              /* Authenticated Counselor Links */
              <>
                <button
                  onClick={() => onNavigate('cases')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'cases'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-sky-500" /> Case Docket
                </button>

                <button
                  onClick={() => onNavigate('analytics')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'analytics'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-500" /> Telemetry & Analytics
                </button>
              </>
            ) : (
              /* Authenticated Admin Links */
              <>
                <button
                  onClick={() => onNavigate('analytics')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'analytics'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-sky-500" /> Analytics
                </button>

                <button
                  onClick={() => onNavigate('cases')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'cases'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-sky-500" /> All Cases
                </button>

                <button
                  onClick={() => onNavigate('staff')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'staff'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-sky-500" /> Staff
                </button>

                <button
                  onClick={() => onNavigate('audit')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'audit'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-sky-500" /> Audit Log
                </button>

                <button
                  onClick={() => onNavigate('settings')}
                  className={`px-3 py-1.5 rounded-md transition-all duration-150 active:scale-[0.98] flex items-center gap-1.5 ${
                    activeView === 'settings'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-sky-500" /> Settings
                </button>
              </>
            )}
          </nav>

          {/* Right Action: Theme Toggle + Staff Login vs Profile */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            {!isStaffLoggedIn ? (
              <button
                onClick={() => onNavigate('staff-login')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  activeView === 'staff-login'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <LogIn className="w-3.5 h-3.5 text-sky-500" />
                <span className="hidden sm:inline">Counselor Portal</span>
                <span className="sm:hidden">Login</span>
              </button>
            ) : (
              <>
                <PersonaSwitcher
                  currentRole={currentRole}
                  currentUser={currentUser}
                  onSelectRole={onSelectRole}
                />

                <button
                  onClick={onLogout}
                  className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium transition-colors flex items-center gap-1"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium">
        {!isStaffLoggedIn ? (
          <>
            <button
              onClick={() => onNavigate('report')}
              className={`flex flex-col items-center gap-0.5 ${activeView === 'report' ? 'text-sky-600 font-semibold' : 'text-slate-400'}`}
            >
              <Shield className="w-4 h-4" /> Report
            </button>
            <button
              onClick={() => onNavigate('tracker')}
              className={`flex flex-col items-center gap-0.5 ${activeView === 'tracker' ? 'text-sky-600 font-semibold' : 'text-slate-400'}`}
            >
              <Search className="w-4 h-4" /> Track
            </button>
            <button
              onClick={() => onNavigate('hotlines')}
              className={`flex flex-col items-center gap-0.5 ${activeView === 'hotlines' ? 'text-sky-600 font-semibold' : 'text-slate-400'}`}
            >
              <HeartHandshake className="w-4 h-4" /> Support
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => onNavigate('cases')}
              className={`flex flex-col items-center gap-0.5 ${activeView === 'cases' ? 'text-sky-600 font-semibold' : 'text-slate-400'}`}
            >
              <LayoutDashboard className="w-4 h-4" /> Cases
            </button>
            <button
              onClick={() => onNavigate('analytics')}
              className={`flex flex-col items-center gap-0.5 ${activeView === 'analytics' ? 'text-sky-600 font-semibold' : 'text-slate-400'}`}
            >
              <Activity className="w-4 h-4" /> Analytics
            </button>
          </>
        )}
      </div>
    </header>
  );
};