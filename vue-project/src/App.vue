<template>
  <div id="app">
    <router-view />
    <AdminBubble />
  </div>
</template>

<script setup>
import AdminBubble from './components/AdminBubble.vue'
</script>

<style>
*, *::before, *::after {
  box-sizing: border-box;
}

body, #app {
  margin: 0;
  padding: 0;
  font-family: 'Montserrat', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

input, button, select, textarea {
  font-family: inherit;
}
</style>