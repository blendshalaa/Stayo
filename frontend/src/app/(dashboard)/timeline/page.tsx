'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { roomsApi, reservationsApi } from '@/lib/api';
import type { Reservation, Room, ReservationStatus } from '@/types';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// ─── Layout constants ────────────────────────────────────────
const COL_W      = 52;   // px per day
const ROW_H      = 44;   // px per room
const HEADER_H   = 52;   // px for date row
const LABEL_W    = 152;  // px for room name column
const DAYS       = 21;   // days visible

// ─── Status bar colors ───────────────────────────────────────
const BAR_COLOR: Record<ReservationStatus, { bg: string; text: string }> = {
  CONFIRMED:   { bg: '#6366F1', text: '#fff' },   // indigo
  CHECKED_IN:  { bg: '#10B981', text: '#fff' },   // emerald
  CHECKED_OUT: { bg: '#D1D5DB', text: '#6B7280' }, // gray
  CANCELLED:   { bg: '#FCA5A5', text: '#B91C1C' }, // red (rarely shown)
  NO_SHOW:     { bg: '#FDE68A', text: '#92400E' }, // amber
};

// ─── Helpers ─────────────────────────────────────────────────
const DAY   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTH = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function dayOnly(d: Date) {
  const x = new Date(d); x.setHours(0,0,0,0); return x;
}
function addDays(d: Date, n: number) {
  const x = new Date(d); x.setDate(x.getDate() + n); return x;
}
function diffDays(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

// ─── Tooltip ─────────────────────────────────────────────────
function Tooltip({ r, x, y }: { r: Reservation; x: number; y: number }) {
  const nights = diffDays(new Date(r.checkIn), new Date(r.checkOut));
  const statusLabel: Record<ReservationStatus, string> = {
    CONFIRMED: 'Confirmed', CHECKED_IN: 'Checked In',
    CHECKED_OUT: 'Checked Out', CANCELLED: 'Cancelled', NO_SHOW: 'No Show',
  };
  return (
    <div
      className="fixed z-50 pointer-events-none"
      style={{ left: Math.min(x + 14, window.innerWidth - 210), top: y - 10 }}
    >
      <div className="bg-gray-950 text-white rounded-xl shadow-2xl px-4 py-3 w-52 border border-white/10">
        <p className="font-semibold text-sm leading-tight">
          {r.guest ? `${r.guest.firstName} ${r.guest.lastName}` : 'Guest'}
        </p>
        <p className="text-[11px] text-gray-400 mt-0.5">
          Room <span className="font-mono text-white">{r.room?.number}</span>
          {r.room?.roomType?.name ? ` · ${r.room.roomType.name}` : ''}
        </p>
        <div className="mt-2.5 space-y-1 text-[11px]">
          <div className="flex justify-between text-gray-400">
            <span>Check-in</span>
            <span className="text-white">
              {new Date(r.checkIn).toLocaleDateString('en-US', { month:'short', day:'numeric' })}
            </span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Check-out</span>
            <span className="text-white">
              {new Date(r.checkOut).toLocaleDateString('en-US', { month:'short', day:'numeric' })}
            </span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Duration</span>
            <span className="text-white">{nights}n</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Status</span>
            <span
              className="font-medium"
              style={{ color: BAR_COLOR[r.status].bg }}
            >
              {statusLabel[r.status]}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────
export default function TimelinePage() {
  const router = useRouter();

  const [start, setStart] = useState<Date>(() => {
    const d = dayOnly(new Date());
    d.setDate(d.getDate() - 3);
    return d;
  });

  const [tooltip, setTooltip] = useState<{ r: Reservation; x: number; y: number } | null>(null);

  const today   = dayOnly(new Date());
  const winEnd  = addDays(start, DAYS);

  // Build day array
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));

  // ─── Data ────────────────────────────────────────────────
  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.list(),
  });

  const { data: resData, isLoading } = useQuery({
    queryKey: ['timeline', start.toISOString()],
    queryFn: () =>
      reservationsApi.list({
        from: start.toISOString(),
        to: winEnd.toISOString(),
        limit: 500,
      }),
    placeholderData: (prev) => prev,
  });

  const reservations = (resData?.reservations ?? []).filter(
    (r) => r.status !== 'CANCELLED' && r.status !== 'NO_SHOW'
  );

  // Index: roomId → reservations
  const byRoom = new Map<string, Reservation[]>();
  for (const r of reservations) {
    if (!byRoom.has(r.roomId)) byRoom.set(r.roomId, []);
    byRoom.get(r.roomId)!.push(r);
  }

  // Sort rooms
  const sorted = [...rooms].sort((a, b) =>
    a.floor !== b.floor ? a.floor - b.floor : a.number.localeCompare(b.number, undefined, { numeric: true })
  );

  // Group by floor
  const byFloor = new Map<number, Room[]>();
  for (const r of sorted) {
    if (!byFloor.has(r.floor)) byFloor.set(r.floor, []);
    byFloor.get(r.floor)!.push(r);
  }
  const floors = [...byFloor.keys()].sort((a, b) => a - b);

  // Month label spans for header
  const monthSpans: { label: string; count: number }[] = [];
  for (const d of days) {
    const label = `${MONTH[d.getMonth()]} ${d.getFullYear()}`;
    if (!monthSpans.length || monthSpans[monthSpans.length - 1].label !== label) {
      monthSpans.push({ label, count: 1 });
    } else {
      monthSpans[monthSpans.length - 1].count++;
    }
  }

  // Bar geometry
  function bar(r: Reservation) {
    const ci  = dayOnly(new Date(r.checkIn));
    const co  = dayOnly(new Date(r.checkOut));
    const vs  = ci < start   ? start   : ci;
    const ve  = co > winEnd  ? winEnd  : co;
    const left  = Math.max(diffDays(start, vs) * COL_W + 3, 0);
    const rawW  = diffDays(vs, ve) * COL_W - 6;
    const width = rawW > 0 ? rawW : COL_W / 2; // min half-column for boundary reservations
    return { left, width };
  }

  // Navigation
  const rangeLabel = (() => {
    const s = days[0], e = days[days.length - 1];
    if (s.getMonth() === e.getMonth())
      return `${MONTH[s.getMonth()]} ${s.getFullYear()}`;
    return `${MONTH[s.getMonth()]} – ${MONTH[e.getMonth()]} ${e.getFullYear()}`;
  })();

  return (
    <div
      className="flex flex-col bg-white"
      style={{ height: 'calc(100vh - 48px)', marginTop: -24, marginLeft: -24, marginRight: -24, marginBottom: -24 }}
    >
      {/* ── Toolbar ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 h-12 border-b border-gray-100 flex-shrink-0 bg-white">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStart(d => addDays(d, -7))}
            className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-500"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={() => setStart(d => addDays(d, 7))}
            className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-500"
          >
            <ChevronRight size={14} />
          </button>
          <button
            onClick={() => { const d = dayOnly(new Date()); d.setDate(d.getDate() - 3); setStart(d); }}
            className="ml-1 px-3 h-7 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Today
          </button>
          <span className="ml-2 text-sm font-semibold text-gray-800">{rangeLabel}</span>
          {isLoading && (
            <div className="w-3.5 h-3.5 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin ml-2" />
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4">
          {[
            { label: 'Confirmed',   color: '#6366F1' },
            { label: 'Checked In',  color: '#10B981' },
            { label: 'Checked Out', color: '#D1D5DB' },
          ].map(({ label, color }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: color }} />
              <span className="text-xs text-gray-500">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Grid ────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Fixed label column */}
        <div
          className="flex-shrink-0 border-r border-gray-100 bg-white z-10 overflow-hidden"
          style={{ width: LABEL_W }}
        >
          {/* Header spacer */}
          <div style={{ height: HEADER_H }} className="border-b border-gray-100" />

          {/* Room labels */}
          {floors.map((floor) => (
            <div key={floor}>
              {/* Floor label — inline, not a full row */}
              <div
                className="flex items-center px-4"
                style={{ height: ROW_H }}
              >
                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                  Floor {floor}
                </span>
              </div>

              {byFloor.get(floor)!.map((room) => (
                <div
                  key={room.id}
                  className="flex items-center px-4 border-t border-gray-50"
                  style={{ height: ROW_H }}
                >
                  <span className="font-mono text-sm font-semibold text-gray-900 w-10 flex-shrink-0">
                    {room.number}
                  </span>
                  <span className="text-[11px] text-gray-400 truncate ml-1.5">
                    {room.roomType?.name ?? ''}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Scrollable date grid */}
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <div style={{ width: DAYS * COL_W }}>

            {/* Date header */}
            <div
              className="sticky top-0 z-20 bg-white border-b border-gray-100 flex"
              style={{ height: HEADER_H }}
            >
              {days.map((d, i) => {
                const isToday = d.getTime() === today.getTime();
                return (
                  <div
                    key={i}
                    className="flex-shrink-0 flex flex-col items-center justify-center"
                    style={{ width: COL_W }}
                  >
                    <span
                      className={cn(
                        'text-[10px] uppercase tracking-wide font-medium',
                        isToday ? 'text-indigo-500' : 'text-gray-400'
                      )}
                    >
                      {DAY[d.getDay()]}
                    </span>
                    <span
                      className={cn(
                        'text-sm font-semibold mt-0.5 w-7 h-7 flex items-center justify-center rounded-full',
                        isToday
                          ? 'bg-indigo-600 text-white'
                          : 'text-gray-700'
                      )}
                    >
                      {d.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Rows */}
            {floors.map((floor) => (
              <div key={floor}>
                {/* Floor spacer row */}
                <div
                  className="flex relative"
                  style={{ height: ROW_H }}
                >
                  {/* Today column highlight */}
                  {days.map((d, i) => (
                    <div
                      key={i}
                      className="flex-shrink-0 h-full"
                      style={{
                        width: COL_W,
                        background: d.getTime() === today.getTime() ? '#EEF2FF' : 'transparent',
                      }}
                    />
                  ))}
                </div>

                {byFloor.get(floor)!.map((room) => {
                  const roomRes = byRoom.get(room.id) ?? [];
                  return (
                    <div
                      key={room.id}
                      className="relative border-t border-gray-50"
                      style={{ height: ROW_H }}
                    >
                      {/* Column backgrounds (today only) */}
                      {days.map((d, i) => (
                        <div
                          key={i}
                          className="absolute top-0 bottom-0"
                          style={{
                            left: i * COL_W,
                            width: COL_W,
                            background: d.getTime() === today.getTime() ? '#EEF2FF' : 'transparent',
                          }}
                        />
                      ))}

                      {/* Reservation bars */}
                      {roomRes.map((r) => {
                        const { left, width } = bar(r);
                        if (width <= 0) return null;
                        const { bg, text } = BAR_COLOR[r.status];
                        return (
                          <button
                            key={r.id}
                            onClick={() => router.push(`/reservations/${r.id}`)}
                            onMouseMove={(e) => setTooltip({ r, x: e.clientX, y: e.clientY })}
                            onMouseLeave={() => setTooltip(null)}
                            className="absolute top-[7px] rounded-full overflow-hidden flex items-center px-2.5 transition-opacity hover:opacity-80 active:opacity-60"
                            style={{
                              left,
                              width,
                              height: ROW_H - 14,
                              background: bg,
                              color: text,
                            }}
                          >
                            <span className="text-[11px] font-medium truncate leading-none">
                              {r.guest ? `${r.guest.firstName} ${r.guest.lastName}` : '—'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Empty state */}
            {!isLoading && rooms.length === 0 && (
              <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
                No rooms found
              </div>
            )}
          </div>
        </div>
      </div>

      {tooltip && <Tooltip r={tooltip.r} x={tooltip.x} y={tooltip.y} />}
    </div>
  );
}
