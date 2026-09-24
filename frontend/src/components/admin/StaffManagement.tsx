import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { User } from '../../types';
import {
  Users, UserPlus, Shield, CheckCircle2, AlertCircle, RefreshCw,
  Mail, X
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
        role: role,
        department: department,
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

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-extrabold text-xl text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-sky-400" />
            Staff & Counselor Access Registry
          </h3>
          <p className="text-xs text-slate-300 mt-1 font-medium">
            Manage authenticated University of Cebu guidance counselors, assign educational department desks, and control RBAC credentials.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-2 self-start sm:self-center btn-tactile"
        >
          <UserPlus className="w-4 h-4" /> Authorize New Staff Member
        </button>
      </div>

      {/* Staff Table */}
      <div className="rounded-2xl pro-card-elevated overflow-hidden shadow-pro-md border border-pro-border">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-300 font-mono">
            <RefreshCw className="w-6 h-6 text-sky-400 animate-spin mx-auto mb-2" />
            Loading staff directory...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D1A] text-slate-300 uppercase font-mono font-bold text-[11px] tracking-wider border-b border-pro-border">
                <tr>
                  <th className="p-4">Staff Officer</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Assigned Unit</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pro-border">
                {staffList.map((user) => (
                  <tr key={user.user_id} className="hover:bg-pro-surface transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-white text-xs">
                        {user.first_name} {user.last_name}
                      </div>
                      <div className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5 font-mono">
                        <Mail className="w-3.5 h-3.5 text-sky-400" /> {user.email}
                      </div>
                    </td>

                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                        user.role === 'Admin'
                          ? 'bg-amber-950 text-amber-200 border-amber-400 shadow-glow-amber'
                          : 'bg-sky-950 text-sky-200 border-sky-400'
                      }`}>
                        {user.role}
                      </span>
                    </td>

                    <td className="p-4">
                      <span className="font-bold text-white block text-xs">
                        {user.department === 'K12_BasicEd'
                          ? 'UC Main • DepEd K-12 CPC'
                          : user.department === 'College_OSA'
                          ? 'UC Banilad & LM • Office of Student Affairs'
                          : 'University of Cebu System Admin'}
                      </span>
                    </td>

                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                        user.is_active
                          ? 'bg-emerald-950 text-emerald-200 border-emerald-400 shadow-glow-emerald'
                          : 'bg-rose-950 text-rose-200 border-rose-400'
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${user.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                        {user.is_active ? 'ACTIVE' : 'SUSPENDED'}
                      </span>
                    </td>

                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleToggleStatus(user)}
                        className={`px-3 py-1 rounded-lg border text-xs font-bold transition-all btn-tactile ${
                          user.is_active
                            ? 'bg-pro-surface hover:bg-rose-950 text-slate-200 hover:text-rose-200 border-pro-border hover:border-rose-500'
                            : 'bg-emerald-950 text-emerald-200 border-emerald-400 hover:bg-emerald-900'
                        }`}
                      >
                        {user.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md rounded-2xl pro-card-elevated shadow-pro-lg p-6 sm:p-8 border border-pro-border">
            <div className="flex items-center justify-between pb-3 border-b border-pro-border mb-4">
              <div>
                <h3 className="font-display font-extrabold text-base text-white">
                  Authorize New Staff Member
                </h3>
                <p className="text-xs text-slate-300 font-medium">
                  Provision an official counselor or administrative account.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg bg-pro-surface text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950 border border-rose-500 text-rose-100 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateStaff} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-white mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl pro-input text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-white mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl pro-input text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-white mb-1">Institutional Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="counselor.name@bravespace.edu"
                  className="w-full px-3.5 py-2 rounded-xl pro-input text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-white mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2 rounded-xl pro-input font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-white mb-1">System Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl pro-input text-xs font-bold"
                  >
                    <option value="Counselor">Guidance Counselor</option>
                    <option value="Admin">Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-white mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl pro-input text-xs font-bold"
                  >
                    <option value="K12_BasicEd">DepEd K-12 Basic Ed</option>
                    <option value="College_OSA">College / OSA</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-pro-border">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-slate-200 font-bold text-xs btn-tactile"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-glow-sky btn-tactile"
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
