'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { guestsApi } from '@/lib/api';
import { formatDate, formatCurrency } from '@/lib/utils';
import { Search, Plus, X } from 'lucide-react';

export default function GuestsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', nationality: '', idNumber: '' });
  const [error, setError] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['guests', search, page],
    queryFn: () => guestsApi.list({ search: search || undefined, page, limit: 20 }),
  });

  const createGuest = useMutation({
    mutationFn: guestsApi.create,
    onSuccess: () => {
      setShowCreate(false);
      setForm({ firstName: '', lastName: '', email: '', phone: '', nationality: '', idNumber: '' });
      refetch();
    },
    onError: (e: Error) => setError(e.message),
  });

  const guests = data?.guests ?? [];
  const pagination = data?.pagination;

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Search guests…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white text-xs font-medium rounded-lg hover:bg-gray-800 transition-colors">
          <Plus size={13} /> New Guest
        </button>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Name', 'Email', 'Phone', 'Nationality', 'Member Since', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {guests.map((g) => (
                <tr key={g.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <Link href={`/guests/${g.id}`} className="hover:text-blue-600 transition-colors">
                      {g.firstName} {g.lastName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{g.email ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 font-mono">{g.phone ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{g.nationality ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDate(g.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/guests/${g.id}`} className="text-xs text-gray-400 hover:text-blue-600 transition-colors">View →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!isLoading && guests.length === 0 && (
          <p className="text-center py-12 text-sm text-gray-400">No guests found</p>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">{pagination.total} total</p>
            <div className="flex gap-1">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-md hover:bg-gray-50 disabled:opacity-40 transition-colors">Prev</button>
              <button onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-md hover:bg-gray-50 disabled:opacity-40 transition-colors">Next</button>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-50">
          <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold text-gray-900">New Guest</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {([['firstName', 'First name *'], ['lastName', 'Last name *']] as const).map(([f, l]) => (
                  <div key={f}>
                    <label className="text-xs font-medium text-gray-600 block mb-1.5">{l}</label>
                    <input value={form[f]} onChange={(e) => setForm((p) => ({ ...p, [f]: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {([['email', 'Email'], ['phone', 'Phone'], ['nationality', 'Nationality'], ['idNumber', 'ID / Passport']] as const).map(([f, l]) => (
                  <div key={f}>
                    <label className="text-xs font-medium text-gray-600 block mb-1.5">{l}</label>
                    <input value={form[f]} onChange={(e) => setForm((p) => ({ ...p, [f]: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
                  </div>
                ))}
              </div>
              {error && <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowCreate(false)}
                  className="flex-1 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                <button onClick={() => createGuest.mutate(form)} disabled={!form.firstName || !form.lastName || createGuest.isPending}
                  className="flex-1 py-2 text-sm bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors">
                  {createGuest.isPending ? 'Creating…' : 'Create Guest'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
