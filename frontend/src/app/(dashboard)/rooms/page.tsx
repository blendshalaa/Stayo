'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roomsApi } from '@/lib/api';
import type { RoomStatus } from '@/types';
import { roomStatusDot, roomStatusLabel, cn } from '@/lib/utils';
import { RotateCw } from 'lucide-react';

const ALL_STATUSES: (RoomStatus | 'ALL')[] = ['ALL', 'AVAILABLE', 'OCCUPIED', 'DIRTY', 'OUT_OF_ORDER'];

const STATUS_BG: Record<RoomStatus, string> = {
  AVAILABLE: 'bg-emerald-50 border-emerald-100',
  OCCUPIED:  'bg-blue-50 border-blue-100',
  DIRTY:     'bg-amber-50 border-amber-100',
  OUT_OF_ORDER: 'bg-gray-50 border-gray-200',
};

export default function RoomsPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<RoomStatus | 'ALL'>('ALL');
  const [changingRoom, setChangingRoom] = useState<string | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<RoomStatus>('AVAILABLE');
  const [notes, setNotes] = useState('');

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['rooms', filter],
    queryFn: () => roomsApi.list(filter !== 'ALL' ? { status: filter } : undefined),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: RoomStatus; notes?: string }) =>
      roomsApi.updateStatus(id, status, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rooms'] });
      setChangingRoom(null);
      setSelectedRoom(null);
      setNotes('');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-5">
      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-lg p-1 w-fit">
        {ALL_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              filter === s
                ? 'bg-gray-900 text-white'
                : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
            )}
          >
            {s === 'ALL' ? 'All Rooms' : roomStatusLabel[s]}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {rooms.map((room) => (
          <div
            key={room.id}
            className={cn(
              'border rounded-xl p-3 space-y-2 cursor-pointer hover:shadow-sm transition-all',
              STATUS_BG[room.status]
            )}
            onClick={() => {
              setSelectedRoom(room.id);
              setNewStatus(room.status);
              setChangingRoom(room.id);
            }}
          >
            <div className="flex items-start justify-between">
              <span className="font-mono text-base font-semibold text-gray-900">
                {room.number}
              </span>
              <span className={`w-2 h-2 rounded-full mt-1 ${roomStatusDot[room.status]}`} />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 leading-tight">
                {room.roomType?.name ?? '—'}
              </p>
              <p className="text-[11px] text-gray-400">Floor {room.floor}</p>
            </div>
            {room.activeReservation && (
              <p className="text-[10px] text-blue-600 font-medium truncate">
                {room.activeReservation.guest?.firstName} {room.activeReservation.guest?.lastName}
              </p>
            )}
          </div>
        ))}
      </div>

      {rooms.length === 0 && (
        <p className="text-center py-12 text-sm text-gray-400">No rooms found</p>
      )}

      {/* Status change modal */}
      {changingRoom && selectedRoom && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-50"
          onClick={() => setChangingRoom(null)}
        >
          <div
            className="bg-white rounded-xl border border-gray-200 shadow-xl p-5 w-full max-w-xs mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Update Room Status</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as RoomStatus)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  {(['AVAILABLE', 'DIRTY', 'OUT_OF_ORDER'] as RoomStatus[]).map((s) => (
                    <option key={s} value={s}>{roomStatusLabel[s]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1.5">Notes (optional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
                  placeholder="Maintenance notes…"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setChangingRoom(null)}
                  className="flex-1 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() =>
                    updateStatus.mutate({ id: selectedRoom, status: newStatus, notes })
                  }
                  disabled={updateStatus.isPending}
                  className="flex-1 py-2 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                >
                  {updateStatus.isPending && <RotateCw size={12} className="animate-spin" />}
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
