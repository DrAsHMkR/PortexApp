<template>
  <div class="admin-container">
    <header class="header">
      <div>
        <p class="eyebrow">Panel de administración</p>
        <h1>Admin Portex</h1>
      </div>
      <div class="header-actions">
        <button class="btn-refresh glass-btn" :disabled="isLoading" @click="loadDashboard">
          <span v-if="isLoading" class="loader-spin">↻</span>
          <span v-else>Actualizar</span>
        </button>
        <button class="btn-refresh glass-btn" @click="$router.push('/perfil')">👤 Editar perfil</button>
        <button class="btn-logout glass-btn danger" @click="cerrarSesion">Cerrar sesión</button>
      </div>
    </header>

    <div v-if="toastMessage" :class="['toast', toastType]">
      {{ toastMessage }}
    </div>

    <section class="stats-grid">
      <article class="stat-card glass-card">
        <div class="stat-icon">👥</div>
        <div>
          <p class="stat-label">Usuarios</p>
          <p class="stat-value">{{ users.length }}</p>
        </div>
      </article>

      <article class="stat-card glass-card">
        <div class="stat-icon">🚛</div>
        <div>
          <p class="stat-label">Choferes online</p>
          <p class="stat-value">{{ driversOnline.length }}</p>
        </div>
      </article>
      <article class="stat-card glass-card">
        <div class="stat-icon">📦</div>
        <div>
          <p class="stat-label">Portes activos</p>
          <p class="stat-value">{{ trips.length }}</p>
        </div>
      </article>
      <article class="stat-card glass-card highlight">
        <div class="stat-icon">💰</div>
        <div>
          <p class="stat-label">Facturación mes</p>
          <p class="stat-value">{{ formatCurrency(totalRevenue) }}</p>
        </div>
      </article>
    </section>

    <section class="card glass-card">
      <div class="card-header">
        <h2>Staff</h2>
        <input
          v-model.trim="userSearch"
          type="search"
          class="search-input modern-input"
          placeholder="Buscar por nombre o teléfono"
        />
      </div>

      <div v-if="isLoading" class="empty-message">
        <div class="loader-dots"></div>
      </div>
      <div v-else-if="errorMessage" class="error-message">{{ errorMessage }}</div>
      <div v-else class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Teléfono</th>
              <th>Rol</th>
              <th>Fecha de creación</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in filteredUsers" :key="user.id">
              <td>
                <div class="user-cell">
                  <div class="avatar-mini">{{ user.name ? user.name[0] : 'U' }}</div>
                  {{ user.name || '-' }}
                </div>
              </td>
              <td>{{ user.phone || '-' }}</td>
              <td>
                <div class="role-selector">
                  <button
                    :class="['role-badge', user.role, 'clickable']"
                    @click="toggleRoleSelector(user.id)"
                  >
                    {{ user.role || 'user' }}
                  </button>
                  <div v-if="selectedUserId === user.id" class="role-dropdown glass-card">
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
      </div>

      <p v-if="!isLoading && !errorMessage && filteredUsers.length === 0" class="empty-message">
        No hay usuarios para ese filtro
      </p>

      <div class="card-footer">
        <button class="btn-all-users glass-btn small" @click="showAllUsersModal = true">
          Listado completo de usuarios
          <span class="btn-badge">{{ users.length }}</span>
        </button>
      </div>
    </section>

    <Teleport to="body">
      <div v-if="showAllUsersModal" class="modal-backdrop glass-overlay" @click.self="showAllUsersModal = false">
        <div class="modal glass-card">
          <div class="modal-header">
            <h2>Listado de usuarios</h2>
            <button class="modal-close" @click="showAllUsersModal = false" aria-label="Cerrar">✕</button>
          </div>
          <div class="modal-search">
            <input
              v-model.trim="userSearch"
              type="search"
              class="search-input modern-input"
              placeholder="Buscar por nombre, email o teléfono"
            />
          </div>
          <div class="modal-body">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Email</th>
                    <th>Teléfono</th>
                    <th>Rol</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="user in filteredAllUsers" :key="user.id">
                    <td>{{ user.name || '-' }}</td>
                    <td class="td-email">{{ user.email || '-' }}</td>
                    <td>{{ user.phone || '-' }}</td>
                    <td>
                      <div class="role-selector">
                        <button
                          :class="['role-badge', user.role, 'clickable']"
                          @click="toggleRoleSelector(user.id)"
                        >
                          {{ user.role || 'client' }}
                        </button>
                        <div v-if="selectedUserId === user.id" class="role-dropdown glass-card">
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
            </div>
            <p v-if="filteredAllUsers.length === 0" class="empty-message">No hay usuarios para ese filtro</p>
          </div>
        </div>
      </div>
    </Teleport>

    <section class="card glass-card">
      <h2>Choferes online</h2>
      <div v-if="isLoading" class="empty-message">Cargando choferes...</div>
      <div v-else class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Teléfono</th>
              <th>Ubicación</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="driver in driversOnline" :key="driver.id">
              <td>{{ driver.name || '-' }}</td>
              <td>{{ driver.phone || '-' }}</td>
              <td>{{ driver.locationLabel }}</td>
              <td><span class="status-badge online">Online</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!isLoading && driversOnline.length === 0" class="empty-message">No hay choferes online</p>
    </section>

    <section class="card glass-card">
      <h2>Viajes</h2>

      <div v-if="isLoading" class="empty-message">Cargando portes...</div>
      <div v-else>
        <div class="trips-block">
          <h3 class="trips-title">En progreso</h3>
          <p v-if="inProgressTrips.length === 0" class="empty-message">No hay viajes en progreso</p>
          <div v-else class="trips-list">
            <article class="trip-card glass-card-mini" v-for="trip in inProgressTrips" :key="`in-progress-${trip.id}`">
              <div class="trip-header">
                <h3 :title="`ID real: ${trip.id}`">Porte {{ formatTripCode(trip.id) }}</h3>
                <span :class="['trip-state', trip.status]">{{ formatStateLabel(trip.status) }}</span>
              </div>

              <div class="trip-body">
                <p><strong>Origen:</strong> {{ trip.origen }}</p>
                <p><strong>Destino:</strong> {{ trip.destino }}</p>
                <p><strong>Distancia:</strong> {{ formatDistance(trip.kmTotal) }}</p>
                <p><strong>Precio:</strong> <span class="trip-price-value">{{ formatCurrency(trip.precio) }}</span></p>
                <p><strong>Cliente:</strong> {{ trip.pasajero_nombre || 'N/A' }}</p>
              </div>
            </article>
          </div>
        </div>

        <div class="trips-block">
          <h3 class="trips-title">Completados por mes</h3>
          <p v-if="completedTripsByMonth.length === 0" class="empty-message">No hay viajes completados</p>
          <div v-else class="completed-months">
            <section class="month-group" v-for="monthGroup in completedTripsByMonth" :key="monthGroup.key">
              <h4 class="month-title">{{ monthGroup.label }}</h4>
              <div class="completed-list">
                <details class="completed-item glass-card-mini" v-for="trip in monthGroup.trips" :key="`completed-${trip.id}`">
                  <summary class="completed-summary">
                    <div class="summary-left">
                      <span class="completed-origin">{{ trip.origen }}</span>
                      <span class="arrow">→</span>
                      <span class="completed-dest">{{ trip.destino.split(',')[0] }}</span>
                    </div>
                    <span class="completed-date">{{ formatDate(trip.fecha) }}</span>
                  </summary>

                  <div class="completed-details">
                    <p :title="`ID real: ${trip.id}`"><strong>Porte:</strong> {{ formatTripCode(trip.id) }} ({{ trip.tipo || 'porte' }})</p>
                    <p><strong>Distancia:</strong> {{ formatDistance(trip.kmTotal) }}</p>
                    <p><strong>Precio:</strong> <span class="trip-price-value">{{ formatCurrency(trip.precio) }}</span></p>
                    <p><strong>Cliente:</strong> {{ trip.pasajero_nombre || 'N/A' }}</p>
                  </div>
                </details>
              </div>
            </section>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { logout } from '../utilidades/auth'
import { supabase, obtenerChoferes, obtenerPortesParaChofer } from '../utilidades/supabase'

const router = useRouter()

const users = ref([])
const driversOnline = ref([])
const trips = ref([])

const selectedUserId = ref(null)
const userSearch = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const toastMessage = ref('')
const toastType = ref('success')

const availableRoles = ['driver', 'client', 'admin']
let toastTimer = null
let realtimeRefreshTimer = null
const realtimeChannels = []

const showAllUsersModal = ref(false)

const filteredUsers = computed(() => {
  const query = userSearch.value.toLowerCase()
  const staffUsers = users.value.filter((u) => u.role === 'admin' || u.role === 'driver')
  if (!query) return staffUsers

  return staffUsers.filter((user) => {
    const name = String(user.name || '').toLowerCase()
    const phone = String(user.phone || '').toLowerCase()
    return name.includes(query) || phone.includes(query)
  })
})

const filteredAllUsers = computed(() => {
  const query = userSearch.value.toLowerCase()
  if (!query) return users.value

  return users.value.filter((user) => {
    const name = String(user.name || '').toLowerCase()
    const phone = String(user.phone || '').toLowerCase()
    const email = String(user.email || '').toLowerCase()
    return name.includes(query) || phone.includes(query) || email.includes(query)
  })
})

const inProgressTrips = computed(() => {
  return trips.value
    .filter((trip) => trip.status === 'in_progress')
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
})

const completedTripsByMonth = computed(() => {
  const completedTrips = trips.value
    .filter((trip) => trip.status === 'completed')
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())

  const grouped = new Map()
  const monthFormatter = new Intl.DateTimeFormat('es-UY', {
    month: 'long',
    year: 'numeric'
  })

  completedTrips.forEach((trip) => {
    const date = new Date(trip.fecha)
    if (Number.isNaN(date.getTime())) return

    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    if (!grouped.has(monthKey)) {
      const rawLabel = monthFormatter.format(date)
      const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1)
      grouped.set(monthKey, { key: monthKey, label, trips: [] })
    }

    grouped.get(monthKey).trips.push(trip)
  })

  return Array.from(grouped.values()).sort((a, b) => b.key.localeCompare(a.key))
})

const totalRevenue = computed(() => {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  return trips.value.reduce((sum, trip) => {
    const tripDate = new Date(trip.fecha)
    if (Number.isNaN(tripDate.getTime())) return sum
    if (tripDate.getFullYear() !== currentYear || tripDate.getMonth() !== currentMonth) return sum
    return sum + Number(trip.precio || 0)
  }, 0)
})

const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleString('es-UY', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatDistance = (km) => {
  const value = Number(km)
  if (!Number.isFinite(value)) return '-'
  if (value < 1) return `${Math.round(value * 1000)} m`
  return `${value.toFixed(1)} km`
}

const formatCurrency = (value) => {
  return new Intl.NumberFormat('es-UY', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Number(value || 0))
}

const formatStateLabel = (status) => {
  const labels = {
    pending: 'Pendiente',
    in_progress: 'En progreso',
    completed: 'Completado',
    cancelled: 'Cancelado'
  }
  return labels[status] || status || 'Pendiente'
}

const mapStatus = (status) => {
  const value = String(status || '').trim().toLowerCase()
  if (['pending', 'pendiente'].includes(value)) return 'pending'
  if (['in_progress', 'in progress', 'en_progreso', 'en progreso'].includes(value)) return 'in_progress'
  if (['completed', 'completado'].includes(value)) return 'completed'
  if (['cancelled', 'cancelado'].includes(value)) return 'cancelled'
  return 'pending'
}

const calcularDistancia = (lat1, lon1, lat2, lon2) => {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

const getLocationRow = (locationValue) => {
  if (Array.isArray(locationValue)) return locationValue[0] || null
  if (locationValue && typeof locationValue === 'object') return locationValue
  return null
}

const isOnlineByLocation = (locationValue) => {
  const row = getLocationRow(locationValue)
  if (!row?.updated_at) return false

  const updatedAt = new Date(row.updated_at).getTime()
  if (!Number.isFinite(updatedAt)) return false

  const minutesAgo = (Date.now() - updatedAt) / 60000
  return minutesAgo <= 20
}

const locationLabel = (locationValue) => {
  const row = getLocationRow(locationValue)
  if (!row) return '-'

  const lat = Number(row.lat)
  const lng = Number(row.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '-'

  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`
}

const formatTripCode = (id) => {
  const raw = String(id || '').trim()
  if (!raw) return 'PX-000000'
  const compact = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  return `PX-${compact.slice(-6).padStart(6, '0')}`
}

const resolveLocationName = (name, lat, lng) => {
  if (name && String(name).trim()) return name

  const latNum = Number(lat)
  const lngNum = Number(lng)
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return '-'

  return `${latNum.toFixed(3)}, ${lngNum.toFixed(3)}`
}

const mapTrip = (trip) => {
  const originLat = Number(trip.origin_lat)
  const originLng = Number(trip.origin_lng)
  const destinationLat = Number(trip.destination_lat)
  const destinationLng = Number(trip.destination_lng)

  const kmTotal = Number.isFinite(originLat) && Number.isFinite(originLng) && Number.isFinite(destinationLat) && Number.isFinite(destinationLng)
    ? calcularDistancia(originLat, originLng, destinationLat, destinationLng)
    : null

  return {
    id: trip.id,
    tipo: trip.tipo || trip.type || 'porte',
    origen: resolveLocationName(trip.origin_name, trip.origin_lat, trip.origin_lng),
    destino: resolveLocationName(trip.destination_name, trip.destination_lat, trip.destination_lng),
    status: mapStatus(trip.status),
    fecha: trip.created_at,
    kmTotal,
    precio: Number(trip.price) || 0,
    pasajero_nombre: trip.client?.name || 'N/A'
  }
}

const toggleRoleSelector = (userId) => {
  selectedUserId.value = selectedUserId.value === userId ? null : userId
}

const showToast = (message, type = 'success') => {
  toastMessage.value = message
  toastType.value = type

  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
  }, 2600)
}

const scheduleDashboardRefresh = () => {
  if (realtimeRefreshTimer) clearTimeout(realtimeRefreshTimer)
  realtimeRefreshTimer = setTimeout(() => {
    loadDashboard()
  }, 400)
}

const handleDocumentClick = (event) => {
  const target = event.target
  if (!(target instanceof Element)) return
  if (!target.closest('.role-selector')) {
    selectedUserId.value = null
  }
}

const setupRealtimeSubscriptions = () => {
  const tableNames = ['profiles', 'trips', 'driver_locations']

  tableNames.forEach((tableName) => {
    const channel = supabase
      .channel(`admin-realtime-${tableName}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tableName },
        scheduleDashboardRefresh
      )
      .subscribe()

    realtimeChannels.push(channel)
  })
}

const changeRole = async (user, newRole) => {
  if (!user?.id || user.role === newRole) {
    selectedUserId.value = null
    return
  }

  if (!availableRoles.includes(newRole)) {
    errorMessage.value = `Rol invalido: ${newRole}`
    showToast(`Rol invalido: ${newRole}`, 'error')
    selectedUserId.value = null
    return
  }

  const previousRole = user.role
  user.role = newRole
  selectedUserId.value = null

  const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', user.id)

  if (error) {
    user.role = previousRole
    errorMessage.value = `No se pudo actualizar el rol de ${user.name || user.id}`
    showToast(errorMessage.value, 'error')
    console.error('Error actualizando rol:', error)
  } else {
    showToast(`Rol actualizado a ${newRole}`, 'success')
  }
}

const loadDashboard = async () => {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const [profilesRes, choferesRes, tripsRes] = await Promise.all([
      supabase.from('profiles').select('id, name, phone, role, created_at').order('created_at', { ascending: false }),
      obtenerChoferes(),
      obtenerPortesParaChofer()
    ])

    if (profilesRes.error) {
      throw profilesRes.error
    }

    users.value = profilesRes.data || []

    driversOnline.value = (choferesRes || [])
      .filter((driver) => isOnlineByLocation(driver.location))
      .map((driver) => ({
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        locationLabel: locationLabel(driver.location)
      }))

    trips.value = (tripsRes || [])
      .map(mapTrip)
      .filter((trip) => trip.status !== 'cancelled')
  } catch (error) {
    errorMessage.value = 'Error cargando datos del panel admin'
    showToast(errorMessage.value, 'error')
    console.error('Error en Admin:', error)
  } finally {
    isLoading.value = false
  }
}

const cerrarSesion = async () => {
  await logout()
  router.replace({ name: 'Login' })
}

onMounted(() => {
  loadDashboard()
  setupRealtimeSubscriptions()
  document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
  realtimeChannels.forEach((channel) => {
    supabase.removeChannel(channel)
  })
  if (toastTimer) clearTimeout(toastTimer)
  if (realtimeRefreshTimer) clearTimeout(realtimeRefreshTimer)
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

.admin-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 30px 20px 50px;
  font-family: 'Montserrat', sans-serif;
  color: #333;
  background: #f8f9fa;
  min-height: 100vh;
}

.glass-card {
  background: white;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.03);
  border: 1px solid rgba(0,0,0,0.04);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.glass-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(0,0,0,0.06);
}

.glass-card-mini {
  background: #fcfcfc;
  border-radius: 12px;
  padding: 16px;
  border: 1px solid #eee;
}

.glass-btn {
  padding: 10px 20px;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  background: white;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
}

.glass-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 5px 15px rgba(0,0,0,0.08);
}

.glass-btn.danger {
  color: #D32F2F;
  border-color: rgba(211, 47, 47, 0.2);
}

.glass-btn.danger:hover {
  background: #fff5f5;
}

.glass-overlay {
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(5px);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 30px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 2px;
  font-size: 0.75rem;
  color: #888;
  font-weight: 700;
}

h1 {
  margin: 5px 0 0;
  font-size: 2rem;
  font-weight: 800;
  color: #1a1a1a;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
}

.stat-card.highlight {
  background: #e8f5e9;
  border-color: #c8e6c9;
}

.stat-icon {
  font-size: 2rem;
  background: #f5f5f5;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
}

.stat-label {
  margin: 0;
  color: #666;
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
}

.stat-value {
  margin: 4px 0 0;
  font-size: 1.6rem;
  font-weight: 800;
  color: #333;
}

.card {
  margin-bottom: 30px;
}

.card h2 {
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 1.3rem;
  font-weight: 700;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.modern-input {
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 10px;
  font-family: inherit;
  font-size: 0.9rem;
  min-width: 250px;
  background: #fcfcfc;
  transition: all 0.2s;
}

.modern-input:focus {
  outline: none;
  border-color: #7EDB76;
  background: white;
  box-shadow: 0 0 0 3px rgba(126, 219, 118, 0.1);
}

.table-responsive {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
}

.data-table th {
  text-align: left;
  padding: 12px 16px;
  color: #888;
  font-size: 0.8rem;
  text-transform: uppercase;
  font-weight: 700;
  border-bottom: 2px solid #f0f0f0;
}

.data-table td {
  padding: 16px;
  border-bottom: 1px solid #f5f5f5;
  font-size: 0.95rem;
  color: #444;
}

.data-table tr:last-child td {
  border-bottom: none;
}

.data-table tbody tr:hover {
  background: #fcfcfc;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  color: #333;
}

.avatar-mini {
  width: 32px;
  height: 32px;
  background: #7EDB76;
  color: #000;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 0.8rem;
}

.role-badge {
  border: none;
  border-radius: 20px;
  padding: 6px 12px;
  font-weight: 700;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.role-badge.driver { background: #E3F2FD; color: #1976D2; }
.role-badge.client { background: #E8F5E9; color: #2E7D32; }
.role-badge.admin { background: #FFEBEE; color: #C62828; }
.role-badge.user { background: #F5F5F5; color: #616161; }

.status-badge.online {
  background: #E8F5E9;
  color: #2E7D32;
  padding: 4px 10px;
  border-radius: 20px;
  font-weight: 700;
  font-size: 0.75rem;
}

.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1200;
  border-radius: 12px;
  padding: 16px 20px;
  font-size: 0.95rem;
  font-weight: 600;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from { transform: translateX(100%); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}

.toast.success { background: #E8F5E9; color: #2E7D32; border-left: 5px solid #2E7D32; }
.toast.error { background: #FFEBEE; color: #C62828; border-left: 5px solid #C62828; }

.trips-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 15px;
}

.trip-card {
  transition: all 0.2s;
}

.trip-card:hover {
  border-color: #7EDB76;
}

.trip-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.trip-header h3 {
  font-size: 0.95rem;
  font-weight: 700;
  color: #333;
  margin: 0;
}

.trip-state {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 4px 8px;
  border-radius: 6px;
  text-transform: uppercase;
}

.trip-state.in_progress { background: #E3F2FD; color: #1565C0; }

.trip-body p {
  margin: 6px 0;
  font-size: 0.9rem;
  color: #555;
}

.trip-price-value {
  font-weight: 700;
  color: #2E7D32;
}

.completed-item {
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.completed-item:hover {
  background: #f9f9f9;
}

.completed-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  list-style: none;
  font-weight: 600;
  color: #333;
}

.summary-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.arrow {
  color: #ccc;
  font-size: 0.8rem;
}

.completed-date {
  font-size: 0.8rem;
  color: #888;
  font-weight: 500;
}

.completed-details {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #eee;
  font-size: 0.9rem;
  color: #666;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.modal {
  width: 100%;
  max-width: 900px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.2rem;
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #888;
}

.modal-search {
  padding: 15px 20px;
  background: #f9f9f9;
  border-bottom: 1px solid #eee;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
}

.loader-spin {
  display: inline-block;
  animation: spin 1s infinite linear;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.empty-message {
  text-align: center;
  padding: 30px;
  color: #888;
  font-style: italic;
}

.card-footer {
  margin-top: 20px;
  text-align: right;
  border-top: 1px solid #f5f5f5;
  padding-top: 15px;
}

.btn-badge {
  background: #333;
  color: white;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 0.7rem;
  margin-left: 6px;
}

.role-selector {
  position: relative;
}

.role-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 100;
  min-width: 120px;
  padding: 5px;
  margin-top: 5px;
}

.role-option {
  display: block;
  width: 100%;
  text-align: left;
  padding: 8px 12px;
  background: none;
  border: none;
  cursor: pointer;
  border-radius: 8px;
  font-size: 0.85rem;
}

.role-option:hover {
  background: #f5f5f5;
}

.role-option.active {
  background: #e8f5e9;
  color: #2E7D32;
  font-weight: 700;
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .header-actions {
    width: 100%;
    margin-top: 15px;
  }
  
  .glass-btn {
    flex: 1;
    text-align: center;
  }
  
  .card-header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .modern-input {
    width: 100%;
    min-width: 0;
  }
}
</style>
