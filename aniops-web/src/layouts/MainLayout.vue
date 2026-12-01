<script setup lang="ts">
import AppHeader from '../components/AppHeader.vue'
</script>

<template>
  <a class="skip-link" href="#main-content">跳转到主要内容</a>
  <AppHeader />
  <main id="main-content" class="page-container" tabindex="-1"><RouterView /></main>
  <footer class="site-footer page-container">
    <span class="footer-brand">AniOps<span class="accent-dot">.</span></span>
    <span>每一个好故事，都值得相遇。</span>
    <span class="demo-label">本地演示 · 作品数据仅供展示</span>
  </footer>
</template>
