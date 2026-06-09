import { createRouter, createWebHistory } from 'vue-router'
import MainMenu from '@/components/MainMenu.vue'
import Cockpit from '@/components/Cockpit.vue'

const routes = [
  {
    path: '/',
    name: 'menu',
    component: MainMenu,
  },
  {
    path: '/cockpit',
    name: 'cockpit',
    component: Cockpit,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
