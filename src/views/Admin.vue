<template>
  <div class="admin-container">
    <h1>Panel Admin - Portex</h1>

    <!-- Usuarios -->
    <section class="card">
      <h2>Usuarios</h2>
      <table class="users-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Teléfono</th>
            <th>Rol</th>
            <th>Fecha de Creación</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.name }}</td>
            <td>{{ user.phone }}</td>
            <td>
              <div class="role-selector">
                <span 
                  :class="['role-badge', user.role, 'clickable']"
                  @click="selectedUserId = selectedUserId === user.id ? null : user.id"
                >
                  {{ user.role }}
                </span>
                <div v-if="selectedUserId === user.id" class="role-dropdown">
                  <button 
                    v-for="role in availableRoles" 
                    :key="role"
                    :class="['role-option', { active: user.role === role }]"
                    @click="changeRole(user, role)"
                  >
                    {{ role }}
                  </button>
                </div>
              </div>
            </td>
            <td>{{ formatDate(user.created_at) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="users.length === 0" class="empty-message">No hay usuarios</p>
    </section>

    <!-- Choferes online -->
    <section class="card">
      <h2>Choferes Online</h2>
      <table class="drivers-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Teléfono</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="driver in drivers" :key="driver.id">
            <td>{{ driver.name }}</td>
            <td>{{ driver.phone }}</td>
            <td><span class="status-badge online">En línea</span></td>
          </tr>
        </tbody>
      </table>
      <p v-if="drivers.length === 0" class="empty-message">No hay choferes en línea</p>
    </section>

    <!-- Portes activos -->
    <section class="card">
      <h2>Portes Activos</h2>
      <div v-if="activeTrips.length === 0" class="empty-message">
        No hay portes activos
      </div>
      <div v-else class="trips-list">
        <div 
          class="trip-card"
          v-for="trip in activeTrips"
          :key="trip.id"
        >
          <div class="trip-header">
            <h3>Porte #{{ trip.id }} ({{ trip.tipo }})</h3>
            <span :class="['trip-state', trip.estado]">{{ trip.estado.toUpperCase() }}</span>
          </div>
          
          <div class="trip-body">
            <p><strong>Distancia Total:</strong> {{ trip.kmTotal }} km</p>
            <p class="trip-price"><strong>Precio:</strong> <span class="trip-price-value">€{{ trip.precio }}</span></p>
            <p><strong>Fecha Solicitud:</strong> {{ formatDate(trip.fecha) }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Botón de Cerrar Sesión -->
    <section class="card logout-section">
      <button class="btn-logout" @click="cerrarSesion">
        🚪 Cerrar Sesión
      </button>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { cargarPortes as cargarPortesFromStorage } from '../utilidades/calcularDistancia'
import { useRouter } from 'vue-router'
import { logout } from '../utilidades/auth'
// import { supabase } from '@/lib/supabase' // Descomentar cuando se integre Supabase

// datos de ejemplo (después los conectás a Supabase)
const router = useRouter()
const users = ref([])
const driversOnline = ref([])
const activeTrips = ref([])
const selectedUserId = ref(null)
const availableRoles = ['driver', 'client', 'admin']

// Computed: filtrar usuarios con rol 'driver'
const drivers = computed(() => {
  return users.value.filter(user => user.role === 'driver')
})

// Función para formatear fechas
const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('es-AR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

// Función para cambiar el rol del usuario
const changeRole = async (user, newRole) => {
  if (user.role === newRole) {
    selectedUserId.value = null
    return
  }

  // NOTA: Cuando se integre Supabase, descomentar esto:
  // const { error } = await supabase
  //   .from('profiles')
  //   .update({ role: newRole })
  //   .eq('id', user.id)
  // 
  // if (error) {
  //   console.error('Error actualizando rol:', error)
  //   return
  // }
  
  // Actualizar localmente
  user.role = newRole
  selectedUserId.value = null
  console.log(`Rol actualizado: ${user.name} → ${newRole}`)
}

onMounted(async () => {
  // NOTA: Cuando se integre Supabase, reemplazar esto con la consulta real
  // const { data, error } = await supabase
  //   .from('profiles')
  //   .select('id, name, phone, role, created_at')
  // if (error) console.error('Error fetching users:', error)
  // else users.value = data

  // Datos mock con la estructura correcta de la tabla 'profiles'
  users.value = [
    { 
      id: '1', 
      name: 'Juan García', 
      phone: '+54911234567',
      role: 'driver', 
      created_at: '2025-01-15T10:30:00' 
    },
    { 
      id: '2', 
      name: 'Pedro Martínez', 
      phone: '+54912345678',
      role: 'client', 
      created_at: '2025-01-20T14:20:00' 
    },
    { 
      id: '3', 
      name: 'Admin User', 
      phone: '+54913456789',
      role: 'admin', 
      created_at: '2024-12-01T09:00:00' 
    }
  ]

  driversOnline.value = [
    { id: 1, name: 'Juan', lat: -34.90, lng: -56.16 }
  ]

  // Cargar portes reales desde localStorage
  const data = await cargarPortesFromStorage()
  activeTrips.value = data
})

// Función para cerrar sesión
const cerrarSesion = async () => {
  await logout()
  router.replace({ name: "Login" });
}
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

.users-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 8px;
  overflow: visible;
}

.users-table thead {
  background: #333;
  color: white;
}

.users-table th,
.users-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.users-table tbody tr:hover {
  background: #f9f9f9;
}

.role-selector {
  position: relative;
  display: inline-block;
}

.role-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: bold;
  font-size: 0.85em;
}

.role-badge.clickable {
  cursor: pointer;
  transition: all 0.2s ease;
}

.role-badge.clickable:hover {
  opacity: 0.85;
  transform: scale(1.05);
}

.role-badge.driver {
  background: #4CAF50;
  color: white;
}

.role-badge.client {
  background: #2196F3;
  color: white;
}

.role-badge.admin {
  background: #FF9800;
  color: white;
}

.role-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  background: white;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-top: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  min-width: 100px;
}

.role-option {
  display: block;
  width: 100%;
  padding: 8px 12px;
  border: none;
  background: white;
  text-align: left;
  cursor: pointer;
  font-size: 0.9em;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.2s ease;
}

.role-option:last-child {
  border-bottom: none;
}

.role-option:hover {
  background: #f5f5f5;
}

.role-option.active {
  background: #e8f5e9;
  font-weight: bold;
}

.empty-message {
  text-align: center;
  color: #999;
  padding: 20px;
}

.drivers-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 8px;
  overflow: hidden;
}

.drivers-table thead {
  background: #333;
  color: white;
}

.drivers-table th,
.drivers-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.drivers-table tbody tr:hover {
  background: #f9f9f9;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: bold;
  font-size: 0.85em;
}

.status-badge.online {
  background: #4CAF50;
  color: white;
}

.trips-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-top: 15px;
}

.trip-card {
  border: 2px solid #333;
  padding: 15px;
  border-radius: 8px;
  background: #f9f9f9;
  text-align: left;
  box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.1);
}

.trip-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ddd;
  padding-bottom: 10px;
  margin-bottom: 10px;
}

.trip-header h3 {
  font-size: 1rem;
  font-weight: 700;
  margin: 0;
  color: #333;
}

.trip-body {
  font-size: 0.9rem;
}

.trip-body p {
  margin: 6px 0;
}

.trip-body strong {
  font-weight: 600;
}

.trip-price .trip-price-value {
  font-size: 1.2rem;
  font-weight: 700;
  color: #4CAF50;
}

.trip-state {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 700;
  color: white;
}

.trip-state.pending {
  background: #FF9800;
}

.trip-state.accepted {
  background: #4CAF50;
}

.trip-state.in_progress {
  background: #2196F3;
}

.trip-state.completed {
  background: #8BC34A;
}

.trip-state.cancelled {
  background: #f44336;
}

.trips-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 8px;
  overflow: hidden;
}

.trips-table thead {
  background: #333;
  color: white;
}

.trips-table th,
.trips-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.trips-table tbody tr:hover {
  background: #f9f9f9;
}

.status-badge.pending {
  background: #FF9800;
  color: white;
}

.status-badge.accepted {
  background: #4CAF50;
  color: white;
}

.status-badge.in_progress {
  background: #2196F3;
  color: white;
}

.status-badge.completed {
  background: #8BC34A;
  color: white;
}

.status-badge.cancelled {
  background: #f44336;
  color: white;
}

.logout-section {
  text-align: center;
  margin-top: 30px;
}

.btn-logout {
  padding: 12px 30px;
  background-color: #f44336;
  border: 2px solid #333;
  border-radius: 8px;
  font-family: Arial, sans-serif;
  font-weight: bold;
  font-size: 1rem;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-logout:hover {
  background-color: #d32f2f;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.btn-logout:active {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}
</style>
