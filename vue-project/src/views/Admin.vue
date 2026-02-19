<template>
  <div class="admin-container">
    <h1>Panel Admin - Portex</h1>

    <!-- Usuarios -->
    <section class="card">
      <h2>Usuarios</h2>
      <ul>
        <li v-for="user in users" :key="user.id">
          {{ user.name }} - {{ user.role }}
        </li>
      </ul>
    </section>

    <!-- Choferes online -->
    <section class="card">
      <h2>Choferes Online</h2>
      <ul>
        <li v-for="driver in driversOnline" :key="driver.id">
          {{ driver.name }} - {{ driver.lat }}, {{ driver.lng }}
        </li>
      </ul>
    </section>

    <!-- Portes activos -->
    <section class="card">
      <h2>Portes Activos</h2>
      <ul>
        <li v-for="trip in activeTrips" :key="trip.id">
          Porte #{{ trip.id }} - {{ trip.status }}
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

// datos de ejemplo (después los conectás a Supabase)
const users = ref([])
const driversOnline = ref([])
const activeTrips = ref([])

onMounted(async () => {
  // ejemplo mock
  users.value = [
    { id: 1, name: 'Juan', role: 'driver' },
    { id: 2, name: 'Pedro', role: 'client' }
  ]

  driversOnline.value = [
    { id: 1, name: 'Juan', lat: -34.90, lng: -56.16 }
  ]

  activeTrips.value = [
    { id: 101, status: 'accepted' }
  ]
})
</script>

<style scoped>
.admin-container {
  padding: 20px;
  font-family: Arial;
}

.card {
  background: #f4f4f4;
  padding: 15px;
  margin-bottom: 15px;
  border-radius: 8px;
}

h1 {
  margin-bottom: 20px;
}

h2 {
  margin-bottom: 10px;
}
</style>
