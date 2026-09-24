import React, { useState, useEffect } from 'react';
import { api, getStoredUser, clearStoredToken } from './api/client';
import { UserRole, User } from './types';
import { Navbar } from './components/common/Navbar';
import { StaffLoginPage } from './components/auth/StaffLoginPage';
import { ReportWizard } from './components/student/ReportWizard';
import { TokenTracker } from './components/student/TokenTracker';
import { EmergencyResources } from './components/student/EmergencyResources';
import { CaseQueue } from './components/counselor/CaseQueue';
import { AnalyticsDashboard } from './components/admin/AnalyticsDashboard';
import { StaffManagement } from './components/admin/StaffManagement';
import { AuditLogViewer } from './components/admin/AuditLogViewer';
import { SystemSettings } from './components/admin/SystemSettings';
import { ShieldCheck, Lock, LogIn } from 'lucide-react';

export function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('Student');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<string>('report');
  const [trackerToken, setTrackerToken] = useState<string>('');

  useEffect(() => {
    const savedUser = getStoredUser();
    if (savedUser) {
      setCurrentUser(savedUser);
      setCurrentRole(savedUser.role as UserRole);
      setActiveView(savedUser.role === 'Admin' ? 'analytics' : 'cases');
    }
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentRole(user.role as UserRole);
    setActiveView(user.role === 'Admin' ? 'analytics' : 'cases');
  };

  const handleSelectRole = async (role: UserRole, email?: string, password?: string) => {
    if (role === 'Student') {
      clearStoredToken();
      setCurrentUser(null);
      setCurrentRole('Student');
      setActiveView('report');
      return;
    }

    if (email && password) {
      try {
        const res = await api.login(email, password);
        setCurrentUser(res.user);
        setCurrentRole(role);
        setActiveView(role === 'Admin' ? 'analytics' : 'cases');
      } catch (err: any) {
        alert(err.message || 'Login failed for persona.');
      }
    }
  };

  const handleLogout = () => {
    clearStoredToken();
    setCurrentUser(null);
    setCurrentRole('Student');
    setActiveView('report');
  };

  const handleReportSubmitted = (token: string) => {
    setTrackerToken(token);
  };

  const handleNavigateToTracker = (token?: string) => {
    if (token) setTrackerToken(token);
    setActiveView('tracker');
  };

  const isStaffLoggedIn = currentUser !== null && currentRole !== 'Student';

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-secondary)] flex flex-col font-sans selection:bg-sky-500 selection:text-white transition-colors duration-200">
      {/* Top Navbar */}
      <Navbar
        currentRole={currentRole}
        currentUser={currentUser}
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onSelectRole={handleSelectRole}
        onLogout={handleLogout}
      />

      {/* Institutional Context Sub-Banner */}
      <div className="border-b border-pro-border bg-[var(--bg-subbanner)] py-2.5 px-4 text-xs shadow-pro-sm transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-glow-emerald animate-pulse" />
            <span className="font-bold text-slate-100 text-xs">
              {!isStaffLoggedIn
                ? activeView === 'staff-login'
                  ? 'University of Cebu Faculty Authentication Gateway • Protected Area'
                  : 'Public Anonymous Student Intake Sanctuary • Zero login, zero registration, zero tracking footprint'
                : currentRole === 'Counselor'
                ? `University of Cebu Guidance Desk • ${currentUser?.department === 'College_OSA' ? 'Office of Student Affairs' : 'Child Protection Committee'}`
                : 'University of Cebu Administration Console • Institutional Safety & DepEd RA 10627'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono font-bold text-slate-300">
            <span className="hidden md:inline text-slate-200">DepEd Order No. 40, s. 2012</span>
            <span>•</span>
            <span className="text-emerald-400">RA 10627 Compliant</span>
          </div>
        </div>
      </div>

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        {/* PUBLIC STUDENT & LOGIN VIEWS (When NOT authenticated) */}
        {!isStaffLoggedIn && (
          <>
            {activeView === 'report' && (
              <ReportWizard
                onReportSubmitted={handleReportSubmitted}
                onNavigateToTracker={handleNavigateToTracker}
              />
            )}

            {activeView === 'tracker' && (
              <TokenTracker
                initialToken={trackerToken}
                onNavigateToReport={() => setActiveView('report')}
              />
            )}

            {activeView === 'hotlines' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <EmergencyResources />
              </div>
            )}

            {activeView === 'staff-login' && (
              <StaffLoginPage
                onLoginSuccess={handleLoginSuccess}
                onNavigateToStudentPortal={() => setActiveView('report')}
              />
            )}
          </>
        )}

        {/* PROTECTED COUNSELOR WORKSPACE */}
        {isStaffLoggedIn && currentRole === 'Counselor' && (
          <>
            {activeView === 'cases' && (
              <CaseQueue initialDepartment={currentUser?.department} />
            )}

            {activeView === 'analytics' && (
              <AnalyticsDashboard />
            )}
          </>
        )}

        {/* PROTECTED ADMIN WORKSPACE */}
        {isStaffLoggedIn && currentRole === 'Admin' && (
          <>
            {activeView === 'analytics' && (
              <AnalyticsDashboard />
            )}

            {activeView === 'cases' && (
              <CaseQueue initialDepartment="All" />
            )}

            {activeView === 'staff' && (
              <StaffManagement />
            )}

            {activeView === 'audit' && (
              <AuditLogViewer />
            )}

            {activeView === 'settings' && (
              <SystemSettings />
            )}
          </>
        )}
      </main>

      {/* Institutional Footer */}
      <footer className="border-t border-pro-border bg-[var(--bg-footer)] py-8 px-4 text-xs text-slate-300 mt-auto shadow-pro-lg transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-left">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center font-bold text-white shadow-glow-sky border border-sky-400/40">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-white text-sm">
                BraveSpace AI • University of Cebu System
              </div>
              <div className="text-[11px] text-slate-400 font-medium mt-0.5">
                Anonymous Bullying Reporting & Restorative Justice Management System
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-300">
            <span>DepEd Order No. 40, s. 2012</span>
            <span>•</span>
            <span>Anti-Bullying Act (RA 10627)</span>
            <span>•</span>
            <span>Safe Spaces Act (RA 11313)</span>
            <span>•</span>
            <span>Data Privacy Act (RA 10173)</span>
          </div>

          <div className="text-xs text-slate-400 font-mono font-bold">
            © 2026 University of Cebu. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
