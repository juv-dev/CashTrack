import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useDeudas } from '@/modules/deudas/composables/useDeudas'
import { useAuthStore } from '@/stores/auth'
import { withSetup } from '../../__mocks__/withSetup'

const debtInput = (amount: number, status: 'pending' | 'partial' | 'paid' = 'pending') => ({
  amount,
  totalInstallments: 6,
  paidInstallments: 0,
  dueDate: '2026-12-31',
  status,
  description: `debt ${amount}`
})

const setup = (loggedIn = true) =>
  withSetup(() => {
    if (loggedIn) {
      useAuthStore().user = { id: 'u1', name: 'x', email: 'x@x', role: 'user', createdAt: '' }
    }
    return useDeudas()
  }).result

describe('useDeudas', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should do nothing without a logged in user', () => {
    const deudas = setup(false)

    deudas.initialize()
    expect(deudas.addDebt(debtInput(10))).toBeUndefined()
    deudas.saveDebts()
    deudas.saveHistory()

    expect(deudas.debts.value).toEqual([])
    expect(localStorage.length).toBe(0)
  })

  it('should add a debt owned by the user and persist it', () => {
    const deudas = setup()

    const debt = deudas.addDebt(debtInput(100))

    expect(debt).toMatchObject({ amount: 100, userId: 'u1', status: 'pending' })
    expect(deudas.debts.value).toHaveLength(1)
    expect(JSON.parse(localStorage.getItem('credit_debts_u1') as string)).toHaveLength(1)
  })

  it('should compute totals and filter debts by status', () => {
    const deudas = setup()
    deudas.addDebt(debtInput(100))
    deudas.addDebt(debtInput(50, 'partial'))

    expect(deudas.totalDebt.value).toBe(150)
    expect(deudas.pendingDebts.value.map((d) => d.amount)).toEqual([100])
    expect(deudas.partialDebts.value.map((d) => d.amount)).toEqual([50])
  })

  it('should update the status and paid installments of a debt', () => {
    const deudas = setup()
    const debt = deudas.addDebt(debtInput(100))!

    deudas.updateDebtStatus(debt.id, 'partial', 2)

    expect(deudas.debts.value[0]).toMatchObject({ status: 'partial', paidInstallments: 2 })
    expect(deudas.history.value).toEqual([])
  })

  it('should keep the paid installments when none are given', () => {
    const deudas = setup()
    const debt = deudas.addDebt(debtInput(100))!

    deudas.updateDebtStatus(debt.id, 'partial')

    expect(deudas.debts.value[0]!.paidInstallments).toBe(0)
  })

  it('should move a paid debt to the history', () => {
    const deudas = setup()
    const debt = deudas.addDebt(debtInput(100))!

    deudas.updateDebtStatus(debt.id, 'paid')

    expect(deudas.debts.value).toEqual([])
    expect(deudas.history.value).toHaveLength(1)
    expect(deudas.totalHistoryDebt.value).toBe(100)
    expect(JSON.parse(localStorage.getItem('credit_debts_history_u1') as string)).toHaveLength(1)
    expect(JSON.parse(localStorage.getItem('credit_debts_u1') as string)).toEqual([])

    deudas.loadDebts()

    expect(deudas.debts.value).toEqual([])
  })

  it('should ignore status updates and deletions for unknown debts', () => {
    const deudas = setup()
    deudas.addDebt(debtInput(100))

    deudas.updateDebtStatus('nope', 'paid')
    deudas.deleteDebt('nope')

    expect(deudas.debts.value).toHaveLength(1)
  })

  it('should delete a debt and persist the change', () => {
    const deudas = setup()
    const debt = deudas.addDebt(debtInput(100))!

    deudas.deleteDebt(debt.id)

    expect(deudas.debts.value).toEqual([])
    expect(localStorage.getItem('credit_debts_u1')).toBe('[]')
  })

  it('should load stored debts and history on initialize', () => {
    localStorage.setItem('credit_debts_u1', JSON.stringify([{ id: 'd1', amount: 5 }]))
    localStorage.setItem('credit_debts_history_u1', JSON.stringify([{ id: 'h1', amount: 8 }]))
    const deudas = setup()

    deudas.initialize()

    expect(deudas.totalDebt.value).toBe(5)
    expect(deudas.totalHistoryDebt.value).toBe(8)
  })

  it('should start empty when nothing is stored', () => {
    const deudas = setup()

    deudas.loadDebts()
    deudas.loadHistory()

    expect(deudas.debts.value).toEqual([])
    expect(deudas.history.value).toEqual([])
  })

  it('should recover from corrupt stored data', () => {
    localStorage.setItem('credit_debts_u1', '{bad')
    localStorage.setItem('credit_debts_history_u1', '{bad')
    const error = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined)
    const deudas = setup()

    deudas.initialize()

    expect(deudas.debts.value).toEqual([])
    expect(deudas.history.value).toEqual([])
    expect(error).toHaveBeenCalledTimes(2)
  })

  it('should sync the credit card debt into the stored planning data', async () => {
    localStorage.setItem('budgetPlanning_u1', JSON.stringify({ targetSavings: 1 }))
    const deudas = setup()

    deudas.addDebt(debtInput(70))
    deudas.addDebt(debtInput(30))
    await nextTick()

    expect(JSON.parse(localStorage.getItem('budgetPlanning_u1') as string)).toEqual({
      targetSavings: 1,
      creditCardDebt: 100
    })
  })

  it('should leave corrupt planning data alone', () => {
    localStorage.setItem('budgetPlanning_u1', '{bad')
    const error = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined)
    const deudas = setup()

    deudas.updatePlanningDebt()

    expect(localStorage.getItem('budgetPlanning_u1')).toBe('{bad')
    expect(error).toHaveBeenCalledOnce()
  })
})
