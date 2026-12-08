import { computed, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useBudgets } from '@/modules/budget/composables/useBudgets'
import { useDefaultData } from '@/modules/budget/composables/useDefaultData'
import { useDeudas } from '@/modules/deudas/composables/useDeudas'

export function useMonthlyPlanning() {
  const authStore = useAuthStore()
  const { tables, grandTotal } = useBudgets()
  const { totalDebt } = useDeudas()
  const { getDefaultSalaries } = useDefaultData()

  const isAdmin = computed(() => authStore.user?.role === 'admin')
  const salaries = ref(getDefaultSalaries())

  const loadSalariesFromStorage = () => {
    const user = authStore.user
    const stored = user ? localStorage.getItem(`salaries-${user.id}`) : null

    if (!stored) {
      salaries.value = getDefaultSalaries()
      return
    }

    try {
      const parsed: unknown = JSON.parse(stored)
      salaries.value = Array.isArray(parsed) ? parsed : getDefaultSalaries()
    } catch {
      salaries.value = getDefaultSalaries()
    }
  }

  const totalIncome = computed(() =>
    salaries.value.reduce((sum, salary) => sum + salary.amount, 0)
  )

  const remainingBudget = computed(() => {
    if (!authStore.user || tables.value.length === 0) return 0
    return grandTotal.value
  })

  const remainingPerPerson = computed(() => (totalIncome.value - remainingBudget.value) / 2)

  const creditCardDebt = computed(() => totalDebt.value)

  const formatCurrency = (value: number) => value.toFixed(2)

  onMounted(loadSalariesFromStorage)

  watch(
    () => authStore.user,
    (newUser, oldUser) => {
      if (newUser === oldUser) return
      if (newUser) {
        loadSalariesFromStorage()
      } else {
        salaries.value = getDefaultSalaries()
      }
    },
    { immediate: true }
  )

  return {
    isAdmin,
    salaries,
    totalIncome,
    remainingBudget,
    remainingPerPerson,
    creditCardDebt,
    formatCurrency,
    loadSalariesFromStorage
  }
}
