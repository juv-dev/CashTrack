import { createApp, defineComponent, h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'

export function withSetup<T>(composable: () => T, use: Array<[unknown, ...unknown[]]> = []) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  })
  let result!: T

  const app = createApp(
    defineComponent({
      setup() {
        result = composable()
        return () => h('div')
      }
    })
  )

  app.use(pinia)
  app.use(VueQueryPlugin, { queryClient })
  for (const [plugin, ...options] of use) {
    app.use(plugin as never, ...options)
  }
  app.mount(document.createElement('div'))

  return { result, app, queryClient, pinia }
}
