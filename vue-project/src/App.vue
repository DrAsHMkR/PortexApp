<template>
  <router-view />
  <ToastContainer />
</template>

<script setup>
import ToastContainer from './components/ToastContainer.vue'
</script>

<style>
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body, #app {
  height: 100%;
}
</style>
