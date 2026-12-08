import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

describe('auth store', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('should start unauthenticated', () => {
    const store = useAuthStore()

    expect(store.user).toBeNull()
    expect(store.currentUser).toBeNull()
    expect(store.isLoggedIn).toBe(false)
  })

  it.each([
    ['admin', 'admin123', '1', 'admin'],
    ['jugaz', 'jugaz', '2', 'user'],
    ['fiomagr', 'fiomagr', '3', 'user']
  ])('should log in %s with valid credentials', async (name, password, id, role) => {
    const store = useAuthStore()

    const result = await store.login(name, password)

    expect(result).toBe(true)
    expect(store.isLoggedIn).toBe(true)
    expect(store.currentUser).toMatchObject({ id, name, role, email: `${name}@cashtrack.com` })
    expect(JSON.parse(sessionStorage.getItem('auth_user') as string).name).toBe(name)
    expect(sessionStorage.getItem('auth_authenticated')).toBe('true')
  })

  it('should reject a wrong password without touching state or storage', async () => {
    const store = useAuthStore()

    const result = await store.login('admin', 'wrong')

    expect(result).toBe(false)
    expect(store.isLoggedIn).toBe(false)
    expect(store.user).toBeNull()
    expect(sessionStorage.getItem('auth_user')).toBeNull()
    expect(sessionStorage.getItem('auth_authenticated')).toBeNull()
  })

  it('should reject an unknown user', async () => {
    const store = useAuthStore()

    expect(await store.login('nobody', 'admin123')).toBe(false)
    expect(store.isLoggedIn).toBe(false)
  })

  it('should clear state and storage on logout', async () => {
    const store = useAuthStore()
    await store.login('jugaz', 'jugaz')

    store.logout()

    expect(store.user).toBeNull()
    expect(store.isLoggedIn).toBe(false)
    expect(sessionStorage.getItem('auth_user')).toBeNull()
    expect(sessionStorage.getItem('auth_authenticated')).toBeNull()
  })

  it('should restore the session from sessionStorage in checkAuth', async () => {
    const first = useAuthStore()
    await first.login('fiomagr', 'fiomagr')

    setActivePinia(createPinia())
    const restored = useAuthStore()
    expect(restored.isLoggedIn).toBe(false)

    restored.checkAuth()

    expect(restored.isLoggedIn).toBe(true)
    expect(restored.user?.name).toBe('fiomagr')
  })

  it('should not authenticate in checkAuth when storage is empty or flagged false', () => {
    const store = useAuthStore()
    store.checkAuth()
    expect(store.isLoggedIn).toBe(false)

    sessionStorage.setItem('auth_user', JSON.stringify({ id: '1' }))
    sessionStorage.setItem('auth_authenticated', 'false')
    store.checkAuth()

    expect(store.isLoggedIn).toBe(false)
    expect(store.user).toBeNull()
  })
})
