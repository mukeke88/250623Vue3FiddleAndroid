import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/learning' },
  { path: '/show-first-letters', component: () => import('../components/TextInput.vue') },
  { path: '/memory-game', component: () => import('../components/MemoryGame.vue') },
  { path: '/learning', component: () => import('../views/LearningView.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/learning' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router
