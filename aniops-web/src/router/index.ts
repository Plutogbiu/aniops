import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [{
    path: '/', component: MainLayout,
    children: [
      { path: '', component: () => import('../views/HomeView.vue'), meta: { title: '首页' } },
      { path: 'anime', component: () => import('../views/AnimeLibraryView.vue'), meta: { title: '番剧索引' } },
      { path: 'anime/:id', component: () => import('../views/AnimeDetailView.vue'), meta: { title: '番剧资料' } },
      { path: 'watch/:episodeId', component: () => import('../views/WatchView.vue'), meta: { title: '正在播放' } },
      { path: 'history', component: () => import('../views/HistoryView.vue'), meta: { title: '观看历史' } },
      { path: ':pathMatch(.*)*', component: () => import('../views/NotFoundView.vue'), meta: { title: '页面未找到' } },
    ],
  }],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.path === from.path && to.query.page === from.query.page) return false
    return { top: 0 }
  },
})
router.afterEach(to => { document.title = `${to.meta.title ?? '发现好故事'} · AniOps` })
export default router
