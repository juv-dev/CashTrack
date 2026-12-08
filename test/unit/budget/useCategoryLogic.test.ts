import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { useCategoryLogic } from '@/modules/budget/composables/useCategoryLogic'
import { BudgetsAPI } from '@/modules/budget/services/api'
import { useAuthStore } from '@/stores/auth'
import { withSetup } from '../../__mocks__/withSetup'

const route = reactive({ params: { categoryId: 't1' } as Record<string, string> })

vi.mock('vue-router', () => ({ useRoute: () => route }))

vi.mock('@/modules/budget/services/api', () => ({
  BudgetsAPI: {
    getTables: vi.fn(),
    updateItem: vi.fn(),
    deleteItem: vi.fn(),
    addItem: vi.fn()
  }
}))

const api = vi.mocked(BudgetsAPI)

const tables = [
  { id: 't1', name: 'One', description: '', items: [{ id: 'i1', name: 'Rent', amount: 10 }] },
  { id: 't2', name: 'Two', description: '', items: [] }
]

const setup = () => {
  const mounted = withSetup(() => {
    const store = useAuthStore()
    store.user = { id: 'u1', name: 'x', email: 'x@x', role: 'user', createdAt: '' }
    return useCategoryLogic()
  })
  return mounted.result
}

describe('useCategoryLogic', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    route.params.categoryId = 't1'
    api.getTables.mockResolvedValue(tables as never)
    api.updateItem.mockResolvedValue(tables as never)
    api.deleteItem.mockResolvedValue(tables as never)
    api.addItem.mockResolvedValue(tables as never)
  })

  it('should resolve the current category from the route', async () => {
    const logic = setup()

    await vi.waitFor(() => expect(logic.currentCategory.value?.id).toBe('t1'))

    expect(logic.categoryId.value).toBe('t1')
    expect(logic.currency.value).toBe('S/')
    expect(logic.calculateTableTotal(tables[0] as never)).toBe(10)
  })

  it('should have no category when the route id is unknown', async () => {
    route.params.categoryId = 'nope'
    const logic = setup()

    await vi.waitFor(() => expect(api.getTables).toHaveBeenCalled())

    expect(logic.currentCategory.value).toBeNull()
  })

  it('should start and cancel editing an item', async () => {
    const logic = setup()
    await vi.waitFor(() => expect(logic.currentCategory.value).not.toBeNull())

    logic.startEditItem('i1')
    expect(logic.editingItemId.value).toBe('i1')
    expect(logic.editItemValues.value.i1).toEqual({ name: 'Rent', amount: '10' })

    logic.cancelEditItem()
    expect(logic.editingItemId.value).toBeNull()
    expect(logic.editItemValues.value).toEqual({})
  })

  it('should ignore editing an item that does not exist', async () => {
    const logic = setup()
    await vi.waitFor(() => expect(logic.currentCategory.value).not.toBeNull())

    logic.startEditItem('nope')

    expect(logic.editingItemId.value).toBeNull()
  })

  it('should save a valid edit with trimmed name and numeric amount', async () => {
    const logic = setup()
    await vi.waitFor(() => expect(logic.currentCategory.value).not.toBeNull())
    logic.startEditItem('i1')
    logic.editItemValues.value.i1 = { name: '  Rent 2  ', amount: '12.5' }

    logic.saveEditItem('i1')

    await vi.waitFor(() =>
      expect(api.updateItem).toHaveBeenCalledWith('u1', 't1', 'i1', { name: 'Rent 2', amount: 12.5 })
    )
    expect(logic.editingItemId.value).toBeNull()
  })

  it.each(['abc', '0', '-3'])('should reject the invalid edit amount %s', async (amount) => {
    const logic = setup()
    await vi.waitFor(() => expect(logic.currentCategory.value).not.toBeNull())
    logic.startEditItem('i1')
    logic.editItemValues.value.i1 = { name: 'Rent', amount }

    logic.saveEditItem('i1')

    expect(api.updateItem).not.toHaveBeenCalled()
    expect(logic.editingItemId.value).toBe('i1')
  })

  it('should not save an edit that was never started', async () => {
    const logic = setup()

    logic.saveEditItem('i1')

    expect(api.updateItem).not.toHaveBeenCalled()
  })

  it('should delete an item only after confirmation', async () => {
    const logic = setup()
    const confirmSpy = vi.spyOn(window, 'confirm')

    confirmSpy.mockReturnValueOnce(false)
    logic.deleteItem('i1')
    expect(api.deleteItem).not.toHaveBeenCalled()

    confirmSpy.mockReturnValueOnce(true)
    logic.deleteItem('i1')
    await vi.waitFor(() => expect(api.deleteItem).toHaveBeenCalledWith('u1', 't1', 'i1'))
  })

  it('should add a valid item and reset the form', async () => {
    const logic = setup()
    logic.showAddItemModal.value = true
    logic.newItemName.value = '  Gas '
    logic.newItemAmount.value = '30'

    logic.addItem()

    await vi.waitFor(() =>
      expect(api.addItem).toHaveBeenCalledWith('u1', 't1', { name: 'Gas', amount: 30 })
    )
    expect(logic.newItemName.value).toBe('')
    expect(logic.newItemAmount.value).toBe('')
    expect(logic.showAddItemModal.value).toBe(false)
  })

  it.each([
    ['', '10'],
    ['Gas', ''],
    ['Gas', 'abc'],
    ['Gas', '0']
  ])('should not add an item for name "%s" and amount "%s"', (name, amount) => {
    const logic = setup()
    logic.showAddItemModal.value = true
    logic.newItemName.value = name
    logic.newItemAmount.value = amount

    logic.addItem()

    expect(api.addItem).not.toHaveBeenCalled()
    expect(logic.showAddItemModal.value).toBe(true)
  })
})
