<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { obtenerPortesParaChofer, eliminarPortePorId, actualizarEstadoPorte } from "../utilidades/supabase";
import { getCurrentUser, logout } from "../utilidades/auth";

const portes = ref([]);
const vistaActiva = ref("portes"); // 'portes', 'mapa' o 'cuenta'
const usuario = ref(null);
const mapContainer = ref(null);
const router = useRouter();
let map = null;
let marcadorActual = null;

const portesActivos = computed(() =>
  portes.value.filter((porte) => porte._trip?.status !== "completed")
);

const portesHistorial = computed(() =>
  portes.value.filter((porte) => porte._trip?.status === "completed")
);

onMounted(() => {
  // Obtener los portes guardados al cargar
  cargarPortes();
  // Obtener datos del usuario actual
  usuario.value = getCurrentUser();
});

// Función para cargar los portes desde localStorage
async function cargarPortes() {
  try {
    const datosDB = await obtenerPortesParaChofer();
    portes.value = datosDB.map((trip) => {
      const distancia = calcularDistanciaCoords(
        trip.origin_lat,
        trip.origin_lng,
        trip.destination_lat,
        trip.destination_lng
      );

      return {
        id: trip.id,
        tipo: trip.tipo || trip.type || "porte",
        destino: resolverNombreUbicacion(trip.destination_name, trip.destination_lat, trip.destination_lng),
        origen: resolverNombreUbicacion(trip.origin_name, trip.origin_lat, trip.origin_lng),
        estado: mapearEstado(trip.status),
        fecha: trip.created_at,
        kmTotal: distancia.toFixed(1),
        precio: Number(trip.price) || 0,
        pasajero_nombre: trip.client?.name || "N/A",
        _trip: trip
      };
    });
  } catch (error) {
    console.error("Error al cargar portes:", error);
    portes.value = [];
  }
}

// Función para cambiar de pestaña
function calcularDistanciaCoords(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function resolverNombreUbicacion(nombre, lat, lng) {
  if (nombre && String(nombre).trim()) return nombre;
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return "N/A";
  return `${latNum.toFixed(3)}, ${lngNum.toFixed(3)}`;
}

function mapearEstado(estadoDB) {
  const mapeo = {
    pending: "pendiente",
    in_progress: "en_progreso",
    completed: "completado",
    cancelled: "cancelado"
  };
  return mapeo[estadoDB] || estadoDB;
}

function formatTripCode(id) {
  const raw = String(id || "").trim();
  if (!raw) return "PX-000000";
  const compact = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `PX-${compact.slice(-6).padStart(6, "0")}`;
}

const estadoLabels = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  completado: 'Completado',
  cancelado: 'Cancelado',
}

function formatEstado(estado) {
  return estadoLabels[estado] ?? String(estado).replace(/_/g, ' ')
}

function cambiarTab(tab) {
  tabActiva.value = tab;
}

// Función para seleccionar un porte
function seleccionarPorte(porte) {
  porteSeleccionado.value = porte;
}

// Función para eliminar un porte
async function eliminarPorte(idPorte) {
  const ok = await eliminarPortePorId(idPorte);
  if (!ok) {
    alert(`No se pudo eliminar el porte ${formatTripCode(idPorte)}.`);
    return;
  }

  portes.value = portes.value.filter(porte => porte.id !== idPorte);
  alert(`Porte ${formatTripCode(idPorte)} eliminado correctamente.`);
}

async function aceptarPorte(porte) {
  const currentUser = getCurrentUser();
  const actualizado = await actualizarEstadoPorte(porte.id, "in_progress", currentUser?.id || null);

  if (!actualizado) {
    alert(`No se pudo aceptar el porte ${formatTripCode(porte.id)}.`);
    return;
  }

  porte.estado = mapearEstado(actualizado.status);
  router.push({ name: "Rastreo", params: { id: porte.id } });
}

function abrirRastreo(porte) {
  if (!porte?.id) return;
  router.push({ name: "Rastreo", params: { id: porte.id } });
}

// Función para formatear la distancia
function formatearDistancia(km) {
  const distancia = parseFloat(km);
  if (isNaN(distancia) || distancia === undefined) {
    return "0 km";
  }
  return distancia < 1 ? `${(distancia * 1000).toFixed(0)} m` : `${distancia.toFixed(1)} km`;
}

// Función para cerrar sesión
function cerrarSesion() {
  logout();
  // Redirigir al login
  window.location.href = '/login';
}

// Función para cambiar de vista
function cambiarVista(vista) {
  vistaActiva.value = vista;
  if (vista === "mapa") {
    setTimeout(inicializarMapa, 100);
  }
}

// Función para inicializar y mostrar el mapa
function inicializarMapa() {
  if (!mapContainer.value) return;
  
  // Verificar si Google Maps está cargado
  if (typeof google === "undefined" || !google.maps) {
    alert("Error: Google Maps no está disponible");
    return;
  }

  // Obtener ubicación actual del usuario
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitud = position.coords.latitude;
        const longitud = position.coords.longitude;
        mostrarMapa(latitud, longitud);
      },
      (error) => {
        console.error("Error obteniendo ubicación:", error);
        // Ubicación por defecto (Buenos Aires)
        mostrarMapa(-34.6037, -58.3816);
      }
    );
  } else {
    console.error("Geolocation no soportado");
    mostrarMapa(-34.6037, -58.3816);
  }
}

// Función para mostrar el mapa con la ubicación
function mostrarMapa(latitud, longitud) {
  const ubicacion = { lat: latitud, lng: longitud };

  // Crear el mapa
  map = new google.maps.Map(mapContainer.value, {
    zoom: 15,
    center: ubicacion,
    mapTypeControl: false,
    fullscreenControl: false,
    streetViewControl: false,
  });

  // Marcar la ubicación actual
  marcadorActual = new google.maps.Marker({
    position: ubicacion,
    map: map,
    title: "Tu ubicación actual",
    icon: "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
  });
}
</script>

<template>
  <div class="choferes-app">
    <header class="header-modern">
      <div class="header-content">
        <h1 class="logo">PorteX</h1>
        <span class="badge-driver">Chofer</span>
      </div>
    </header>

    <!-- CONTENIDO PRINCIPAL -->
    <div class="main-content">
      <!-- VISTA MAPA -->
      <div v-if="vistaActiva === 'mapa'" class="section-mapa glass-card">
        <div ref="mapContainer" class="mapa-container-full"></div>
      </div>

      <!-- VISTA PORTES -->
      <div v-if="vistaActiva === 'portes'" class="section-portes">
        <div v-if="portesActivos.length === 0" class="mensaje-vacio">
          <p>No hay portes en este momento</p>
          <p class="emoji">🎉</p>
        </div>

        <div v-else class="portes-lista">
          <div 
            v-for="(porte, index) in portesActivos"
            :key="porte.id"
            class="porte-card glass-card"
            :style="{ animationDelay: `${index * 0.1}s` }"
          >
            <div class="card-header">
              <div class="header-left">
                <h3 :title="`ID real: ${porte.id}`">Porte {{ formatTripCode(porte.id) }}</h3>
                <span class="tipo-badge">{{ porte.tipo }}</span>
              </div>
              <span :class="['estado-tag', porte.estado]">{{ formatEstado(porte.estado) }}</span>
            </div>
            
            <div class="card-body">
              <div class="route-line">
                <div class="point origin">
                  <span class="dot"></span>
                  <p>{{ porte.origen }}</p>
                </div>
                <div class="connector"></div>
                <div class="point destination">
                  <span class="dot"></span>
                  <p>{{ porte.destino }}</p>
                </div>
              </div>

              <div class="meta-info">
                <div class="meta-item">
                  <span class="label">Distancia</span>
                  <span class="value">{{ formatearDistancia(porte.kmTotal) }}</span>
                </div>
                <div class="meta-item price">
                  <span class="label">Precio</span>
                  <span class="value">${{ porte.precio }}</span>
                </div>
              </div>
              
              <p class="cliente-info"><strong>Cliente:</strong> {{ porte.pasajero_nombre || 'N/A' }}</p>
            </div>
            
            <div class="card-actions">
              <button 
                v-if="porte.estado === 'pendiente'"
                class="action-btn accept shimmer-btn"
                @click="aceptarPorte(porte)"
              >
                Aceptar porte
              </button>

              <button
                v-if="porte.estado === 'en_progreso'"
                class="action-btn track"
                @click="abrirRastreo(porte)"
              >
                Volver al rastreo
              </button>

              <button 
                class="action-btn delete"
                @click="eliminarPorte(porte.id)"
              >
                Eliminar (DEBUG)
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- VISTA HISTORIAL -->
      <div v-if="vistaActiva === 'historial'" class="section-portes">
        <div v-if="portesHistorial.length === 0" class="mensaje-vacio">
          <p>No hay viajes completados</p>
        </div>

        <div v-else class="portes-lista">
          <div
            v-for="(porte, index) in portesHistorial"
            :key="porte.id"
            class="porte-card glass-card"
            :style="{ animationDelay: `${index * 0.1}s` }"
          >
            <div class="card-header">
              <div class="header-left">
                <h3>Porte {{ formatTripCode(porte.id) }}</h3>
              </div>
              <span :class="['estado-tag', porte.estado]">{{ formatEstado(porte.estado) }}</span>
            </div>

            <div class="card-body">
              <p><strong>Origen:</strong> {{ porte.origen }}</p>
              <p><strong>Destino:</strong> {{ porte.destino }}</p>
              <p class="precio"><strong>Ganancia:</strong> <span class="precio-valor">${{ porte.precio }}</span></p>
              <p class="fecha">{{ new Date(porte.fecha).toLocaleDateString() }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- VISTA CUENTA -->
      <div v-if="vistaActiva === 'cuenta'" class="section-cuenta">
        <div v-if="usuario" class="cuenta-container glass-card">
          <!-- AVATAR Y NOMBRE -->
          <div class="cuenta-header">
            <div class="cuenta-avatar">
              <img v-if="usuario.avatar" :src="usuario.avatar" />
              <span v-else>👤</span>
            </div>
            <h2>{{ usuario.name }}</h2>
            <p class="cuenta-rol">{{ usuario.role.toUpperCase() }}</p>
          </div>

          <!-- DATOS DE LA CUENTA -->
          <div class="cuenta-datos">
            <div class="dato-item">
              <label>Email</label>
              <p>{{ usuario.email }}</p>
            </div>
            <div class="dato-item">
              <label>ID Chofer</label>
              <p>#{{ usuario.id.slice(0,8) }}</p>
            </div>
          </div>

          <button class="btn-perfil" @click="$router.push('/perfil')" style="width: 100%; padding: 14px; background: white; color: #333; border: 1px solid #ddd; border-radius: 12px; font-weight: 700; cursor: pointer; margin-bottom: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
            👤 Editar Perfil
          </button>
          <!-- BOTÓN CERRAR SESIÓN -->
          <button class="btn-cerrar-sesion" @click="cerrarSesion">
            🚪 Cerrar Sesión
          </button>
        </div>
      </div>
    </div>

    <!-- NAVEGACIÓN INFERIOR -->
    <div class="bottom-nav-container">
      <nav class="bottom-nav glass-nav">
        <button 
          :class="['nav-btn', { active: vistaActiva === 'mapa' }]"
          @click="cambiarVista('mapa')"
        >
          <span class="icon">📍</span>
          <span class="text">Mapa</span>
        </button>
        <button 
          :class="['nav-btn', { active: vistaActiva === 'portes' }]"
          @click="cambiarVista('portes')"
        >
          <span class="icon">🚗</span>
          <span class="text">Portes</span>
        </button>
        <button
          :class="['nav-btn', { active: vistaActiva === 'historial' }]"
          @click="cambiarVista('historial')"
        >
          <span class="icon">📜</span>
          <span class="text">Historial</span>
        </button>
        <button 
          :class="['nav-btn', { active: vistaActiva === 'cuenta' }]"
          @click="cambiarVista('cuenta')"
        >
          <span class="icon">👤</span>
          <span class="text">Cuenta</span>
        </button>
      </nav>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

:root {
  --portex-green: #7edb76;
  --portex-black: #000000;
  --portex-white: #ffffff;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.choferes-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Montserrat', sans-serif;
  position: relative;
  overflow-x: hidden;
  background: #f4f6f8;
}

.glass-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  border-radius: 20px;
}

.glass-nav {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border-top: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 -5px 20px rgba(0,0,0,0.05);
}

.header-modern {
  text-align: center;
  padding: 20px 0 10px;
  background: transparent;
}

.header-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.logo {
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: 1px;
  color: #333;
}

.badge-driver {
  background: #000;
  color: #7edb76;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  padding-bottom: 100px;
}

.section-mapa {
  height: calc(100vh - 200px);
  overflow: hidden;
  position: relative;
}

.mapa-container-full {
  width: 100%;
  height: 100%;
}

.portes-lista {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.porte-card {
  padding: 20px;
  transition: all 0.3s ease;
  animation: fadeInUp 0.5s ease backwards;
}

.porte-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px rgba(0,0,0,0.08);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

.header-left h3 {
  font-size: 1rem;
  font-weight: 700;
  color: #333;
}

.tipo-badge {
  font-size: 0.7rem;
  background: #eee;
  padding: 2px 6px;
  border-radius: 4px;
  color: #666;
}

.estado-tag {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 20px;
  text-transform: capitalize;
}

.estado-tag.pendiente { background: #FFF8E1; color: #F57F17; }
.estado-tag.en_progreso { background: #E3F2FD; color: #1976D2; }
.estado-tag.completado { background: #E8F5E9; color: #388E3C; }
.estado-tag.cancelado { background: #FFEBEE; color: #D32F2F; }

.route-line {
  position: relative;
  padding-left: 20px;
  margin-bottom: 15px;
}

.point {
  position: relative;
  margin-bottom: 15px;
}

.point p {
  font-size: 0.95rem;
  font-weight: 600;
  color: #333;
}

.dot {
  position: absolute;
  left: -24px;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ccc;
  border: 2px solid white;
  box-shadow: 0 0 0 2px #eee;
}

.point.origin .dot { background: #7edb76; box-shadow: 0 0 0 2px #7edb76; }
.point.destination .dot { background: #000; box-shadow: 0 0 0 2px #000; }

.connector {
  position: absolute;
  left: -20px;
  top: 14px;
  bottom: 30px;
  width: 2px;
  background: repeating-linear-gradient(to bottom, #ccc 0, #ccc 4px, transparent 4px, transparent 8px);
}

.meta-info {
  display: flex;
  justify-content: space-between;
  background: #f9f9f9;
  padding: 10px;
  border-radius: 12px;
  margin-bottom: 15px;
}

.meta-item {
  display: flex;
  flex-direction: column;
}

.meta-item .label {
  font-size: 0.7rem;
  color: #888;
  font-weight: 600;
  text-transform: uppercase;
}

.meta-item .value {
  font-size: 1rem;
  font-weight: 700;
  color: #333;
}

.meta-item.price .value {
  color: #2e7d32;
}

.card-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.action-btn {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 12px;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn.accept {
  background: #7edb76;
  color: #000;
  box-shadow: 0 4px 10px rgba(126, 219, 118, 0.3);
}

.action-btn.track {
  background: #000;
  color: #fff;
}

.action-btn.delete {
  background: transparent;
  color: #ff6b6b;
  font-size: 0.8rem;
  padding: 8px;
}

.shimmer-btn {
  background: linear-gradient(90deg, #7EDB76 0%, #a5f09e 50%, #7EDB76 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

.section-cuenta {
  display: flex;
  justify-content: center;
}

.cuenta-container {
  width: 100%;
  max-width: 400px;
  padding: 30px;
  text-align: center;
}

.cuenta-avatar {
  width: 100px;
  height: 100px;
  margin: 0 auto 15px;
  border-radius: 50%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  border: 4px solid #7edb76;
  box-shadow: 0 10px 20px rgba(126, 219, 118, 0.2);
  overflow: hidden;
}

.cuenta-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cuenta-header h2 {
  font-size: 1.5rem;
  font-weight: 800;
  color: #333;
  margin-bottom: 5px;
}

.cuenta-rol {
  font-size: 0.8rem;
  color: #888;
  font-weight: 700;
  letter-spacing: 2px;
}

.cuenta-datos {
  margin: 30px 0;
  text-align: left;
}

.dato-item {
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
}

.dato-item label {
  display: block;
  font-size: 0.8rem;
  color: #888;
  font-weight: 600;
  margin-bottom: 4px;
}

.dato-item p {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
}

.btn-cerrar-sesion {
  width: 100%;
  padding: 14px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(255, 107, 107, 0.3);
}

.bottom-nav-container {
  position: fixed;
  bottom: 20px;
  left: 0;
  width: 100%;
  display: flex;
  justify-content: center;
  z-index: 100;
  pointer-events: none;
}

.bottom-nav {
  pointer-events: auto;
  width: 90%;
  max-width: 400px;
  height: 65px;
  border-radius: 35px;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0 10px;
}

.nav-btn {
  background: none;
  border: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #aaa;
  cursor: pointer;
  flex: 1;
  transition: all 0.3s ease;
}

.nav-btn .icon {
  font-size: 1.2rem;
  transition: transform 0.3s ease;
}

.nav-btn .text {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
}

.nav-btn.active {
  color: #333;
}

.nav-btn.active .icon {
  transform: translateY(-3px);
}

.mensaje-vacio {
  text-align: center;
  padding: 40px;
  color: #888;
}

.mensaje-vacio .emoji {
  font-size: 3rem;
  margin-top: 10px;
}

</style>
