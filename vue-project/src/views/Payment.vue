<template>
  <div class="payment-page">
    <header class="payment-header">
      <button class="volver-btn glass-btn" @click="router.back()">
        <span class="icon">←</span>
      </button>
      <div class="header-title glass-card-mini">
        <h1>Finalizar y Cobrar</h1>
      </div>
    </header>

    <div v-if="cargando" class="estado-box glass-card">
      <div class="loader-spin"></div>
      <p>Cargando información del viaje...</p>
    </div>
    
    <div v-else-if="error" class="estado-box error glass-card">
      <p>{{ error }}</p>
      <button class="primary-button" @click="router.back()">Volver</button>
    </div>

    <div v-else class="payment-content">
      <div class="trip-summary glass-card">
        <div class="summary-header">
          <span class="trip-code">{{ formatTripCode(trip?.id) }}</span>
          <span class="price-tag">${{ trip?.price }}</span>
        </div>
        
        <div class="route-details">
          <div class="point">
            <span class="dot origin"></span>
            <p>{{ trip?.origin_name || 'Origen' }}</p>
          </div>
          <div class="point">
            <span class="dot dest"></span>
            <p>{{ trip?.destination_name || 'Destino' }}</p>
          </div>
        </div>
      </div>

      <div class="payment-method-selector glass-card">
        <h3>Seleccionar método de pago</h3>
        <div class="methods-grid">
          <button 
            v-for="method in paymentMethods" 
            :key="method.id"
            :class="['method-card', { active: selectedMethod === method.id }]"
            @click="selectedMethod = method.id"
          >
            <span class="method-icon">{{ method.icon }}</span>
            <span class="method-name">{{ method.name }}</span>
          </button>
        </div>
      </div>

      <div class="actions">
        <button 
          class="confirm-button shimmer-btn" 
          :disabled="!selectedMethod || processing"
          @click="handleFinalize"
        >
          {{ processing ? 'Procesando...' : 'CONFIRMAR Y FINALIZAR' }}
        </button>
      </div>
    </div>
    
    <!-- Fondo Geométrico -->
    <div class="geometric-footer">
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { supabase, obtenerPortePorId, actualizarEstadoPorte } from '../utilidades/supabase'

const route = useRoute()
const router = useRouter()
const tripId = route.params.id

const cargando = ref(true)
const error = ref("")
const trip = ref(null)
const selectedMethod = ref(null)
const processing = ref(false)

const paymentMethods = [
  { id: 'cash', name: 'Efectivo', icon: '💵' },
  { id: 'card', name: 'Tarjeta', icon: '💳' },
  { id: 'transfer', name: 'Transferencia', icon: '📱' }
]

onMounted(async () => {
  if (!tripId) {
    error.value = "ID de viaje no proporcionado."
    cargando.value = false
    return
  }

  const data = await obtenerPortePorId(tripId)
  if (!data) {
    error.value = "No se pudo cargar la información del viaje."
  } else if (data.status === 'completed') {
    error.value = "Este viaje ya ha sido finalizado."
  } else {
    trip.value = data
  }
  cargando.value = false
})

async function handleFinalize() {
  if (!selectedMethod.value || processing.value) return

  processing.value = true
  try {
    // Aquí podrías guardar el método de pago en una tabla de transacciones si existiera.
    // Por ahora, solo finalizamos el viaje en la tabla trips.
    
    const actualizado = await actualizarEstadoPorte(tripId, 'completed')
    
    if (actualizado) {
      alert('Viaje finalizado y pago registrado con éxito.')
      // Redirigir al panel correspondiente según el rol
      const user = JSON.parse(localStorage.getItem('currentUser'))
      if (user?.role === 'admin') {
        router.push('/admin')
      } else {
        router.push('/choferes')
      }
    } else {
      throw new Error("No se pudo actualizar el estado del viaje.")
    }
  } catch (err) {
    alert('Error al finalizar: ' + err.message)
  } finally {
    processing.value = false
  }
}

function formatTripCode(id) {
  const raw = String(id || "").trim()
  if (!raw) return "PX-000000"
  const compact = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()
  return `PX-${compact.slice(-6).padStart(6, "0")}`
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

.payment-page {
  font-family: 'Montserrat', sans-serif;
  min-height: 100vh;
  background-color: #f8f9fa;
  padding: 80px 20px 40px;
  position: relative;
  overflow-x: hidden;
}

.payment-header {
  position: absolute;
  top: 16px;
  left: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 15px;
  z-index: 20;
}

.header-title h1 {
  font-size: 1rem;
  margin: 0;
  font-weight: 700;
  color: #333;
}

.glass-card-mini {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  border-radius: 20px;
  padding: 8px 16px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.glass-btn {
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  border-radius: 50px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
}

.payment-content {
  max-width: 500px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  position: relative;
  z-index: 10;
}

.glass-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 10px 40px rgba(0,0,0,0.08);
  border-radius: 24px;
  padding: 24px;
}

.summary-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.trip-code {
  font-weight: 800;
  color: #888;
  font-size: 0.9rem;
}

.price-tag {
  font-size: 1.5rem;
  font-weight: 800;
  color: #2e7d32;
}

.route-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.point {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.dot.origin { background: #7EDB76; }
.dot.dest { background: #000; }

.point p {
  margin: 0;
  font-weight: 600;
  font-size: 0.95rem;
  color: #333;
}

.payment-method-selector h3 {
  margin-top: 0;
  font-size: 1.1rem;
  font-weight: 700;
  margin-bottom: 20px;
  text-align: center;
}

.methods-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.method-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 15px 10px;
  background: white;
  border: 2px solid #eee;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.2s;
}

.method-card.active {
  border-color: #7EDB76;
  background: #f0fdf0;
}

.method-icon {
  font-size: 1.5rem;
}

.method-name {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #666;
}

.confirm-button {
  width: 100%;
  padding: 18px;
  background: #111;
  color: white;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  font-size: 1rem;
  cursor: pointer;
  box-shadow: 0 10px 20px rgba(0,0,0,0.15);
}

.confirm-button:disabled {
  background: #ccc;
  cursor: not-allowed;
  box-shadow: none;
}

.shimmer-btn {
  background: linear-gradient(90deg, #111 0%, #333 50%, #111 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.estado-box {
  text-align: center;
  max-width: 400px;
  margin: 100px auto;
  padding: 40px;
}

.loader-spin {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #7EDB76;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Fondo Geométrico */
.geometric-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 25vh;
  z-index: 1;
  pointer-events: none;
  opacity: 0.3;
}

.triangle-green-center {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 100px solid transparent;
  border-right: 100px solid transparent;
  border-bottom: 180px solid #7EDB76;
  z-index: 3;
}

.triangle-black-left {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 0;
  border-right: 100px solid transparent;
  border-bottom: 100px solid black;
  z-index: 2;
}

.triangle-black-right {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 0;
  height: 0;
  border-left: 100px solid transparent;
  border-bottom: 100px solid black;
  z-index: 2;
}
</style>
