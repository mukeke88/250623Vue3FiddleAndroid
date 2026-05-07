
<template>
  <div>
    <h2>GIFs</h2>
    <div class="gif-container">
      <div v-for="gif in gifs" :key="gif.name" class="gif-item">
        <img :src="gif.url" :alt="gif.name" />
        <p>{{ gif.name }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import gifs from '@/services/gifLoader.js';
</script>

<style scoped>
.gif-container {
  display: flex;
  flex-wrap: wrap;
}
.gif-item {
  margin: 10px;
  text-align: center;
}
img {
  width: 128px;
  height: 128px;
}
</style>
