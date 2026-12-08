import { describe, expect, it } from 'vitest'
import { useDefaultData } from '@/modules/budget/composables/useDefaultData'

const table = (id: string, amounts: number[]) =>
  ({
    id,
    name: id,
    description: '',
    items: amounts.map((amount, index) => ({ id: String(index), name: `item${index}`, amount }))
  }) as never

describe('useDefaultData', () => {
  const data = useDefaultData()

  it('should provide the eight default budget tables with unique ids', () => {
    const tables = data.getDefaultTables()

    expect(tables).toHaveLength(8)
    expect(new Set(tables.map((t) => t.id)).size).toBe(8)
    expect(tables.map((t) => t.id)).toContain('deudas')
  })

  it('should return a fresh copy on every call', () => {
    expect(data.getDefaultTables()).not.toBe(data.getDefaultTables())
  })

  it('should provide the default salaries', () => {
    expect(data.getDefaultSalaries()).toEqual([
      { id: '1', name: 'Sueldo 1', amount: 5200 },
      { id: '2', name: 'Sueldo 2', amount: 600 }
    ])
  })

  it('should sum the items of a table', () => {
    expect(data.calculateTableTotal(table('a', [10, 5.5, 4.5]))).toBe(20)
    expect(data.calculateTableTotal(table('empty', []))).toBe(0)
  })

  it('should sum every table for the grand total', () => {
    expect(data.calculateGrandTotal([table('a', [10, 20]), table('b', [5])])).toBe(35)
    expect(data.calculateGrandTotal([])).toBe(0)
  })

  it('should summarize budgets with no debts', () => {
    expect(data.calculateSummary([table('a', [10]), table('b', [5])])).toEqual({
      totalBudgets: 15,
      totalDebts: 0,
      totalPaid: 0,
      totalPending: 15,
      budgetsCount: 2,
      debtsCount: 0
    })
  })
})
