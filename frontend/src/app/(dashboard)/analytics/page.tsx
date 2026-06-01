'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { TrendingUp, DollarSign, BedDouble, CalendarDays, BarChart2, Percent } from 'lucide-react';

// ─── Period options ───────────────────────────────────────────
const PERIODS = [
  { label: '7 days',  value: 7  },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
];

// ─── KPI Card ─────────────────────────────────────────────────
function KpiCard({
  label, value, sub, icon: Icon, accent,
}: {
  label: string; value: string; sub?: string; icon: React.ElementType; accent: string;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-400">{label}</p>
          <p className="text-2xl font-semibold text-gray-900 mt-1 tabular-nums tracking-tight">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${accent}`}>
          <Icon size={15} className="text-white" />
        </div>
      </div>
    </div>
  );
}

// ─── Tooltip for charts ───────────────────────────────────────
function ChartTooltip({ x, y, label, value }: { x: number; y: number; label: string; value: string }) {
  return (
    <g>
      <rect x={x - 40} y={y - 30} width={80} height={22} rx={4} fill="#111827" />
      <text x={x} y={y - 15} textAnchor="middle" fill="white" fontSize="10" fontWeight="600">{value}</text>
      <text x={x} y={y + 2}  textAnchor="middle" fill="#9CA3AF" fontSize="9">{label}</text>
    </g>
  );
}

// ─── Area chart (occupancy %) ─────────────────────────────────
function OccupancyChart({ data }: { data: { date: string; rate: number }[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) return <div className="h-36 flex items-center justify-center text-xs text-gray-300">No data</div>;

  const W = 600; const H = 100; const PAD = 4;

  const pts = data.map((d, i) => ({
    x: PAD + (i / Math.max(data.length - 1, 1)) * (W - PAD * 2),
    y: H - PAD - (d.rate / 100) * (H - PAD * 2),
    d,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${H} L${pts[0].x.toFixed(1)},${H} Z`;

  // X-axis labels (show ~6 evenly spaced)
  const step = Math.ceil(data.length / 6);
  const xLabels = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);

  return (
    <svg
      viewBox={`0 0 ${W} ${H + 18}`}
      className="w-full"
      style={{ height: 118 }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <defs>
        <linearGradient id="occ-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#6366F1" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Y-axis guide lines */}
      {[0, 25, 50, 75, 100].map(pct => {
        const y = H - PAD - (pct / 100) * (H - PAD * 2);
        return (
          <g key={pct}>
            <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#F3F4F6" strokeWidth="1" />
            <text x={PAD} y={y - 2} fill="#D1D5DB" fontSize="8">{pct}%</text>
          </g>
        );
      })}

      {/* Area + line */}
      <path d={areaPath} fill="url(#occ-grad)" />
      <path d={linePath} fill="none" stroke="#6366F1" strokeWidth="1.5" strokeLinejoin="round" />

      {/* Hover areas */}
      {pts.map((p, i) => (
        <rect
          key={i}
          x={i === 0 ? 0 : (pts[i - 1].x + p.x) / 2}
          y={0}
          width={i === pts.length - 1 ? W : (p.x + pts[Math.min(i + 1, pts.length - 1)].x) / 2 - (i === 0 ? 0 : (pts[i - 1].x + p.x) / 2)}
          height={H}
          fill="transparent"
          onMouseEnter={() => setHoverIdx(i)}
        />
      ))}

      {/* Hover dot + tooltip */}
      {hoverIdx !== null && pts[hoverIdx] && (
        <>
          <circle cx={pts[hoverIdx].x} cy={pts[hoverIdx].y} r={3.5} fill="#6366F1" />
          <ChartTooltip
            x={pts[hoverIdx].x}
            y={pts[hoverIdx].y}
            label={pts[hoverIdx].d.date.slice(5)}
            value={`${pts[hoverIdx].d.rate}%`}
          />
        </>
      )}

      {/* X axis labels */}
      {xLabels.map((p, i) => (
        <text key={i} x={p.x} y={H + 14} textAnchor="middle" fill="#9CA3AF" fontSize="8">
          {p.d.date.slice(5)}
        </text>
      ))}
    </svg>
  );
}

// ─── Bar chart (revenue) ──────────────────────────────────────
function RevenueChart({ data }: { data: { date: string; revenue: number }[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) return <div className="h-36 flex items-center justify-center text-xs text-gray-300">No data</div>;

  const W = 600; const H = 100; const PAD = 4;
  const max = Math.max(...data.map(d => d.revenue), 1);
  const barW = Math.max((W - PAD * 2) / data.length - 2, 1);

  const step = Math.ceil(data.length / 6);

  return (
    <svg
      viewBox={`0 0 ${W} ${H + 18}`}
      className="w-full"
      style={{ height: 118 }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      {/* Y-axis guides */}
      {[0, 0.5, 1].map(pct => {
        const y = H - PAD - pct * (H - PAD * 2);
        return (
          <line key={pct} x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#F3F4F6" strokeWidth="1" />
        );
      })}

      {/* Bars */}
      {data.map((d, i) => {
        const x = PAD + i * ((W - PAD * 2) / data.length) + 1;
        const barH = (d.revenue / max) * (H - PAD * 2);
        const y = H - PAD - barH;
        return (
          <g key={i} onMouseEnter={() => setHoverIdx(i)}>
            <rect
              x={x} y={y} width={barW} height={barH}
              rx={2}
              fill={hoverIdx === i ? '#4F46E5' : '#6366F1'}
              opacity={d.revenue === 0 ? 0.15 : 0.75}
              className="transition-colors"
            />
          </g>
        );
      })}

      {/* Tooltip */}
      {hoverIdx !== null && data[hoverIdx] && (() => {
        const i = hoverIdx;
        const x = PAD + i * ((W - PAD * 2) / data.length) + barW / 2 + 1;
        const barH = (data[i].revenue / max) * (H - PAD * 2);
        const y = H - PAD - barH;
        return (
          <ChartTooltip
            x={Math.min(Math.max(x, 44), W - 44)}
            y={Math.max(y - 2, 34)}
            label={data[i].date.slice(5)}
            value={data[i].revenue > 0 ? `$${data[i].revenue.toLocaleString()}` : '$0'}
          />
        );
      })()}

      {/* X axis labels */}
      {data.map((d, i) => {
        if (i % step !== 0 && i !== data.length - 1) return null;
        const x = PAD + i * ((W - PAD * 2) / data.length) + barW / 2 + 1;
        return (
          <text key={i} x={x} y={H + 14} textAnchor="middle" fill="#9CA3AF" fontSize="8">
            {d.date.slice(5)}
          </text>
        );
      })}
    </svg>
  );
}

// ─── Room type bar (horizontal) ───────────────────────────────
function RoomTypeBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex-1 bg-gray-50 rounded-full h-1.5 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [days, setDays] = useState(30);

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', days],
    queryFn: () => dashboardApi.getAnalytics(days),
    staleTime: 60_000,
  });

  const kpis = data?.kpis;
  const maxRevByType = Math.max(...(data?.byRoomType ?? []).map(t => t.revenue), 1);
  const TYPE_COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-blue-500', 'bg-amber-500', 'bg-pink-500'];

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header + period selector */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-gray-900">Analytics</h1>
          <p className="text-xs text-gray-400 mt-0.5">Revenue and occupancy performance</p>
        </div>
        <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-lg p-1">
          {PERIODS.map(p => (
            <button
              key={p.value}
              onClick={() => setDays(p.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                days === p.value ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && !data ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
            <KpiCard label="Total Revenue"    value={formatCurrency(kpis?.totalRevenue ?? 0)} icon={DollarSign}   accent="bg-emerald-500" />
            <KpiCard label="ADR"              value={formatCurrency(kpis?.adr ?? 0)}          icon={TrendingUp}   accent="bg-indigo-500" sub="avg daily rate" />
            <KpiCard label="RevPAR"           value={formatCurrency(kpis?.revpar ?? 0)}       icon={BarChart2}    accent="bg-blue-500"   sub="per avail. room" />
            <KpiCard label="Avg Occupancy"    value={`${kpis?.avgOccupancy ?? 0}%`}           icon={Percent}      accent="bg-violet-500" />
            <KpiCard label="Room Nights Sold" value={String(kpis?.totalNights ?? 0)}          icon={BedDouble}    accent="bg-amber-500" />
            <KpiCard label="Reservations"     value={String(kpis?.totalReservations ?? 0)}    icon={CalendarDays} accent="bg-rose-500" />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-2 gap-4">
            {/* Occupancy */}
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Occupancy Rate</h2>
                  <p className="text-xs text-gray-400 mt-0.5">% of rooms occupied per night</p>
                </div>
                <span className="text-xl font-semibold text-indigo-600 tabular-nums">
                  {kpis?.avgOccupancy ?? 0}%
                </span>
              </div>
              <OccupancyChart data={data?.dailyOccupancy ?? []} />
            </div>

            {/* Revenue */}
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Revenue</h2>
                  <p className="text-xs text-gray-400 mt-0.5">by check-in date</p>
                </div>
                <span className="text-xl font-semibold text-emerald-600 tabular-nums">
                  {formatCurrency(kpis?.totalRevenue ?? 0)}
                </span>
              </div>
              <RevenueChart data={data?.dailyRevenue ?? []} />
            </div>
          </div>

          {/* Room type breakdown */}
          {(data?.byRoomType?.length ?? 0) > 0 && (
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Revenue by Room Type</h2>
              <div className="space-y-3">
                {data!.byRoomType.map((t, i) => (
                  <div key={t.name}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${TYPE_COLORS[i % TYPE_COLORS.length]}`} />
                        <span className="text-sm font-medium text-gray-800">{t.name}</span>
                        <span className="text-xs text-gray-400">{t.count} res · {t.nights}n</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-gray-400">ADR {formatCurrency(t.avgRate)}</span>
                        <span className="text-sm font-semibold text-gray-900 tabular-nums font-mono w-20 text-right">
                          {formatCurrency(t.revenue)}
                        </span>
                      </div>
                    </div>
                    <RoomTypeBar value={t.revenue} max={maxRevByType} color={TYPE_COLORS[i % TYPE_COLORS.length]} />
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between">
                <span className="text-xs font-medium text-gray-400">Total</span>
                <span className="text-sm font-semibold text-gray-900 font-mono">
                  {formatCurrency(kpis?.totalRevenue ?? 0)}
                </span>
              </div>
            </div>
          )}

          {/* Empty state */}
          {(data?.byRoomType?.length ?? 0) === 0 && !isLoading && (
            <div className="bg-white border border-gray-100 rounded-xl flex items-center justify-center py-16 text-gray-300">
              <div className="text-center">
                <BarChart2 size={32} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No reservation data for this period</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
