import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useBudgets } from '@/modules/budget/composables/useBudgets'
import { BudgetsAPI } from '@/modules/budget/services/api'
import { withSetup } from '../../__mocks__/withSetup'

vi.mock('@/modules/budget/services/api', () => ({
  BudgetsAPI: {
    getTables: vi.fn(),
    addTable: vi.fn(),
    deleteTable: vi.fn(),
    updateTable: vi.fn(),
    addItem: vi.fn(),
    updateItem: vi.fn(),
    deleteItem: vi.fn()
  }
}))

const api = vi.mocked(BudgetsAPI)

const tables = [
  { id: 't1', name: 'One', description: '', items: [{ id: 'i1', name: 'a', amount: 10 }, { id: 'i2', name: 'b', amount: 2.5 }] },
  { id: 't2', name: 'Two', description: '', items: [{ id: 'i3', name: 'c', amount: 7 }] }
]

const login = () => {
  const store = useAuthStore()
  store.user = { id: 'u1', name: 'x', email: 'x@x', role: 'user', createdAt: '' }
  store.isAuthenticated = true
}

const setup = (authenticated: boolean) => {
  const mounted = withSetup(() => {
    if (authenticated) login()
    return useBudgets()
  })
  return mounted
}

describe('useBudgets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getTables.mockResolvedValue(tables as never)
    api.addTable.mockResolvedValue(tables as never)
    api.deleteTable.mockResolvedValue(tables as never)
    api.updateTable.mockResolvedValue(tables as never)
    api.addItem.mockResolvedValue(tables as never)
    api.updateItem.mockResolvedValue(tables as never)
    api.deleteItem.mockResolvedValue(tables as never)
  })

  it('should not query without a logged in user', async () => {
    const { result } = setup(false)
    await nextTick()

    expect(api.getTables).not.toHaveBeenCalled()
    expect(result.tables.value).toEqual([])
    expect(result.grandTotal.value).toBe(0)
  })

  it('should load the tables of the current user and total them', async () => {
    const { result } = setup(true)

    await vi.waitFor(() => expect(result.tables.value).toHaveLength(2))

    expect(api.getTables).toHaveBeenCalledWith('u1')
    expect(result.grandTotal.value).toBe(19.5)
  })

  it('should ignore malformed tables and items in the grand total', async () => {
    api.getTables.mockResolvedValue([
      null,
      { id: 'x', items: null },
      { id: 'y', items: [null, { amount: 4 }, {}] }
    ] as never)
    const { result } = setup(true)

    await vi.waitFor(() => expect(result.tables.value).toHaveLength(3))

    expect(result.grandTotal.value).toBe(4)
  })

  it('should expose a table by id', async () => {
    const { result } = withSetup(() => {
      login()
      const budgets = useBudgets()
      return {
        budgets,
        found: budgets.getTableById('t2'),
        missing: budgets.getTableById('nope')
      }
    })
    const { found, missing } = result

    await vi.waitFor(() => expect(found.data.value).toMatchObject({ id: 't2', name: 'Two' }))
    await vi.waitFor(() => expect(missing.isSuccess.value).toBe(true))
    expect(missing.data.value).toBeNull()
  })

  it('should not run the single table query for a logged out user', async () => {
    const { result } = withSetup(() => useBudgets().getTableById('t1'))
    await nextTick()

    expect(result.fetchStatus.value).toBe('idle')
    expect(result.data.value).toBeUndefined()
  })

  it('should delegate every mutation to the api with the user id and refetch', async () => {
    const { result } = setup(true)
    await vi.waitFor(() => expect(result.tables.value).toHaveLength(2))
    const loads = api.getTables.mock.calls.length

    await result.addTableMutation.mutateAsync({ name: 'N', description: '', items: [] })
    await result.deleteTableMutation.mutateAsync('t1')
    await result.updateTableMutation.mutateAsync({ tableId: 't1', updates: { name: 'R' } })
    await result.addItemMutation.mutateAsync({ tableId: 't1', item: { name: 'i', amount: 1 } })
    await result.updateItemMutation.mutateAsync({ tableId: 't1', itemId: 'i1', updates: { amount: 3 } })
    await result.deleteItemMutation.mutateAsync({ tableId: 't1', itemId: 'i1' })

    expect(api.addTable).toHaveBeenCalledWith('u1', { name: 'N', description: '', items: [] })
    expect(api.deleteTable).toHaveBeenCalledWith('u1', 't1')
    expect(api.updateTable).toHaveBeenCalledWith('u1', 't1', { name: 'R' })
    expect(api.addItem).toHaveBeenCalledWith('u1', 't1', { name: 'i', amount: 1 })
    expect(api.updateItem).toHaveBeenCalledWith('u1', 't1', 'i1', { amount: 3 })
    expect(api.deleteItem).toHaveBeenCalledWith('u1', 't1', 'i1')
    await vi.waitFor(() => expect(api.getTables.mock.calls.length).toBeGreaterThan(loads))
  })

  it('should use an empty user id for mutations when logged out', async () => {
    const { result } = setup(false)

    await result.deleteTableMutation.mutateAsync('t1')

    expect(api.deleteTable).toHaveBeenCalledWith('', 't1')
  })
})
