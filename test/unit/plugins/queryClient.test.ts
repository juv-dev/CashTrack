import { describe, expect, it } from 'vitest'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { queryClient, VueQueryVuePlugin } from '@/plugins/queryClient'

describe('queryClient plugin', () => {
  it('should expose the vue-query plugin', () => {
    expect(VueQueryVuePlugin).toBe(VueQueryPlugin)
  })

  it('should configure query defaults', () => {
    const queries = queryClient.getDefaultOptions().queries

    expect(queries?.staleTime).toBe(5 * 60 * 1000)
    expect(queries?.gcTime).toBe(10 * 60 * 1000)
    expect(queries?.retry).toBe(3)
    expect(queries?.refetchOnWindowFocus).toBe(true)
    expect(queries?.refetchOnReconnect).toBe(true)
  })

  it('should back off exponentially with a 30 second cap', () => {
    const retryDelay = queryClient.getDefaultOptions().queries?.retryDelay as (attempt: number) => number

    expect(retryDelay(0)).toBe(1000)
    expect(retryDelay(2)).toBe(4000)
    expect(retryDelay(10)).toBe(30000)
  })

  it('should retry failed mutations once', () => {
    expect(queryClient.getDefaultOptions().mutations?.retry).toBe(1)
  })
})
