import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RoomStatus, ReservationStatus, InvoiceStatus, TaskStatus, TaskPriority } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount);
}

export function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatDateInput(dateStr: string) {
  return new Date(dateStr).toISOString().split('T')[0];
}

export function nightCount(checkIn: string, checkOut: string) {
  const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  return Math.round(diff / 86_400_000);
}

// ─── STATUS COLORS ───────────────────────────────────────────

export const roomStatusDot: Record<RoomStatus, string> = {
  AVAILABLE: 'bg-emerald-500',
  OCCUPIED: 'bg-blue-500',
  DIRTY: 'bg-amber-500',
  OUT_OF_ORDER: 'bg-gray-400',
};

export const roomStatusLabel: Record<RoomStatus, string> = {
  AVAILABLE: 'Available',
  OCCUPIED: 'Occupied',
  DIRTY: 'Dirty',
  OUT_OF_ORDER: 'Out of Order',
};

export const reservationStatusDot: Record<ReservationStatus, string> = {
  CONFIRMED: 'bg-blue-500',
  CHECKED_IN: 'bg-emerald-500',
  CHECKED_OUT: 'bg-gray-400',
  CANCELLED: 'bg-red-500',
  NO_SHOW: 'bg-red-400',
};

export const reservationStatusLabel: Record<ReservationStatus, string> = {
  CONFIRMED: 'Confirmed',
  CHECKED_IN: 'Checked In',
  CHECKED_OUT: 'Checked Out',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No Show',
};

export const invoiceStatusDot: Record<InvoiceStatus, string> = {
  PENDING: 'bg-amber-500',
  PAID: 'bg-emerald-500',
  PARTIALLY_PAID: 'bg-orange-500',
};

export const taskStatusDot: Record<TaskStatus, string> = {
  PENDING: 'bg-amber-500',
  IN_PROGRESS: 'bg-blue-500',
  DONE: 'bg-emerald-500',
};

export const taskPriorityLabel: Record<TaskPriority, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
};
