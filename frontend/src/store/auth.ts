import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser, AuthHotel } from '@/types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  hotel: AuthHotel | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: AuthUser, hotel: AuthHotel) => void;
  updateHotel: (hotel: Partial<AuthHotel>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      hotel: null,
      isAuthenticated: false,

      setAuth: (token, user, hotel) =>
        set({ token, user, hotel, isAuthenticated: true }),

      updateHotel: (partial) =>
        set((state) => ({
          hotel: state.hotel ? { ...state.hotel, ...partial } : null,
        })),

      logout: () =>
        set({ token: null, user: null, hotel: null, isAuthenticated: false }),
    }),
    {
      name: 'stayo-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        hotel: state.hotel,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
