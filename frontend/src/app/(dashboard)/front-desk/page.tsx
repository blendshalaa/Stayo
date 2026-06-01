'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { dashboardApi, reservationsApi } from '@/lib/api';
import type { Reservation } from '@/types';
import { formatCurrency, nightCount } from '@/lib/utils';
import { LogIn, LogOut, Users, BedDouble, Sparkles, Plus, RefreshCw, Phone, Mail } from 'lucide-react';

// ─── Live clock ──────────────────────────────────────────────
function LiveClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="text-right">
      <p className="text-2xl font-semibold tabular-nums text-gray-900 leading-none">
        {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
      </p>
      <p className="text-xs text-gray-400 mt-0.5">
        {time.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
      </p>
    </div>
  );
}

// ─── Stat chip ───────────────────────────────────────────────
function Stat({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3.5">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={15} className="text-white" />
      </div>
      <div>
        <p className="text-xl font-semibold tabular-nums text-gray-900 leading-none">{value}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

// ─── Arrival card ────────────────────────────────────────────
function ArrivalCard({ r, onCheckIn }: { r: Reservation; onCheckIn: (id: string) => void }) {
  const nights = nightCount(r.checkIn, r.checkOut);
  const isPending = false;

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* Guest */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-indigo-700">
                {r.guest?.firstName?.[0]}{r.guest?.lastName?.[0]}
              </span>
            </div>
            <div>
              <Link href={`/reservations/${r.id}`} className="text-sm font-semibold text-gray-900 hover:text-indigo-600 transition-colors">
                {r.guest?.firstName} {r.guest?.lastName}
              </Link>
              {r.guest?.nationality && (
                <span className="ml-1.5 text-[10px] text-gray-400 font-medium">{r.guest.nationality}</span>
              )}
            </div>
          </div>

          {/* Contact */}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {r.guest?.phone && (
              <span className="flex items-center gap-1 text-[11px] text-gray-400">
                <Phone size={10} /> {r.guest.phone}
              </span>
            )}
            {r.guest?.email && (
              <span className="flex items-center gap-1 text-[11px] text-gray-400 truncate max-w-[180px]">
                <Mail size={10} /> {r.guest.email}
              </span>
            )}
          </div>

          {/* Stay details */}
          <div className="mt-2.5 flex items-center gap-3 text-xs text-gray-500">
            <span className="font-mono font-bold text-gray-900 text-sm">
              {r.room?.number}
            </span>
            <span className="text-gray-300">·</span>
            <span>{r.room?.roomType?.name}</span>
            <span className="text-gray-300">·</span>
            <span>{nights} night{nights !== 1 ? 's' : ''}</span>
            {r.totalAmount > 0 && (
              <>
                <span className="text-gray-300">·</span>
                <span className="font-mono">{formatCurrency(r.totalAmount)}</span>
              </>
            )}
          </div>

          {r.notes && (
            <p className="mt-2 text-[11px] text-amber-600 bg-amber-50 border border-amber-100 rounded-md px-2 py-1">
              📝 {r.notes}
            </p>
          )}
        </div>

        {/* Action */}
        <button
          onClick={() => onCheckIn(r.id)}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 active:scale-95 transition-all"
        >
          <LogIn size={13} />
          Check In
        </button>
      </div>
    </div>
  );
}

// ─── Departure card ──────────────────────────────────────────
function DepartureCard({ r, onCheckOut }: { r: Reservation; onCheckOut: (id: string) => void }) {
  const nights = nightCount(r.checkIn, r.checkOut);

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-blue-700">
                {r.guest?.firstName?.[0]}{r.guest?.lastName?.[0]}
              </span>
            </div>
            <div>
              <Link href={`/reservations/${r.id}`} className="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                {r.guest?.firstName} {r.guest?.lastName}
              </Link>
              {r.guest?.nationality && (
                <span className="ml-1.5 text-[10px] text-gray-400 font-medium">{r.guest.nationality}</span>
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {r.guest?.phone && (
              <span className="flex items-center gap-1 text-[11px] text-gray-400">
                <Phone size={10} /> {r.guest.phone}
              </span>
            )}
            {r.guest?.email && (
              <span className="flex items-center gap-1 text-[11px] text-gray-400 truncate max-w-[180px]">
                <Mail size={10} /> {r.guest.email}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-3 text-xs text-gray-500">
            <span className="font-mono font-bold text-gray-900 text-sm">{r.room?.number}</span>
            <span className="text-gray-300">·</span>
            <span>{r.room?.roomType?.name}</span>
            <span className="text-gray-300">·</span>
            <span>{nights} night{nights !== 1 ? 's' : ''}</span>
            {r.totalAmount > 0 && (
              <>
                <span className="text-gray-300">·</span>
                <span className="font-mono">{formatCurrency(r.totalAmount)}</span>
              </>
            )}
          </div>

          {r.notes && (
            <p className="mt-2 text-[11px] text-amber-600 bg-amber-50 border border-amber-100 rounded-md px-2 py-1">
              📝 {r.notes}
            </p>
          )}
        </div>

        <button
          onClick={() => onCheckOut(r.id)}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 active:scale-95 transition-all"
        >
          <LogOut size={13} />
          Check Out
        </button>
      </div>
    </div>
  );
}

// ─── Empty column state ───────────────────────────────────────
function Empty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-gray-300">
      <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center mb-3">
        <BedDouble size={18} className="text-gray-300" />
      </div>
      <p className="text-sm">{message}</p>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────
export default function FrontDeskPage() {
  const qc = useQueryClient();

  const { data, isLoading, dataUpdatedAt, refetch } = useQuery({
    queryKey: ['front-desk-today'],
    queryFn: dashboardApi.getToday,
    refetchInterval: 30_000,  // auto-refresh every 30s
  });

  const checkIn = useMutation({
    mutationFn: reservationsApi.checkIn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['front-desk-today'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });

  const checkOut = useMutation({
    mutationFn: reservationsApi.checkOut,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['front-desk-today'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });

  const arrivals   = data?.arrivals   ?? [];
  const departures = data?.departures ?? [];
  const stats      = data?.stats;

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
    : null;

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-base font-semibold text-gray-900">Front Desk</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Today's operations at a glance
            {lastUpdated && ` · Updated ${lastUpdated}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 h-8 text-xs text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <Link
            href="/reservations/new"
            className="flex items-center gap-1.5 px-3 h-8 bg-gray-900 text-white text-xs font-medium rounded-lg hover:bg-gray-800 transition-colors"
          >
            <Plus size={13} />
            Walk-in
          </Link>
          <LiveClock />
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-4 gap-3">
        <Stat icon={LogIn}    label="Arrivals today"    value={stats?.arrivalsCount   ?? 0} color="bg-emerald-500" />
        <Stat icon={LogOut}   label="Departures today"  value={stats?.departuresCount ?? 0} color="bg-blue-500" />
        <Stat icon={Users}    label="Currently in house" value={stats?.inHouse        ?? 0} color="bg-indigo-500" />
        <Stat icon={Sparkles} label="Rooms need cleaning" value={stats?.dirty         ?? 0} color="bg-amber-500" />
      </div>

      {/* Two-column layout */}
      {isLoading && !data ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5">
          {/* Arrivals */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Arrivals
              </h2>
              <span className="ml-auto text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
                {arrivals.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {arrivals.length === 0
                ? <Empty message="No arrivals scheduled" />
                : arrivals.map((r) => (
                    <ArrivalCard
                      key={r.id}
                      r={r}
                      onCheckIn={(id) => checkIn.mutate(id)}
                    />
                  ))
              }
            </div>
          </div>

          {/* Departures */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Departures
              </h2>
              <span className="ml-auto text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-100 rounded-full px-2 py-0.5">
                {departures.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {departures.length === 0
                ? <Empty message="No departures scheduled" />
                : departures.map((r) => (
                    <DepartureCard
                      key={r.id}
                      r={r}
                      onCheckOut={(id) => checkOut.mutate(id)}
                    />
                  ))
              }
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
