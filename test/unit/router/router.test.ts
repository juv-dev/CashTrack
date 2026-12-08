import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

const stub = { default: { render: () => null } }

vi.mock('@/modules/auth/views/LoginView.vue', () => stub)
vi.mock('@/shared/components/layout/AppLayout.vue', () => stub)
vi.mock('@/modules/dashboard/views/DashboardView.vue', () => stub)
vi.mock('@/modules/dashboard/views/IngresosView.vue', () => stub)
vi.mock('@/modules/dashboard/views/EgresosView.vue', () => stub)
vi.mock('@/modules/budget/views/BudgetsView.vue', () => stub)
vi.mock('@/modules/budget/views/BudgetCategoryView.vue', () => stub)
vi.mock('@/modules/deudas/views/DeudasView.vue', () => stub)
vi.mock('@/modules/deudas/views/HistorialView.vue', () => stub)
vi.mock('@/modules/planificacion/views/PlanificacionView.vue', () => stub)

const signIn = (role: 'admin' | 'user') => {
  const store = useAuthStore()
  store.user = { id: '1', name: 'x', email: 'x@x', role, createdAt: '' }
  store.isAuthenticated = true
}

const go = async (path: string) => {
  await router.push(path)
  await router.isReady()
  return router.currentRoute.value
}

describe('router guard', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    await router.replace('/login').catch(() => undefined)
    useAuthStore().logout()
  })

  it('should send anonymous visitors of protected routes to the login', async () => {
    expect((await go('/budgets')).fullPath).toBe('/login')
    expect((await go('/dashboard')).fullPath).toBe('/login')
  })

  it('should let anonymous visitors open the login', async () => {
    expect((await go('/login')).name).toBe('login')
  })

  it('should redirect authenticated users away from the login', async () => {
    signIn('user')
    await go('/budgets')

    expect((await go('/login')).fullPath).toBe('/dashboard')
  })

  it('should redirect the root to the dashboard', async () => {
    signIn('user')

    expect((await go('/')).name).toBe('dashboard')
  })

  it('should open protected routes for authenticated users', async () => {
    signIn('user')

    expect((await go('/budgets')).name).toBe('budgets')
    expect((await go('/budgets/comida')).params.categoryId).toBe('comida')
    expect((await go('/planificacion')).name).toBe('planificacion')
    expect((await go('/dashboard/ingresos')).name).toBe('ingresos')
    expect((await go('/dashboard/egresos')).name).toBe('egresos')
  })

  it('should let regular users open the debts pages', async () => {
    signIn('user')

    expect((await go('/deudas')).name).toBe('deudas')
    expect((await go('/deudas/historial')).name).toBe('deudas-historial')
  })

  it('should keep admins out of the user only debts pages', async () => {
    signIn('admin')

    expect((await go('/deudas')).fullPath).toBe('/dashboard')
    expect((await go('/deudas/historial')).fullPath).toBe('/dashboard')
  })
})
