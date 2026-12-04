import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { User } from '../../types';
import {
  Users, UserPlus, AlertCircle, RefreshCw, Mail, X, ShieldCheck
} from 'lucide-react';

export const StaffManagement: React.FC = () => {
  const [staffList, setStaffList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'Admin' | 'Counselor'>('Counselor');
  const [department, setDepartment] = useState<'K12_BasicEd' | 'College_OSA'>('K12_BasicEd');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const data = await api.listStaff();
      setStaffList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.createStaff({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
        department,
      });
      setShowAddModal(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      fetchStaff();
    } catch (err: any) {
      setError(err.message || 'Failed to create staff account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      await api.updateStaff(user.user_id, {
        is_active: !user.is_active,
      });
      fetchStaff();
    } catch (err: any) {
      alert(err.message || 'Failed to update user status.');
    }
  };

  const activeCount = staffList.filter((u) => u.is_active).length;
  const counselorCount = staffList.filter((u) => u.role === 'Counselor').length;

  const getDeptLabel = (dept?: string) =>
    dept === 'K12_BasicEd'
      ? 'DepEd K-12 CPC'
      : dept === 'College_OSA'
      ? 'College OSA'
      : 'University System Admin';

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in max-w-6xl mx-auto pb-8">
      {/* Liquid Glass Header */}
      <div className="relative overflow-hidden p-5 sm:p-6 rounded-3xl liquid-glass flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-52 h-52 rounded-full bg-gradient-to-br from-sky-400/20 via-indigo-400/15 to-cyan-300/10 blur-3xl"
        />
        <div className="relative z-10 flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest">
              Access Control & Jurisdiction
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Staff & Counselor Registry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage authorized guidance counselors, campus departments, and active access.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full neu-pill text-xs font-bold text-slate-700 dark:text-slate-200">
              {activeCount}/{staffList.length} Active
            </span>
            <span className="px-3 py-1.5 rounded-full neu-pill text-xs font-bold text-sky-700 dark:text-sky-300">
              {counselorCount} Counselors
            </span>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-sky-500/25 btn-tactile"
          >
            <UserPlus className="w-4 h-4" /> Authorize Staff
          </button>
        </div>
      </div>

      {/* Staff Directory */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400 font-mono">
          <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto mb-3">
            <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
          </div>
          Loading staff directory...
        </div>
      ) : (
        <>
          {/* Mobile Liquid Glass Cards */}
          <div className="space-y-3 sm:hidden">
            {staffList.map((user) => {
              const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
              return (
                <div key={user.user_id} className="p-4 rounded-3xl liquid-glass space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white text-sm truncate">
                          {user.first_name} {user.last_name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border shrink-0 ${
                        user.is_active
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      {user.is_active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/40 dark:border-white/10">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full neu-pill text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        {user.role}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {getDeptLabel(user.department)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleToggleStatus(user)}
                      className={`px-3 py-1.5 rounded-xl neu-pill text-xs font-bold transition-colors btn-tactile ${
                        user.is_active ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {user.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Frosted Liquid Glass Table */}
          <div className="hidden sm:block rounded-3xl liquid-glass overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] tracking-widest border-b border-white/50 dark:border-white/10">
                  <tr>
                    <th className="px-5 py-4">Staff Member</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Department Unit</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/40 dark:divide-white/10">
                  {staffList.map((user) => {
                    const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
                    return (
                      <tr key={user.user_id} className="hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-2xl text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm ${
                                user.role === 'Admin'
                                  ? 'bg-gradient-to-br from-amber-500 to-orange-500'
                                  : 'bg-gradient-to-br from-sky-500 to-indigo-600'
                              }`}
                            >
                              {initials}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white text-xs">
                                {user.first_name} {user.last_name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                                <Mail className="w-3 h-3 text-sky-500" /> {user.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                              user.role === 'Admin'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40'
                                : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
                            }`}
                          >
                            {user.role}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="px-3 py-1 rounded-full neu-pill font-semibold text-slate-700 dark:text-slate-200 text-[11px]">
                            {getDeptLabel(user.department)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                              user.is_active
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                            {user.is_active ? 'ACTIVE' : 'SUSPENDED'}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => handleToggleStatus(user)}
                            className={`px-3.5 py-1.5 rounded-xl neu-pill text-xs font-bold transition-colors btn-tactile ${
                              user.is_active
                                ? 'text-rose-600 dark:text-rose-400 hover:text-rose-700'
                                : 'text-emerald-600 dark:text-emerald-400 hover:text-emerald-700'
                            }`}
                          >
                            {user.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Portaled Liquid Glass Add Staff Modal */}
      {showAddModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-md my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 sm:p-7 text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-4 border-b border-white/50 dark:border-white/10 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                      Authorize New Staff
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Provision a verified counselor or admin account
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors btn-tactile"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleCreateStaff} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">First Name</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Last Name</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Institutional Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="counselor@bravespace.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Initial Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">System Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    >
                      <option value="Counselor">Guidance Counselor</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    >
                      <option value="K12_BasicEd">DepEd K-12</option>
                      <option value="College_OSA">College / OSA</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl neu-pill text-xs font-bold text-slate-600 dark:text-slate-300 btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-sky-500/25 transition-all btn-tactile"
                  >
                    {submitting ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
