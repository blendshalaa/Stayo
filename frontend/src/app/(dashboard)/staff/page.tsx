'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { staffApi } from '@/lib/api';
import type { StaffMember } from '@/lib/api';
import type { UserRole } from '@/types';
import { useAuthStore } from '@/store/auth';
import { formatDate } from '@/lib/utils';
import {
  UserPlus, X, Shield, ShieldCheck, Monitor, Sparkles,
  MoreHorizontal, KeyRound, Trash2, Pencil,
} from 'lucide-react';

// ─── Role config ──────────────────────────────────────────────
const ROLE_META: Record<UserRole, { label: string; icon: React.ElementType; bg: string; text: string }> = {
  ADMIN:        { label: 'Admin',       icon: ShieldCheck, bg: 'bg-red-50',     text: 'text-red-700' },
  MANAGER:      { label: 'Manager',     icon: Shield,      bg: 'bg-violet-50',  text: 'text-violet-700' },
  FRONT_DESK:   { label: 'Front Desk',  icon: Monitor,     bg: 'bg-blue-50',    text: 'text-blue-700' },
  HOUSEKEEPING: { label: 'Housekeeping', icon: Sparkles,    bg: 'bg-amber-50',   text: 'text-amber-700' },
};

const ALL_ROLES: UserRole[] = ['ADMIN', 'MANAGER', 'FRONT_DESK', 'HOUSEKEEPING'];

// ─── Role badge ───────────────────────────────────────────────
function RoleBadge({ role }: { role: UserRole }) {
  const meta = ROLE_META[role];
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${meta.bg} ${meta.text}`}>
      <Icon size={11} />
      {meta.label}
    </span>
  );
}

// ─── Create staff modal ──────────────────────────────────────
function CreateModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'FRONT_DESK' as UserRole });
  const [error, setError] = useState('');

  const create = useMutation({
    mutationFn: () => staffApi.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['staff'] }); onClose(); },
    onError: (err: Error) => setError(err.message || 'Failed to create'),
  });

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-50">
      <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 w-full max-w-sm mx-4">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-gray-900">Add Staff Member</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1.5">Full Name</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Sarah Chen"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1.5">Email</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              placeholder="sarah@hotel.com"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1.5">Password</label>
            <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              placeholder="Min 6 characters"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1.5">Role</label>
            <div className="grid grid-cols-2 gap-2">
              {ALL_ROLES.map(r => {
                const meta = ROLE_META[r];
                const Icon = meta.icon;
                return (
                  <button key={r} onClick={() => setForm(p => ({ ...p, role: r }))}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-all ${
                      form.role === r
                        ? `${meta.bg} ${meta.text} border-current`
                        : 'text-gray-500 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Icon size={12} />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-md px-3 py-1.5">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button onClick={onClose}
              className="flex-1 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
            <button
              onClick={() => create.mutate()}
              disabled={!form.name || !form.email || form.password.length < 6 || create.isPending}
              className="flex-1 py-2 text-sm bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors"
            >
              {create.isPending ? 'Creating…' : 'Add Member'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Reset password modal ────────────────────────────────────
function ResetPasswordModal({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  const reset = useMutation({
    mutationFn: () => staffApi.resetPassword(member.id, password),
    onSuccess: () => setDone(true),
  });

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-50">
      <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 w-full max-w-xs mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Reset Password</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
        </div>
        <p className="text-xs text-gray-500 mb-3">New password for <strong>{member.name}</strong></p>
        {done ? (
          <div className="text-center py-4">
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-2">
              <KeyRound size={16} className="text-emerald-600" />
            </div>
            <p className="text-sm font-medium text-emerald-700">Password updated!</p>
            <button onClick={onClose} className="mt-3 px-4 py-1.5 text-xs text-gray-500 border border-gray-200 rounded-lg">Close</button>
          </div>
        ) : (
          <>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 mb-3" />
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={() => reset.mutate()} disabled={password.length < 6 || reset.isPending}
                className="flex-1 py-2 text-sm bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors">
                {reset.isPending ? 'Saving…' : 'Reset'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Staff row ────────────────────────────────────────────────
function StaffRow({
  member, isSelf, isAdmin,
  onChangeRole, onResetPw, onDelete,
}: {
  member: StaffMember;
  isSelf: boolean;
  isAdmin: boolean;
  onChangeRole: (role: UserRole) => void;
  onResetPw: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(false);

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-colors">
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-semibold text-gray-600">
            {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
          </span>
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-gray-900 truncate">{member.name}</p>
            {isSelf && (
              <span className="text-[10px] font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-full px-1.5 py-0.5">You</span>
            )}
          </div>
          <p className="text-xs text-gray-400 truncate">{member.email}</p>
        </div>

        {/* Role badge */}
        <div className="flex-shrink-0">
          {editingRole ? (
            <div className="flex items-center gap-1.5">
              {ALL_ROLES.map(r => (
                <button key={r} onClick={() => { onChangeRole(r); setEditingRole(false); }}
                  className={`px-2 py-1 text-[10px] font-medium rounded-md border transition-all ${
                    member.role === r
                      ? `${ROLE_META[r].bg} ${ROLE_META[r].text} border-current`
                      : 'text-gray-400 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {ROLE_META[r].label}
                </button>
              ))}
              <button onClick={() => setEditingRole(false)} className="text-gray-300 hover:text-gray-500 ml-1">
                <X size={12} />
              </button>
            </div>
          ) : (
            <RoleBadge role={member.role} />
          )}
        </div>

        {/* Stats */}
        <div className="flex-shrink-0 text-right w-20">
          <p className="text-xs text-gray-400">{member.taskCount} task{member.taskCount !== 1 ? 's' : ''}</p>
          <p className="text-[10px] text-gray-300 mt-0.5">Since {formatDate(member.createdAt).split(',')[0]}</p>
        </div>

        {/* Actions */}
        {isAdmin && !isSelf && (
          <div className="relative flex-shrink-0">
            <button onClick={() => setMenuOpen(o => !o)}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-400">
              <MoreHorizontal size={14} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-8 z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 w-44">
                  <button onClick={() => { setEditingRole(true); setMenuOpen(false); }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50">
                    <Pencil size={11} /> Change Role
                  </button>
                  <button onClick={() => { onResetPw(); setMenuOpen(false); }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50">
                    <KeyRound size={11} /> Reset Password
                  </button>
                  <div className="border-t border-gray-100 my-1" />
                  <button onClick={() => { if (confirm(`Remove ${member.name}?`)) { onDelete(); setMenuOpen(false); } }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50">
                    <Trash2 size={11} /> Remove
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────
export default function StaffPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  const [creating, setCreating] = useState(false);
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [filter, setFilter] = useState<UserRole | 'ALL'>('ALL');

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: staffApi.list,
  });

  const updateRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => staffApi.update(id, { role }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  });

  const deleteMember = useMutation({
    mutationFn: (id: string) => staffApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  });

  const filtered = filter === 'ALL' ? staff : staff.filter(s => s.role === filter);
  const roleCounts = ALL_ROLES.map(r => ({ role: r, count: staff.filter(s => s.role === r).length }));

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-gray-900">Staff Management</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {staff.length} team member{staff.length !== 1 ? 's' : ''}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setCreating(true)}
            className="flex items-center gap-1.5 px-3 h-8 bg-gray-900 text-white text-xs font-medium rounded-lg hover:bg-gray-800 transition-colors">
            <UserPlus size={13} />
            Add Member
          </button>
        )}
      </div>

      {/* Role filter + counts */}
      <div className="flex items-center gap-2">
        <button onClick={() => setFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'ALL' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-100'
          }`}
        >
          All ({staff.length})
        </button>
        {roleCounts.map(({ role, count }) => {
          const meta = ROLE_META[role];
          return (
            <button key={role} onClick={() => setFilter(role)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === role ? `${meta.bg} ${meta.text}` : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {meta.label} ({count})
            </button>
          );
        })}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-300">
          <Shield size={32} className="mb-3 opacity-30" />
          <p className="text-sm">{filter === 'ALL' ? 'No staff members' : `No ${ROLE_META[filter as UserRole].label} staff`}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(member => (
            <StaffRow
              key={member.id}
              member={member}
              isSelf={member.id === user?.id}
              isAdmin={isAdmin}
              onChangeRole={(role) => updateRole.mutate({ id: member.id, role })}
              onResetPw={() => setResetTarget(member)}
              onDelete={() => deleteMember.mutate(member.id)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {creating && <CreateModal onClose={() => setCreating(false)} />}
      {resetTarget && <ResetPasswordModal member={resetTarget} onClose={() => setResetTarget(null)} />}
    </div>
  );
}
