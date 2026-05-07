<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { onMounted, onBeforeUnmount } from 'vue'

const handleKeydown = (event) => {
  if ((event.altKey && (event.key === 'e' || event.key === 'E')) || event.key === 'Alt') {
    event.preventDefault();
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <div class="android-app-shell">
    <header class="app-header">
      <nav class="app-nav" aria-label="Primary">
        <RouterLink to="/learning">Learning</RouterLink>
        <RouterLink to="/show-first-letters">Practice</RouterLink>
        <RouterLink to="/memory-game">Memory</RouterLink>
      </nav>
    </header>

    <main class="app-main">
      <RouterView v-slot="{ Component }">
        <keep-alive include="TextInput,MemoryGame">
          <component :is="Component" />
        </keep-alive>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.android-app-shell {
  min-height: 100vh;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(255, 255, 255, 0.96);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(10px);
  padding-top: max(12px, env(safe-area-inset-top));
}

.app-nav {
  width: 100%;
  min-height: 56px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 8px max(16px, env(safe-area-inset-left)) 8px max(16px, env(safe-area-inset-right));
  font-size: 16px;
}

.app-nav a {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--color-text);
  font-weight: 600;
}

.app-nav a.router-link-exact-active {
  color: #0d47a1;
  background: #e3f2fd;
  border-color: #bbdefb;
}

.app-nav a.router-link-exact-active:hover {
  background-color: #e3f2fd;
}

.app-main {
  padding: 0 0 max(24px, env(safe-area-inset-bottom));
}

@media (max-width: 720px) {
  .app-nav {
    justify-content: stretch;
  }

  .app-nav a {
    flex: 1;
    padding: 0 8px;
  }
}
</style>
