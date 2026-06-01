'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { reservationsApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Printer } from 'lucide-react';

export default function InvoicePrintPage() {
  const { id } = useParams<{ id: string }>();

  const { data: reservation, isLoading } = useQuery({
    queryKey: ['reservation', id],
    queryFn: () => reservationsApi.get(id),
  });

  if (isLoading || !reservation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin" />
      </div>
    );
  }

  const r = reservation;
  const nights = Math.max(
    Math.round((new Date(r.checkOut).getTime() - new Date(r.checkIn).getTime()) / 86_400_000),
    1
  );
  const folioTotal = (r.folioItems ?? []).reduce((s: number, fi: { amount: number }) => s + fi.amount, 0);
  const grandTotal = r.invoice?.totalAmount ?? r.totalAmount + folioTotal;

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white py-8 print:py-0">
      {/* Print button — hidden when printing */}
      <div className="max-w-2xl mx-auto mb-4 flex justify-end print:hidden">
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
        >
          <Printer size={14} />
          Print / Save PDF
        </button>
      </div>

      {/* Invoice document */}
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm print:shadow-none print:rounded-none print:max-w-full p-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center mb-3">
              <span className="text-white text-lg font-bold">S</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900">Stayo HMS</h1>
            <p className="text-sm text-gray-400 mt-0.5">Hotel Management System</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">INVOICE</p>
            <p className="text-sm text-gray-400 mt-1 font-mono">#{r.id.slice(0, 8).toUpperCase()}</p>
            <div className="mt-2">
              <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                r.invoice?.status === 'PAID'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  : 'bg-amber-50 text-amber-700 border border-amber-100'
              }`}>
                {r.invoice?.status ?? 'PENDING'}
              </span>
            </div>
          </div>
        </div>

        {/* Bill to / Stay details */}
        <div className="grid grid-cols-2 gap-8 mb-10">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Bill To</p>
            <p className="font-semibold text-gray-900">{r.guest?.firstName} {r.guest?.lastName}</p>
            {r.guest?.email && <p className="text-sm text-gray-500 mt-0.5">{r.guest.email}</p>}
            {r.guest?.phone && <p className="text-sm text-gray-500">{r.guest.phone}</p>}
            {r.guest?.idNumber && <p className="text-xs text-gray-400 mt-1">ID: {r.guest.idNumber}</p>}
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Stay Details</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Room</span>
                <span className="font-mono font-semibold text-gray-900">{r.room?.number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Type</span>
                <span className="text-gray-700">{r.room?.roomType?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Check-in</span>
                <span className="text-gray-700">{formatDate(r.checkIn)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Check-out</span>
                <span className="text-gray-700">{formatDate(r.checkOut)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Guests</span>
                <span className="text-gray-700">{r.adults} adult{r.adults !== 1 ? 's' : ''}{r.children ? `, ${r.children} child${r.children !== 1 ? 'ren' : ''}` : ''}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Line items */}
        <table className="w-full text-sm mb-8">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Description</th>
              <th className="text-right py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Qty</th>
              <th className="text-right py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Rate</th>
              <th className="text-right py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {/* Base room charge */}
            <tr>
              <td className="py-3 text-gray-800">
                Room {r.room?.number} — {r.room?.roomType?.name}
              </td>
              <td className="py-3 text-right text-gray-600">{nights}</td>
              <td className="py-3 text-right text-gray-600 font-mono">
                {formatCurrency(r.totalAmount / Math.max(nights, 1))}
              </td>
              <td className="py-3 text-right font-mono font-semibold text-gray-900">
                {formatCurrency(r.totalAmount)}
              </td>
            </tr>
            {/* Folio items */}
            {(r.folioItems ?? []).map((fi: { id: string; description: string; amount: number; quantity: number; unitPrice: number }) => (
              <tr key={fi.id}>
                <td className="py-3 text-gray-800">{fi.description}</td>
                <td className="py-3 text-right text-gray-600">{fi.quantity}</td>
                <td className="py-3 text-right text-gray-600 font-mono">{formatCurrency(fi.unitPrice)}</td>
                <td className="py-3 text-right font-mono font-semibold text-gray-900">{formatCurrency(fi.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="border-t border-gray-100 pt-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>
            <span className="font-mono text-gray-700">{formatCurrency(r.totalAmount)}</span>
          </div>
          {folioTotal > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Additional charges</span>
              <span className="font-mono text-gray-700">{formatCurrency(folioTotal)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold pt-2 border-t border-gray-100">
            <span className="text-gray-900">Total</span>
            <span className="font-mono text-gray-900">{formatCurrency(grandTotal)}</span>
          </div>
          {r.invoice?.paidAmount != null && r.invoice.paidAmount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-emerald-600 font-medium">Paid</span>
              <span className="font-mono text-emerald-600">{formatCurrency(r.invoice.paidAmount)}</span>
            </div>
          )}
          {r.invoice?.status === 'PAID' && (
            <div className="mt-4 flex items-center justify-center">
              <span className="text-3xl font-black text-emerald-200 tracking-widest border-4 border-emerald-200 rounded px-4 py-1 rotate-[-8deg] opacity-60">
                PAID
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-gray-50 text-center">
          <p className="text-xs text-gray-400">Thank you for staying with us.</p>
          <p className="text-xs text-gray-300 mt-0.5">Generated by Stayo HMS · {new Date().toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );
}
