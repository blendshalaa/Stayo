'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reservationsApi, folioApi, invoicesApi } from '@/lib/api';
import type { FolioItemType } from '@/types';
import {
  formatDate, formatCurrency, reservationStatusDot, reservationStatusLabel,
  invoiceStatusDot, nightCount,
} from '@/lib/utils';
import { ArrowLeft, Plus, Trash2, Pencil, Printer, X } from 'lucide-react';
import Link from 'next/link';

export default function ReservationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const [addingCharge, setAddingCharge] = useState(false);
  const [chargeDesc, setChargeDesc] = useState('');
  const [chargeAmt, setChargeAmt] = useState('');
  const [chargeType, setChargeType] = useState<FolioItemType>('SERVICE');
  const [payAmt, setPayAmt] = useState('');

  // Edit state
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ checkIn: '', checkOut: '', adults: 1, children: 0, notes: '' });

  const { data: reservation, isLoading } = useQuery({
    queryKey: ['reservation', id],
    queryFn: () => reservationsApi.get(id),
  });

  const { data: folio } = useQuery({
    queryKey: ['folio', id],
    queryFn: () => folioApi.get(id),
    enabled: !!reservation,
  });

  const checkIn = useMutation({
    mutationFn: () => reservationsApi.checkIn(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservation', id] }),
  });
  const checkOut = useMutation({
    mutationFn: () => reservationsApi.checkOut(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservation', id] }); qc.invalidateQueries({ queryKey: ['folio', id] }); },
  });
  const cancel = useMutation({
    mutationFn: () => reservationsApi.cancel(id),
    onSuccess: () => router.push('/reservations'),
  });
  const addCharge = useMutation({
    mutationFn: () => folioApi.addItem(id, { description: chargeDesc, amount: parseFloat(chargeAmt), type: chargeType }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['folio', id] }); setAddingCharge(false); setChargeDesc(''); setChargeAmt(''); },
  });
  const removeCharge = useMutation({
    mutationFn: (itemId: string) => folioApi.deleteItem(id, itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['folio', id] }),
  });
  const payInvoice = useMutation({
    mutationFn: () => invoicesApi.pay(reservation!.invoice!.id, parseFloat(payAmt)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservation', id] }); setPayAmt(''); },
  });
  const editReservation = useMutation({
    mutationFn: (data: Record<string, unknown>) => reservationsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservation', id] }); setEditing(false); },
  });

  function openEdit() {
    if (!reservation) return;
    setEditForm({
      checkIn:  new Date(reservation.checkIn).toISOString().slice(0, 10),
      checkOut: new Date(reservation.checkOut).toISOString().slice(0, 10),
      adults:   reservation.adults,
      children: reservation.children ?? 0,
      notes:    reservation.notes ?? '',
    });
    setEditing(true);
  }

  if (isLoading || !reservation) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
      </div>
    );
  }

  const nights = nightCount(reservation.checkIn, reservation.checkOut);

  return (
    <div className="max-w-4xl space-y-5">
      {/* Back + Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/reservations" className="text-gray-400 hover:text-gray-700 transition-colors">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-sm font-semibold text-gray-900">
              {reservation.guest ? `${reservation.guest.firstName} ${reservation.guest.lastName}` : 'Reservation'}
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${reservationStatusDot[reservation.status]}`} />
              <span className="text-xs text-gray-500">{reservationStatusLabel[reservation.status]}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Print Invoice */}
          {reservation.invoice && (
            <Link href={`/reservations/${id}/invoice`}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <Printer size={12} /> Invoice
            </Link>
          )}
          {/* Edit */}
          {['CONFIRMED', 'CHECKED_IN'].includes(reservation.status) && (
            <button onClick={openEdit}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <Pencil size={12} /> Edit
            </button>
          )}
          {reservation.status === 'CONFIRMED' && (
            <>
              <button onClick={() => checkIn.mutate()} disabled={checkIn.isPending}
                className="px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50">
                Check In
              </button>
              <button onClick={() => { if (confirm('Cancel reservation?')) cancel.mutate(); }} disabled={cancel.isPending}
                className="px-3 py-1.5 text-xs font-medium text-red-500 border border-red-100 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50">
                Cancel
              </button>
            </>
          )}
          {reservation.status === 'CHECKED_IN' && (
            <button onClick={() => checkOut.mutate()} disabled={checkOut.isPending}
              className="px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50">
              Check Out
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        {/* Left: Stay details */}
        <div className="col-span-3 space-y-4">
          {/* Stay info */}
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Stay Details</h2>
            <dl className="space-y-2.5">
              {[
                ['Room', <span className="font-mono font-semibold text-gray-900">{reservation.room?.number ?? '—'}</span>],
                ['Room Type', reservation.room?.roomType?.name ?? '—'],
                ['Check-in', formatDate(reservation.checkIn)],
                ['Check-out', formatDate(reservation.checkOut)],
                ['Duration', `${nights} night${nights !== 1 ? 's' : ''}`],
                ['Guests', `${reservation.adults} adult${reservation.adults !== 1 ? 's' : ''}${reservation.children ? ` · ${reservation.children} children` : ''}`],
                ['Source', reservation.source],
                ['Total', <span className="font-mono font-semibold text-gray-900">{formatCurrency(reservation.totalAmount)}</span>],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex items-baseline justify-between">
                  <dt className="text-xs text-gray-400">{label}</dt>
                  <dd className="text-xs text-gray-700">{value as React.ReactNode}</dd>
                </div>
              ))}
              {reservation.notes && (
                <div className="pt-2 border-t border-gray-50">
                  <dt className="text-xs text-gray-400 mb-1">Notes</dt>
                  <dd className="text-xs text-gray-600">{reservation.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Guest info */}
          {reservation.guest && (
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Guest</h2>
                <Link href={`/guests/${reservation.guestId}`} className="text-xs text-gray-400 hover:text-blue-600 transition-colors">View profile →</Link>
              </div>
              <p className="text-sm font-medium text-gray-900">{reservation.guest.firstName} {reservation.guest.lastName}</p>
              {reservation.guest.email && <p className="text-xs text-gray-500 mt-0.5">{reservation.guest.email}</p>}
            </div>
          )}
        </div>

        {/* Right: Folio + Invoice */}
        <div className="col-span-2 space-y-4">
          {/* Folio */}
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Folio</h2>
              {reservation.status === 'CHECKED_IN' && (
                <button onClick={() => setAddingCharge((o) => !o)}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900 transition-colors">
                  <Plus size={12} /> Add Charge
                </button>
              )}
            </div>

            {addingCharge && (
              <div className="mb-3 space-y-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                <input value={chargeDesc} onChange={(e) => setChargeDesc(e.target.value)}
                  placeholder="Description"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900" />
                <div className="flex gap-2">
                  <input type="number" value={chargeAmt} onChange={(e) => setChargeAmt(e.target.value)}
                    placeholder="Amount"
                    className="flex-1 px-2.5 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900" />
                  <select value={chargeType} onChange={(e) => setChargeType(e.target.value as FolioItemType)}
                    className="px-2 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none">
                    {(['FOOD', 'BEVERAGE', 'SERVICE', 'OTHER'] as FolioItemType[]).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <button onClick={() => addCharge.mutate()} disabled={!chargeDesc || !chargeAmt || addCharge.isPending}
                  className="w-full py-1.5 text-xs bg-gray-900 text-white rounded-md hover:bg-gray-800 disabled:opacity-50 transition-colors">
                  {addCharge.isPending ? 'Adding…' : 'Add'}
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              {folio?.items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between group">
                  <div>
                    <p className="text-xs text-gray-700">{item.description}</p>
                    <p className="text-[11px] text-gray-400">{item.type}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-gray-700">{formatCurrency(item.amount)}</span>
                    {reservation.status === 'CHECKED_IN' && (
                      <button onClick={() => removeCharge.mutate(item.id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-all">
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {folio && (
                <div className="border-t border-gray-100 pt-2 mt-2 space-y-1">
                  <div className="flex justify-between text-[11px] text-gray-400">
                    <span>Room charges</span>
                    <span className="font-mono">{formatCurrency(folio.baseAmount)}</span>
                  </div>
                  {folio.chargesTotal > 0 && (
                    <div className="flex justify-between text-[11px] text-gray-400">
                      <span>Extra charges</span>
                      <span className="font-mono">{formatCurrency(folio.chargesTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-semibold text-gray-900 pt-1">
                    <span>Total</span>
                    <span className="font-mono">{formatCurrency(folio.grandTotal)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Invoice */}
          {reservation.invoice && (
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Invoice</h2>
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${invoiceStatusDot[reservation.invoice.status]}`} />
                  <span className="text-xs text-gray-600">{reservation.invoice.status}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Total</span>
                  <span className="font-mono">{formatCurrency(reservation.invoice.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Paid</span>
                  <span className="font-mono text-emerald-600">{formatCurrency(reservation.invoice.paidAmount)}</span>
                </div>
                {reservation.invoice.status !== 'PAID' && (
                  <div className="flex gap-2 pt-1">
                    <input type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)}
                      placeholder="Amount to pay"
                      className="flex-1 px-2.5 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900" />
                    <button onClick={() => payInvoice.mutate()} disabled={!payAmt || payInvoice.isPending}
                      className="px-3 py-1.5 text-xs bg-gray-900 text-white rounded-md hover:bg-gray-800 disabled:opacity-50 transition-colors">
                      Pay
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Edit modal ─────────────────────────────────── */}
      {editing && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-50">
          <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold text-gray-900">Edit Reservation</h2>
              <button onClick={() => setEditing(false)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1.5">Check-in</label>
                  <input type="date" value={editForm.checkIn}
                    onChange={e => setEditForm(p => ({ ...p, checkIn: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1.5">Check-out</label>
                  <input type="date" value={editForm.checkOut}
                    onChange={e => setEditForm(p => ({ ...p, checkOut: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1.5">Adults</label>
                  <input type="number" min={1} value={editForm.adults}
                    onChange={e => setEditForm(p => ({ ...p, adults: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1.5">Children</label>
                  <input type="number" min={0} value={editForm.children}
                    onChange={e => setEditForm(p => ({ ...p, children: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Notes</label>
                <textarea rows={2} value={editForm.notes}
                  onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
                  placeholder="Special requests…" />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setEditing(false)}
                  className="flex-1 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                <button
                  onClick={() => editReservation.mutate({
                    checkIn:  editForm.checkIn  ? new Date(editForm.checkIn).toISOString()  : undefined,
                    checkOut: editForm.checkOut ? new Date(editForm.checkOut).toISOString() : undefined,
                    adults:   editForm.adults,
                    children: editForm.children,
                    notes:    editForm.notes || undefined,
                  })}
                  disabled={editReservation.isPending}
                  className="flex-1 py-2 text-sm bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors">
                  {editReservation.isPending ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
