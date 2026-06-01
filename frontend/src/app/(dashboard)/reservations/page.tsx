'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { reservationsApi } from '@/lib/api';
import type { ReservationStatus } from '@/types';
import {
  formatDate,
  formatCurrency,
  reservationStatusDot,
  reservationStatusLabel,
  cn,
} from '@/lib/utils';
import { Plus } from 'lucide-react';

const TABS: (ReservationStatus | 'ALL')[] = ['ALL', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];

export default function ReservationsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<ReservationStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['reservations', status, page],
    queryFn: () =>
      reservationsApi.list({
        status: status !== 'ALL' ? status : undefined,
        page,
        limit: 20,
      }),
  });

  const checkIn = useMutation({
    mutationFn: reservationsApi.checkIn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });

  const checkOut = useMutation({
    mutationFn: reservationsApi.checkOut,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });

  const cancel = useMutation({
    mutationFn: reservationsApi.cancel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });

  const reservations = data?.reservations ?? [];
  const pagination = data?.pagination;

  return (
    <div className="max-w-6xl space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-lg p-1">
          {TABS.map((s) => (
            <button
              key={s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                status === s ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              )}
            >
              {s === 'ALL' ? 'All' : reservationStatusLabel[s]}
            </button>
          ))}
        </div>
        <Link
          href="/reservations/new"
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white text-xs font-medium rounded-lg hover:bg-gray-800 transition-colors"
        >
          <Plus size={13} />
          New Reservation
        </Link>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Guest', 'Room', 'Check-in', 'Check-out', 'Nights', 'Source', 'Status', 'Amount', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {reservations.map((r) => {
                const nights = Math.round(
                  (new Date(r.checkOut).getTime() - new Date(r.checkIn).getTime()) / 86_400_000
                );
                return (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/reservations/${r.id}`} className="font-medium text-gray-900 hover:text-blue-600 transition-colors">
                        {r.guest ? `${r.guest.firstName} ${r.guest.lastName}` : '—'}
                      </Link>
                      {r.guest?.email && (
                        <p className="text-[11px] text-gray-400 mt-0.5">{r.guest.email}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700">{r.room?.number ?? '—'}</span>
                      {r.room?.roomType && (
                        <p className="text-[11px] text-gray-400 mt-0.5">{r.room.roomType.name}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(r.checkIn)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(r.checkOut)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono">{nights}n</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{r.source}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${reservationStatusDot[r.status]}`} />
                        <span className="text-xs text-gray-600">{reservationStatusLabel[r.status]}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700">{formatCurrency(r.totalAmount)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {r.status === 'CONFIRMED' && (
                          <button
                            onClick={() => checkIn.mutate(r.id)}
                            disabled={checkIn.isPending}
                            className="px-2 py-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-md hover:bg-emerald-100 transition-colors disabled:opacity-50"
                          >
                            Check In
                          </button>
                        )}
                        {r.status === 'CHECKED_IN' && (
                          <button
                            onClick={() => checkOut.mutate(r.id)}
                            disabled={checkOut.isPending}
                            className="px-2 py-1 text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100 rounded-md hover:bg-blue-100 transition-colors disabled:opacity-50"
                          >
                            Check Out
                          </button>
                        )}
                        {r.status === 'CONFIRMED' && (
                          <button
                            onClick={() => { if (confirm('Cancel this reservation?')) cancel.mutate(r.id); }}
                            disabled={cancel.isPending}
                            className="px-2 py-1 text-[11px] font-medium text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {!isLoading && reservations.length === 0 && (
          <p className="text-center py-12 text-sm text-gray-400">No reservations found</p>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              {pagination.total} total · page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-md hover:bg-gray-50 disabled:opacity-40 transition-colors"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-md hover:bg-gray-50 disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
