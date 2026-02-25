<template>
  <div class="rastreo-app">
    <h1>Rastreo en tiempo real</h1>
    <p>Porte #{{ porteId }}</p>
    <div ref="mapContainer" class="mapa-container-full"></div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const porteId = route.params.id
const mapContainer = ref(null)

onMounted(() => {
  // acá luego conectamos Supabase + ubicación del chofer
  console.log('Rastreo para porte:', porteId)
})
</script>

<style scoped>
.mapa-container-full {
  width: 100%;
  height: calc(100vh - 80px);
}
</style>
