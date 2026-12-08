import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useMonthlyPlanning } from '@/modules/planificacion/composables/useMonthlyPlanning'
import { BudgetsAPI } from '@/modules/budget/services/api'
import { useAuthStore } from '@/stores/auth'
import { withSetup } from '../../__mocks__/withSetup'

vi.mock('@/modules/budget/services/api', () => ({
  BudgetsAPI: { getTables: vi.fn() }
}))

const api = vi.mocked(BudgetsAPI)

const user = (role: 'admin' | 'user' = 'user') => ({
  id: 'u1',
  name: 'x',
  email: 'x@x',
  role,
  createdAt: ''
})

const setup = (role?: 'admin' | 'user') => {
  const mounted = withSetup(() => {
    const store = useAuthStore()
    if (role) store.user = user(role)
    return useMonthlyPlanning()
  })
  return { ...mounted, store: useAuthStore(mounted.pinia) }
}

describe('useMonthlyPlanning', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    api.getTables.mockResolvedValue([
      { id: 't1', name: 'One', description: '', items: [{ id: 'i1', name: 'a', amount: 1000 }] }
    ] as never)
  })

  it('should split the income left after budgets between two people', async () => {
    const { result } = setup('user')

    await vi.waitFor(() => expect(result.remainingBudget.value).toBe(1000))

    expect(result.totalIncome.value).toBe(5800)
    expect(result.remainingPerPerson.value).toBe(2400)
    expect(result.creditCardDebt.value).toBe(0)
    expect(result.isAdmin.value).toBe(false)
  })

  it('should report no budget without a user', async () => {
    const { result } = setup()
    await nextTick()

    expect(result.remainingBudget.value).toBe(0)
    expect(result.remainingPerPerson.value).toBe(2900)
  })

  it('should flag admins', () => {
    expect(setup('admin').result.isAdmin.value).toBe(true)
  })

  it('should format currency with two decimals', () => {
    expect(setup('user').result.formatCurrency(12.5)).toBe('12.50')
  })

  it('should load the stored salaries of the user', () => {
    localStorage.setItem('salaries-u1', JSON.stringify([{ id: 's', name: 'Solo', amount: 1000 }]))
    const { result } = setup('user')

    expect(result.salaries.value).toEqual([{ id: 's', name: 'Solo', amount: 1000 }])
    expect(result.totalIncome.value).toBe(1000)
  })

  it('should fall back to default salaries when stored data is corrupt', () => {
    localStorage.setItem('salaries-u1', '{bad')

    expect(setup('user').result.totalIncome.value).toBe(5800)
  })

  it('should fall back to default salaries when stored data is not an array', () => {
    localStorage.setItem('salaries-u1', 'null')

    expect(setup('user').result.totalIncome.value).toBe(5800)
  })

  it('should keep an empty stored salaries array', () => {
    localStorage.setItem('salaries-u1', '[]')

    expect(setup('user').result.totalIncome.value).toBe(0)
  })

  it('should reload salaries when another user logs in and reset on logout', async () => {
    const { result, store } = setup()
    localStorage.setItem('salaries-u1', JSON.stringify([{ id: 's', name: 'Solo', amount: 10 }]))

    store.user = user()
    await nextTick()
    expect(result.totalIncome.value).toBe(10)

    store.user = null
    await nextTick()
    expect(result.totalIncome.value).toBe(5800)
  })
})
