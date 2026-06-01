'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { housekeepingApi, roomsApi } from '@/lib/api';
import type { TaskStatus, TaskPriority } from '@/types';
import { useAuthStore } from '@/store/auth';
import { taskStatusDot, taskPriorityLabel, formatDateTime, cn } from '@/lib/utils';
import { Plus, X, BedDouble, AlertTriangle, Clock, CheckCircle2 } from 'lucide-react';

const STATUS_TABS: (TaskStatus | 'ALL')[] = ['ALL', 'PENDING', 'IN_PROGRESS', 'DONE'];
const STATUS_LABEL: Record<TaskStatus, string> = { PENDING: 'Pending', IN_PROGRESS: 'In Progress', DONE: 'Done' };
const NEXT_STATUS: Partial<Record<TaskStatus, TaskStatus>> = { PENDING: 'IN_PROGRESS', IN_PROGRESS: 'DONE' };

// ─── Housekeeper task card (focused, mobile-friendly) ─────────
function TaskCard({ task, onAction }: {
  task: ReturnType<typeof Array.prototype.find> & { id: string; status: TaskStatus; priority: TaskPriority; notes?: string; room?: { number: string; floor: number }; completedAt?: string };
  onAction: (id: string, status: TaskStatus) => void;
}) {
  const next = NEXT_STATUS[task.status];
  const priorityColors = {
    HIGH:   'bg-red-50 border-red-200 text-red-600',
    NORMAL: 'bg-gray-50 border-gray-200 text-gray-600',
    LOW:    'bg-gray-50 border-gray-100 text-gray-400',
  };
  const statusBg = {
    PENDING:     'border-l-amber-400',
    IN_PROGRESS: 'border-l-blue-500',
    DONE:        'border-l-emerald-500',
  };

  return (
    <div className={`bg-white border border-gray-100 rounded-xl p-5 border-l-4 ${statusBg[task.status]}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg font-bold font-mono text-gray-900">
              Room {task.room?.number ?? '—'}
            </span>
            <span className="text-xs text-gray-400">Floor {task.room?.floor}</span>
            <span className={`ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityColors[task.priority]}`}>
              {taskPriorityLabel[task.priority]}
            </span>
          </div>

          <div className="flex items-center gap-1.5 mb-2">
            <span className={`w-1.5 h-1.5 rounded-full ${taskStatusDot[task.status]}`} />
            <span className="text-xs text-gray-500">{STATUS_LABEL[task.status]}</span>
            {task.completedAt && (
              <span className="text-xs text-gray-400 ml-2">· Done at {formatDateTime(task.completedAt)}</span>
            )}
          </div>

          {task.notes && (
            <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
              {task.notes}
            </p>
          )}
        </div>
      </div>

      {next && (
        <div className="mt-4">
          <button
            onClick={() => onAction(task.id, next)}
            className={cn(
              'w-full py-2.5 text-sm font-semibold rounded-xl transition-all active:scale-95',
              next === 'IN_PROGRESS'
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            )}
          >
            {next === 'IN_PROGRESS' ? '▶ Start Cleaning' : '✓ Mark Complete'}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────
export default function HousekeepingPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const isHousekeeper = user?.role === 'HOUSEKEEPING';
  const canCreate = ['ADMIN', 'MANAGER', 'FRONT_DESK'].includes(user?.role ?? '');

  const [filter, setFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<{ roomId: string; priority: TaskPriority; notes: string; scheduledAt: string }>({
    roomId: '', priority: 'NORMAL', notes: '', scheduledAt: '',
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['housekeeping', filter],
    queryFn: () => housekeepingApi.list(filter !== 'ALL' ? { status: filter } : undefined),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.list(),
    enabled: canCreate,
  });

  const createTask = useMutation({
    mutationFn: () => housekeepingApi.create({
      roomId: form.roomId,
      priority: form.priority,
      notes: form.notes || undefined,
      scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['housekeeping'] });
      setShowCreate(false);
      setForm({ roomId: '', priority: 'NORMAL', notes: '', scheduledAt: '' });
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      housekeepingApi.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['housekeeping'] }),
  });

  // ── Summary counts ──
  const pending     = tasks.filter(t => t.status === 'PENDING').length;
  const inProgress  = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const done        = tasks.filter(t => t.status === 'DONE').length;

  return (
    <div className={cn('space-y-4', isHousekeeper ? 'max-w-lg mx-auto' : 'max-w-4xl')}>
      {/* ── Housekeeper welcome header ── */}
      {isHousekeeper && (
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
              <span className="text-amber-600 font-bold text-sm">
                {user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user.name.split(' ')[0]}!</p>
              <p className="text-xs text-gray-400">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
          {/* Summary chips */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: Clock,        label: 'To do',       value: pending,    color: 'text-amber-600', bg: 'bg-amber-50' },
              { icon: BedDouble,    label: 'In progress', value: inProgress, color: 'text-blue-600',  bg: 'bg-blue-50' },
              { icon: CheckCircle2, label: 'Done',        value: done,       color: 'text-emerald-600',bg: 'bg-emerald-50' },
            ].map(({ icon: Icon, label, value, color, bg }) => (
              <div key={label} className={`${bg} rounded-xl p-3 text-center`}>
                <Icon size={16} className={`${color} mx-auto mb-1`} />
                <p className={`text-lg font-bold ${color}`}>{value}</p>
                <p className="text-[10px] text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Standard header (admin/manager/front desk) ── */}
      {!isHousekeeper && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-lg p-1">
            {STATUS_TABS.map((s) => (
              <button key={s} onClick={() => setFilter(s)}
                className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  filter === s ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50')}>
                {s === 'ALL' ? 'All Tasks' : STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          {canCreate && (
            <button onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white text-xs font-medium rounded-lg hover:bg-gray-800 transition-colors">
              <Plus size={13} /> New Task
            </button>
          )}
        </div>
      )}

      {/* ── Status filter tabs for housekeeper ── */}
      {isHousekeeper && (
        <div className="flex gap-2">
          {STATUS_TABS.map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={cn('flex-1 py-2 rounded-xl text-xs font-semibold transition-colors border',
                filter === s
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-500 border-gray-100 hover:bg-gray-50')}>
              {s === 'ALL' ? 'All' : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      )}

      {/* ── Task list ── */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-300">
          <CheckCircle2 size={32} className="mb-3 opacity-30" />
          <p className="text-sm">{isHousekeeper ? 'No tasks assigned to you today 🎉' : 'No tasks found'}</p>
        </div>
      ) : isHousekeeper ? (
        // ── Housekeeper card view ──
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task as typeof task & { id: string; status: TaskStatus; priority: TaskPriority }}
              onAction={(id, status) => updateStatus.mutate({ id, status })}
            />
          ))}
        </div>
      ) : (
        // ── Admin/Manager table view ──
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Room', 'Status', 'Priority', 'Assignee', 'Scheduled', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-gray-900">{task.room?.number ?? '—'}</span>
                    {task.notes && <p className="text-[11px] text-gray-400 mt-0.5 max-w-xs truncate">{task.notes}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${taskStatusDot[task.status]}`} />
                      <span className="text-xs text-gray-600">{STATUS_LABEL[task.status]}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('text-xs font-medium',
                      task.priority === 'HIGH' ? 'text-red-600' :
                      task.priority === 'NORMAL' ? 'text-gray-600' : 'text-gray-400')}>
                      {taskPriorityLabel[task.priority]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{task.assignee?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(task.scheduledAt)}</td>
                  <td className="px-4 py-3">
                    {NEXT_STATUS[task.status] && (
                      <button
                        onClick={() => updateStatus.mutate({ id: task.id, status: NEXT_STATUS[task.status]! })}
                        disabled={updateStatus.isPending}
                        className="px-2 py-1 text-[11px] font-medium bg-gray-50 text-gray-600 border border-gray-200 rounded-md hover:bg-gray-100 transition-colors disabled:opacity-50">
                        {NEXT_STATUS[task.status] === 'IN_PROGRESS' ? 'Start' : 'Mark Done'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Create modal (admin/manager/front desk only) ── */}
      {showCreate && canCreate && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-50">
          <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold text-gray-900">New Housekeeping Task</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Room *</label>
                <select value={form.roomId} onChange={(e) => setForm((p) => ({ ...p, roomId: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900">
                  <option value="">Select a room…</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>Room {r.number} — {r.roomType?.name} (Floor {r.floor})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Priority</label>
                <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value as TaskPriority }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900">
                  {(['LOW', 'NORMAL', 'HIGH'] as TaskPriority[]).map((p) => (
                    <option key={p} value={p}>{taskPriorityLabel[p]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Scheduled for</label>
                <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Notes</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
                  placeholder="Specific instructions…" />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowCreate(false)}
                  className="flex-1 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                <button onClick={() => createTask.mutate()} disabled={!form.roomId || createTask.isPending}
                  className="flex-1 py-2 text-sm bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors">
                  {createTask.isPending ? 'Creating…' : 'Create Task'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
