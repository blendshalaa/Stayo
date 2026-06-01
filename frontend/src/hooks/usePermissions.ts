import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';

// ─── Permission matrix ────────────────────────────────────────
// Every meaningful action in the app is declared here with which
// roles are allowed to perform it. This is the single source of
// truth — backend endpoints enforce the same rules server-side.

export interface Permissions {
  // Reservations
  canCreateReservation: boolean;
  canEditReservation: boolean;
  canCancelReservation: boolean;   // FRONT_DESK cannot cancel
  canDeleteReservation: boolean;   // ADMIN only

  // Guests
  canCreateGuest: boolean;
  canEditGuest: boolean;
  canDeleteGuest: boolean;         // ADMIN + MANAGER only

  // Rooms
  canUpdateRoomStatus: boolean;
  canEditRoomType: boolean;        // ADMIN + MANAGER only

  // Folio / Invoice
  canAddFolioCharge: boolean;
  canRecordPayment: boolean;

  // Housekeeping
  canCreateHousekeepingTask: boolean;
  canAssignHousekeepingTask: boolean;

  // Staff
  canManageStaff: boolean;         // ADMIN only

  // Analytics
  canViewAnalytics: boolean;       // ADMIN + MANAGER only

  // Role helpers
  role: UserRole;
  isAdmin: boolean;
  isManager: boolean;
  isFrontDesk: boolean;
  isHousekeeping: boolean;
}

const MATRIX: Record<UserRole, Omit<Permissions, 'role' | 'isAdmin' | 'isManager' | 'isFrontDesk' | 'isHousekeeping'>> = {
  ADMIN: {
    canCreateReservation:      true,
    canEditReservation:        true,
    canCancelReservation:      true,
    canDeleteReservation:      true,
    canCreateGuest:            true,
    canEditGuest:              true,
    canDeleteGuest:            true,
    canUpdateRoomStatus:       true,
    canEditRoomType:           true,
    canAddFolioCharge:         true,
    canRecordPayment:          true,
    canCreateHousekeepingTask: true,
    canAssignHousekeepingTask: true,
    canManageStaff:            true,
    canViewAnalytics:          true,
  },
  MANAGER: {
    canCreateReservation:      true,
    canEditReservation:        true,
    canCancelReservation:      true,
    canDeleteReservation:      false,
    canCreateGuest:            true,
    canEditGuest:              true,
    canDeleteGuest:            true,
    canUpdateRoomStatus:       true,
    canEditRoomType:           true,
    canAddFolioCharge:         true,
    canRecordPayment:          true,
    canCreateHousekeepingTask: true,
    canAssignHousekeepingTask: true,
    canManageStaff:            false,
    canViewAnalytics:          true,
  },
  FRONT_DESK: {
    canCreateReservation:      true,
    canEditReservation:        true,
    canCancelReservation:      false,  // Must escalate to manager
    canDeleteReservation:      false,
    canCreateGuest:            true,
    canEditGuest:              true,
    canDeleteGuest:            false,
    canUpdateRoomStatus:       true,
    canEditRoomType:           false,
    canAddFolioCharge:         true,
    canRecordPayment:          true,
    canCreateHousekeepingTask: true,
    canAssignHousekeepingTask: false,
    canManageStaff:            false,
    canViewAnalytics:          false,
  },
  HOUSEKEEPING: {
    canCreateReservation:      false,
    canEditReservation:        false,
    canCancelReservation:      false,
    canDeleteReservation:      false,
    canCreateGuest:            false,
    canEditGuest:              false,
    canDeleteGuest:            false,
    canUpdateRoomStatus:       true,
    canEditRoomType:           false,
    canAddFolioCharge:         false,
    canRecordPayment:          false,
    canCreateHousekeepingTask: false,
    canAssignHousekeepingTask: false,
    canManageStaff:            false,
    canViewAnalytics:          false,
  },
};

export function usePermissions(): Permissions {
  const { user } = useAuthStore();
  const role = (user?.role as UserRole) ?? 'FRONT_DESK';
  return {
    ...MATRIX[role],
    role,
    isAdmin:       role === 'ADMIN',
    isManager:     role === 'MANAGER',
    isFrontDesk:   role === 'FRONT_DESK',
    isHousekeeping: role === 'HOUSEKEEPING',
  };
}
