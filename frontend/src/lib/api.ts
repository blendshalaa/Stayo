import { useAuthStore } from '@/store/auth';
import type {
  ApiResponse,
  PaginatedResponse,
  DashboardStats,
  Room,
  RoomStatus,
  Guest,
  Reservation,
  ReservationStatus,
  ReservationSource,
  FolioItem,
  Invoice,
  HousekeepingTask,
  TaskStatus,
  LoginResponse,
  CreateReservationPayload,
  CreateGuestPayload,
  CreateFolioItemPayload,
  CreateHousekeepingTaskPayload,
} from '@/types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

// ─── FETCH WRAPPER ───────────────────────────────────────────

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = useAuthStore.getState().token;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    useAuthStore.getState().logout();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  const body: ApiResponse<T> = await res.json();

  if (!res.ok || !body.success) {
    throw new ApiError(res.status, body.error || 'Request failed');
  }

  return body.data;
}

// ─── AUTH ────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ id: string; name: string; email: string; role: string; hotel: { id: string; name: string; city: string; country: string; timezone: string; currency: string } }>('/auth/me'),

  register: (payload: {
    hotelName: string;
    address: string;
    city: string;
    country: string;
    timezone?: string;
    currency?: string;
    userName: string;
    email: string;
    password: string;
  }) => request<LoginResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
};

// ─── DASHBOARD ───────────────────────────────────────────────

export const dashboardApi = {
  getStats: () => request<DashboardStats>('/dashboard/stats'),
  getToday: () =>
    request<{
      arrivals: Reservation[];
      departures: Reservation[];
      stats: { inHouse: number; arrivalsCount: number; departuresCount: number; available: number; dirty: number };
    }>('/dashboard/today'),
  getAnalytics: (days: number) =>
    request<{
      period: { days: number; from: string; to: string };
      kpis: { totalRevenue: number; adr: number; revpar: number; avgOccupancy: number; totalNights: number; totalReservations: number };
      dailyOccupancy: { date: string; occupied: number; total: number; rate: number }[];
      dailyRevenue: { date: string; revenue: number }[];
      byRoomType: { name: string; revenue: number; nights: number; count: number; avgRate: number }[];
    }>(`/dashboard/analytics?days=${days}`),
  search: (q: string) =>
    request<{
      rooms: (Room & { roomType?: { name: string } })[];
      guests: Guest[];
      reservations: (Reservation & { guest?: { firstName: string; lastName: string }; room?: { number: string } })[];
    }>(`/dashboard/search?q=${encodeURIComponent(q)}`),
};

// ─── ROOMS ───────────────────────────────────────────────────

export const roomsApi = {
  list: (params?: { status?: RoomStatus; floor?: number; roomTypeId?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.floor !== undefined) q.set('floor', String(params.floor));
    if (params?.roomTypeId) q.set('roomTypeId', params.roomTypeId);
    const qs = q.toString();
    return request<Room[]>(`/rooms${qs ? `?${qs}` : ''}`);
  },

  availability: (checkIn: string, checkOut: string) =>
    request<Room[]>(`/rooms/availability?checkIn=${checkIn}&checkOut=${checkOut}`),

  get: (id: string) => request<Room>(`/rooms/${id}`),

  updateStatus: (id: string, status: RoomStatus, notes?: string) =>
    request<Room>(`/rooms/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    }),
};

// ─── RESERVATIONS ────────────────────────────────────────────

export const reservationsApi = {
  list: (params?: {
    status?: ReservationStatus;
    source?: ReservationSource;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.source) q.set('source', params.source);
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{ reservations: Reservation[]; pagination: PaginatedResponse<Reservation>['pagination'] }>(`/reservations${qs ? `?${qs}` : ''}`);
  },

  get: (id: string) => request<Reservation>(`/reservations/${id}`),

  create: (payload: CreateReservationPayload) =>
    request<Reservation>('/reservations', { method: 'POST', body: JSON.stringify(payload) }),

  update: (id: string, payload: Partial<CreateReservationPayload & { status?: ReservationStatus }>) =>
    request<Reservation>(`/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  checkIn: (id: string) =>
    request<Reservation>(`/reservations/${id}/check-in`, { method: 'POST' }),

  checkOut: (id: string) =>
    request<Reservation & { invoice: Invoice }>(`/reservations/${id}/check-out`, { method: 'POST' }),

  cancel: (id: string) =>
    request<Reservation>(`/reservations/${id}`, { method: 'DELETE' }),
};

// ─── GUESTS ──────────────────────────────────────────────────

export const guestsApi = {
  list: (params?: { search?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{ guests: Guest[]; pagination: PaginatedResponse<Guest>['pagination'] }>(`/guests${qs ? `?${qs}` : ''}`);
  },

  get: (id: string) => request<Guest & { stats: { totalStays: number; totalSpent: number } }>(`/guests/${id}`),

  create: (payload: CreateGuestPayload) =>
    request<Guest>('/guests', { method: 'POST', body: JSON.stringify(payload) }),
};

// ─── FOLIO ───────────────────────────────────────────────────

export const folioApi = {
  get: (reservationId: string) =>
    request<{ reservationId: string; baseAmount: number; chargesTotal: number; grandTotal: number; items: FolioItem[] }>(`/reservations/${reservationId}/folio`),

  addItem: (reservationId: string, payload: CreateFolioItemPayload) =>
    request<FolioItem>(`/reservations/${reservationId}/folio`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteItem: (reservationId: string, itemId: string) =>
    request<{ message: string }>(`/reservations/${reservationId}/folio/${itemId}`, { method: 'DELETE' }),
};

// ─── INVOICES ────────────────────────────────────────────────

export const invoicesApi = {
  get: (id: string) => request<Invoice>(`/invoices/${id}`),

  pay: (id: string, amount: number) =>
    request<Invoice>(`/invoices/${id}/pay`, {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    }),
};

// ─── HOUSEKEEPING ────────────────────────────────────────────

export const housekeepingApi = {
  list: (params?: { status?: TaskStatus; roomId?: string; date?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.roomId) q.set('roomId', params.roomId);
    if (params?.date) q.set('date', params.date);
    const qs = q.toString();
    return request<HousekeepingTask[]>(`/housekeeping${qs ? `?${qs}` : ''}`);
  },

  create: (payload: CreateHousekeepingTaskPayload) =>
    request<HousekeepingTask>('/housekeeping', { method: 'POST', body: JSON.stringify(payload) }),

  updateStatus: (id: string, status: TaskStatus, assignedTo?: string, notes?: string) =>
    request<HousekeepingTask>(`/housekeeping/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(assignedTo && { assignedTo }), ...(notes && { notes }) }),
    }),
};

// ─── STAFF ──────────────────────────────────────────────────
export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  taskCount: number;
}

export const staffApi = {
  list: () => request<StaffMember[]>('/staff'),

  create: (data: { name: string; email: string; password: string; role?: UserRole }) =>
    request<StaffMember>('/staff', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: { name?: string; role?: UserRole }) =>
    request<StaffMember>(`/staff/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  resetPassword: (id: string, password: string) =>
    request<{ message: string }>(`/staff/${id}/password`, { method: 'PATCH', body: JSON.stringify({ password }) }),

  remove: (id: string) =>
    request<{ message: string }>(`/staff/${id}`, { method: 'DELETE' }),
};
