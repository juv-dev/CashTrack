import { defineStore } from 'pinia'
import type { AuthState, User } from '@/shared/types'

const ACCOUNTS: ReadonlyArray<{ id: string; name: string; password: string; role: User['role'] }> = [
  { id: '1', name: 'admin', password: 'admin123', role: 'admin' },
  { id: '2', name: 'jugaz', password: 'jugaz', role: 'user' },
  { id: '3', name: 'fiomagr', password: 'fiomagr', role: 'user' }
]

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    isAuthenticated: false
  }),

  getters: {
    currentUser: (state): User | null => state.user,
    isLoggedIn: (state): boolean => state.isAuthenticated
  },

  actions: {
    async login(username: string, password: string): Promise<boolean> {
      const account = ACCOUNTS.find(
        (candidate) => candidate.name === username && candidate.password === password
      )
      if (!account) return false

      const user: User = {
        id: account.id,
        name: account.name,
        email: `${account.name}@cashtrack.com`,
        role: account.role,
        createdAt: new Date().toISOString()
      }

      this.user = user
      this.isAuthenticated = true

      sessionStorage.setItem('auth_user', JSON.stringify(user))
      sessionStorage.setItem('auth_authenticated', 'true')

      return true
    },

    logout(): void {
      this.user = null
      this.isAuthenticated = false
      
      // Clear sessionStorage
      sessionStorage.removeItem('auth_user')
      sessionStorage.removeItem('auth_authenticated')
    },

    checkAuth(): void {
      const user = sessionStorage.getItem('auth_user')
      const isAuthenticated = sessionStorage.getItem('auth_authenticated')
      
      if (user && isAuthenticated === 'true') {
        this.user = JSON.parse(user)
        this.isAuthenticated = true
      }
    }
  }
})
