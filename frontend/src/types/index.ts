// ─── ENUMS ──────────────────────────────────────────────────

export type UserRole = 'ADMIN' | 'MANAGER' | 'FRONT_DESK' | 'HOUSEKEEPING';
export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'OUT_OF_ORDER';
export type ReservationStatus = 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
export type ReservationSource = 'DIRECT' | 'BOOKING_COM' | 'AIRBNB' | 'WALK_IN' | 'PHONE';
export type FolioItemType = 'ROOM' | 'FOOD' | 'BEVERAGE' | 'SERVICE' | 'OTHER';
export type InvoiceStatus = 'PENDING' | 'PAID' | 'PARTIALLY_PAID';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH';

// ─── CORE ENTITIES ──────────────────────────────────────────

export interface Hotel {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  timezone: string;
  currency: string;
  createdAt: string;
}

export interface User {
  id: string;
  hotelId: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  hotel?: Hotel;
}

export interface RoomType {
  id: string;
  hotelId: string;
  name: string;
  description?: string;
  basePrice: number;
  maxOccupancy: number;
  amenities: string[];
}

export interface Room {
  id: string;
  hotelId: string;
  roomTypeId: string;
  number: string;
  floor: number;
  status: RoomStatus;
  notes?: string;
  roomType?: RoomType;
  activeReservation?: ActiveReservation | null;
  reservations?: Reservation[];
  housekeepingTasks?: HousekeepingTask[];
}

export interface ActiveReservation {
  id: string;
  status: ReservationStatus;
  checkIn: string;
  checkOut: string;
  guest?: { id: string; firstName: string; lastName: string };
}

export interface Guest {
  id: string;
  hotelId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  nationality?: string;
  idNumber?: string;
  createdAt: string;
  reservations?: Reservation[];
  stats?: { totalStays: number; totalSpent: number };
}

export interface Reservation {
  id: string;
  hotelId: string;
  guestId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  adults: number;
  children: number;
  source: ReservationSource;
  totalAmount: number;
  notes?: string;
  createdAt: string;
  guest?: Pick<Guest, 'id' | 'firstName' | 'lastName' | 'email'>;
  room?: Pick<Room, 'id' | 'number' | 'floor'> & { roomType?: Pick<RoomType, 'name'> };
  folioItems?: FolioItem[];
  invoice?: Invoice;
}

export interface FolioItem {
  id: string;
  reservationId: string;
  description: string;
  amount: number;
  type: FolioItemType;
  createdAt: string;
}

export interface Invoice {
  id: string;
  reservationId: string;
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  issuedAt: string;
  paidAt?: string;
}

export interface HousekeepingTask {
  id: string;
  hotelId: string;
  roomId: string;
  assignedTo?: string;
  status: TaskStatus;
  priority: TaskPriority;
  notes?: string;
  scheduledAt: string;
  completedAt?: string;
  room?: Pick<Room, 'id' | 'number' | 'floor' | 'status'>;
  assignee?: Pick<User, 'id' | 'name'>;
}

// ─── API RESPONSE SHAPES ────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  overview: {
    totalRooms: number;
    occupiedRooms: number;
    availableRooms: number;
    dirtyRooms: number;
    outOfOrder: number;
    occupancyRate: string;
  };
  today: {
    arrivals: number;
    departures: number;
    revenue: number;
  };
  recentReservations: Reservation[];
}

// ─── AUTH ────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthHotel {
  id: string;
  name: string;
  currency?: string;
  timezone?: string;
  city?: string;
  country?: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
  hotel: AuthHotel;
}

// ─── FORM PAYLOADS ──────────────────────────────────────────

export interface CreateReservationPayload {
  guestId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
  source?: ReservationSource;
  totalAmount: number;
  notes?: string;
}

export interface CreateGuestPayload {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  nationality?: string;
  idNumber?: string;
}

export interface CreateFolioItemPayload {
  description: string;
  amount: number;
  type?: FolioItemType;
}

export interface CreateHousekeepingTaskPayload {
  roomId: string;
  assignedTo?: string;
  priority?: TaskPriority;
  notes?: string;
  scheduledAt?: string;
}
