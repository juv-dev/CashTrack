import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BudgetsAPI } from '@/modules/budget/services/api'
import { useDefaultData } from '@/modules/budget/composables/useDefaultData'

const KEY = 'budgets-tables-u1'

const run = async <T>(promise: Promise<T>): Promise<T> => {
  await vi.advanceTimersByTimeAsync(300)
  return promise
}

const seed = () => {
  const tables = [
    { id: 't1', name: 'One', description: '', items: [{ id: 'i1', name: 'Rent', amount: 10 }] },
    { id: 't2', name: 'Two', description: '', items: [] }
  ]
  localStorage.setItem(KEY, JSON.stringify(tables))
  return tables
}

describe('BudgetsAPI', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('should return the default tables when nothing is stored', async () => {
    const tables = await run(BudgetsAPI.getTables('u1'))

    expect(tables).toEqual(useDefaultData().getDefaultTables())
  })

  it('should return the stored tables', async () => {
    const stored = seed()

    expect(await run(BudgetsAPI.getTables('u1'))).toEqual(stored)
  })

  it('should fall back to defaults when the stored value is corrupt', async () => {
    localStorage.setItem(KEY, '{not json')
    const error = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined)

    const tables = await run(BudgetsAPI.getTables('u1'))

    expect(tables).toEqual(useDefaultData().getDefaultTables())
    expect(error).toHaveBeenCalledOnce()
  })

  it('should keep each user storage separate', async () => {
    await run(BudgetsAPI.saveTables('u1', []))

    expect(localStorage.getItem(KEY)).toBe('[]')
    expect(localStorage.getItem('budgets-tables-u2')).toBeNull()
  })

  it('should add an item to an existing table', async () => {
    seed()

    const tables = await run(BudgetsAPI.addItem('u1', 't1', { name: 'Gas', amount: 5 }))

    expect(tables[0]!.items).toHaveLength(2)
    expect(tables[0]!.items[1]).toMatchObject({ name: 'Gas', amount: 5 })
    expect(JSON.parse(localStorage.getItem(KEY) as string)[0].items).toHaveLength(2)
  })

  it('should leave storage untouched when adding an item to a missing table', async () => {
    const stored = seed()

    const tables = await run(BudgetsAPI.addItem('u1', 'nope', { name: 'Gas', amount: 5 }))

    expect(tables).toEqual(stored)
    expect(JSON.parse(localStorage.getItem(KEY) as string)).toEqual(stored)
  })

  it('should update an item', async () => {
    seed()

    const tables = await run(BudgetsAPI.updateItem('u1', 't1', 'i1', { amount: 99 }))

    expect(tables[0]!.items[0]).toEqual({ id: 'i1', name: 'Rent', amount: 99 })
  })

  it('should ignore updates for a missing item or table', async () => {
    const stored = seed()

    expect(await run(BudgetsAPI.updateItem('u1', 't1', 'nope', { amount: 1 }))).toEqual(stored)
    expect(await run(BudgetsAPI.updateItem('u1', 'nope', 'i1', { amount: 1 }))).toEqual(stored)
  })

  it('should delete an item', async () => {
    seed()

    const tables = await run(BudgetsAPI.deleteItem('u1', 't1', 'i1'))

    expect(tables[0]!.items).toEqual([])
  })

  it('should ignore item deletion for a missing table', async () => {
    const stored = seed()

    expect(await run(BudgetsAPI.deleteItem('u1', 'nope', 'i1'))).toEqual(stored)
  })

  it('should add a table with a generated id', async () => {
    seed()

    const tables = await run(
      BudgetsAPI.addTable('u1', { name: 'Three', description: 'd', items: [] } as never)
    )

    expect(tables).toHaveLength(3)
    expect(tables[2]!).toMatchObject({ name: 'Three' })
    expect(tables[2]!.id).toBeTruthy()
  })

  it('should update a table', async () => {
    seed()

    const tables = await run(BudgetsAPI.updateTable('u1', 't2', { name: 'Renamed' }))

    expect(tables[1]!).toMatchObject({ id: 't2', name: 'Renamed' })
  })

  it('should ignore updates for a missing table', async () => {
    const stored = seed()

    expect(await run(BudgetsAPI.updateTable('u1', 'nope', { name: 'x' }))).toEqual(stored)
  })

  it('should delete a table', async () => {
    seed()

    const tables = await run(BudgetsAPI.deleteTable('u1', 't1'))

    expect(tables.map((t) => t.id)).toEqual(['t2'])
  })
})
