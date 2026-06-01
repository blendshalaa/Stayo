'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { roomsApi, guestsApi, reservationsApi } from '@/lib/api';
import type { ReservationSource } from '@/types';
import { formatCurrency, nightCount } from '@/lib/utils';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import Link from 'next/link';

const SOURCES: ReservationSource[] = ['DIRECT', 'BOOKING_COM', 'AIRBNB', 'WALK_IN', 'PHONE'];

export default function NewReservationPage() {
  const router = useRouter();

  // Form state
  const [guestSearch, setGuestSearch] = useState('');
  const [guestId, setGuestId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [roomId, setRoomId] = useState('');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [source, setSource] = useState<ReservationSource>('DIRECT');
  const [totalAmount, setTotalAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [showGuestCreate, setShowGuestCreate] = useState(false);
  const [newGuest, setNewGuest] = useState({ firstName: '', lastName: '', email: '', phone: '' });

  // Guests search
  const { data: guestsData } = useQuery({
    queryKey: ['guests', 'search', guestSearch],
    queryFn: () => guestsApi.list({ search: guestSearch, limit: 8 }),
    enabled: guestSearch.length > 1,
  });

  // Available rooms
  const { data: availableRooms = [] } = useQuery({
    queryKey: ['rooms', 'availability', checkIn, checkOut],
    queryFn: () => roomsApi.availability(checkIn, checkOut),
    enabled: !!(checkIn && checkOut && checkIn < checkOut),
  });

  // Auto-calculate amount from selected room
  const selectedRoom = availableRooms.find((r) => r.id === roomId);
  const nights = checkIn && checkOut ? nightCount(checkIn, checkOut) : 0;

  const createGuest = useMutation({
    mutationFn: guestsApi.create,
    onSuccess: (g) => {
      setGuestId(g.id);
      setGuestName(`${g.firstName} ${g.lastName}`);
      setShowGuestCreate(false);
    },
  });

  const createReservation = useMutation({
    mutationFn: reservationsApi.create,
    onSuccess: (r) => router.push(`/reservations/${r.id}`),
    onError: (e: Error) => setError(e.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!guestId) { setError('Please select a guest'); return; }
    if (!roomId) { setError('Please select a room'); return; }
    createReservation.mutate({
      guestId,
      roomId,
      checkIn: new Date(checkIn).toISOString(),
      checkOut: new Date(checkOut).toISOString(),
      adults,
      children,
      source,
      totalAmount: parseFloat(totalAmount) || 0,
      notes: notes || undefined,
    });
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/reservations" className="text-gray-400 hover:text-gray-700 transition-colors">
          <ArrowLeft size={16} />
        </Link>
        <h1 className="text-sm font-semibold text-gray-900">New Reservation</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Guest */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Guest</h2>

          {guestId ? (
            <div className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2.5">
              <span className="text-sm font-medium text-gray-900">{guestName}</span>
              <button type="button" onClick={() => { setGuestId(''); setGuestName(''); }} className="text-xs text-gray-400 hover:text-red-500 transition-colors">Change</button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search guest by name or email…"
                  value={guestSearch}
                  onChange={(e) => setGuestSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>
              {guestsData?.guests && guestsData.guests.length > 0 && (
                <div className="border border-gray-100 rounded-lg divide-y divide-gray-50 overflow-hidden">
                  {guestsData.guests.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => { setGuestId(g.id); setGuestName(`${g.firstName} ${g.lastName}`); setGuestSearch(''); }}
                      className="w-full text-left px-3 py-2.5 hover:bg-gray-50 transition-colors text-sm"
                    >
                      <span className="font-medium text-gray-900">{g.firstName} {g.lastName}</span>
                      {g.email && <span className="ml-2 text-xs text-gray-400">{g.email}</span>}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowGuestCreate((o) => !o)}
                className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 transition-colors"
              >
                <Plus size={12} />
                Create new guest
              </button>
              {showGuestCreate && (
                <div className="border border-gray-100 rounded-xl p-4 space-y-3 bg-gray-50/50">
                  <div className="grid grid-cols-2 gap-3">
                    {(['firstName', 'lastName'] as const).map((f) => (
                      <div key={f}>
                        <label className="text-xs font-medium text-gray-600 block mb-1">{f === 'firstName' ? 'First name' : 'Last name'} *</label>
                        <input
                          value={newGuest[f]}
                          onChange={(e) => setNewGuest((g) => ({ ...g, [f]: e.target.value }))}
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(['email', 'phone'] as const).map((f) => (
                      <div key={f}>
                        <label className="text-xs font-medium text-gray-600 block mb-1 capitalize">{f}</label>
                        <input
                          value={newGuest[f]}
                          onChange={(e) => setNewGuest((g) => ({ ...g, [f]: e.target.value }))}
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => createGuest.mutate(newGuest)}
                    disabled={!newGuest.firstName || !newGuest.lastName || createGuest.isPending}
                    className="w-full py-2 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors"
                  >
                    {createGuest.isPending ? 'Creating…' : 'Create Guest'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dates */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Stay</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">Check-in *</label>
              <input type="date" required value={checkIn} onChange={(e) => setCheckIn(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">Check-out *</label>
              <input type="date" required value={checkOut} min={checkIn || undefined} onChange={(e) => setCheckOut(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">Adults</label>
              <input type="number" min={1} value={adults} onChange={(e) => setAdults(parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">Children</label>
              <input type="number" min={0} value={children} onChange={(e) => setChildren(parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
          </div>
        </div>

        {/* Room */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Room</h2>
          {!checkIn || !checkOut || checkIn >= checkOut ? (
            <p className="text-xs text-gray-400">Select check-in and check-out dates to see available rooms</p>
          ) : availableRooms.length === 0 ? (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">No rooms available for selected dates</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {availableRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    setRoomId(room.id);
                    if (nights > 0 && room.roomType?.basePrice) {
                      setTotalAmount(String(room.roomType.basePrice * nights));
                    }
                  }}
                  className={`text-left p-3 rounded-lg border text-sm transition-all ${
                    roomId === room.id
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-200 hover:border-gray-400'
                  }`}
                >
                  <span className="font-mono font-semibold">{room.number}</span>
                  <p className={`text-xs mt-0.5 ${roomId === room.id ? 'text-gray-300' : 'text-gray-500'}`}>
                    {room.roomType?.name} · Floor {room.floor}
                  </p>
                  {room.roomType?.basePrice && (
                    <p className={`text-xs mt-0.5 ${roomId === room.id ? 'text-gray-300' : 'text-gray-400'}`}>
                      {formatCurrency(room.roomType.basePrice)}/night
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Booking details */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Booking Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">Source</label>
              <select value={source} onChange={(e) => setSource(e.target.value as ReservationSource)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900">
                {SOURCES.map((s) => <option key={s} value={s}>{s.replace('_', '.')}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">Total Amount *</label>
              <input type="number" required min={0} step="0.01" value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                placeholder="0.00" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1.5">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
              placeholder="Special requests, preferences…" />
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex gap-3 pb-4">
          <Link href="/reservations"
            className="flex-1 py-2.5 text-sm text-center text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            Cancel
          </Link>
          <button type="submit" disabled={createReservation.isPending}
            className="flex-1 py-2.5 text-sm bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors">
            {createReservation.isPending ? 'Creating…' : 'Create Reservation'}
          </button>
        </div>
      </form>
    </div>
  );
}
