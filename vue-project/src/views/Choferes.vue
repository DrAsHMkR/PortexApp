<script setup>
import { ref, onMounted } from "vue";
import { obtenerPortes, obtenerChoferes, actualizarUbicacionChofer } from "../utilidades/supabase";
import { getCurrentUser, logout } from "../utilidades/auth";

const portes = ref([]);
const choferes = ref([]);
const vistaActiva = ref("portes"); // 'portes', 'mapa' o 'cuenta'
const usuario = ref(null);
const mapContainer = ref(null);
const cargando = ref(true);
const porteExpandidoId = ref(null)
let map = null;
let marcadorActual = null;
let marcadoresChoferes = [];


function toggleDetalles(id) {
  porteExpandidoId.value = porteExpandidoId.value === id ? null : id
}

onMounted(() => {
  // Obtener los portes guardados al cargar
  cargarPortes();
  // Obtener choferes disponibles
  cargarChoferes();
  // Obtener datos del usuario actual
  usuario.value = getCurrentUser();
});

/**
 * Calcula la distancia entre dos puntos geográficos (Haversine)
 * Retorna distancia en km
 */
function calcularDistancia(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radio de la tierra en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

console.log('DEBUG google.maps en choferes:', typeof google !== 'undefined' ? Object.keys(google) : 'NO DEFINIDO')


async function obtenerDireccionAmigable(lat, lng) {
  try {
    const geocoder = new google.maps.Geocoder()

    const { results, status } = await new Promise((resolve, reject) => {
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK') {
          resolve({ results, status })
        } else {
          console.warn('Geocoder status:', status, 'para', lat, lng)
          resolve({ results: [], status })
        }
      })
    })

    console.log('DEBUG geocode:', { lat, lng, status, results })

    if (status === 'OK' && results[0]) {
      return results[0].formatted_address
    }
  } catch (e) {
    console.error('Error en geocoding:', e)
  }

  // Fallback: coordenadas
  return `${lat.toFixed(3)}, ${lng.toFixed(3)}`
}


// Función para cargar los portes desde Supabase
async function cargarPortes() {
  try {
    const datosDB = await obtenerPortes();
    
    const portesEnriquecidos = await Promise.all(
      datosDB.map(async trip => {
        const distancia = calcularDistancia(
          trip.origin_lat,
          trip.origin_lng,
          trip.destination_lat,
          trip.destination_lng
        );

        const origenNombre = await obtenerDireccionAmigable(
          trip.origin_lat,
          trip.origin_lng
        );
        const destinoNombre = await obtenerDireccionAmigable(
          trip.destination_lat,
          trip.destination_lng
        );

        return {
          id: trip.id,
          tipo: "transporte",
          origenNombre,
          destinoNombre,
          estado: trip.status || "pending",
          fecha: trip.created_at,
          kmTotal: distancia.toFixed(1),
          precio: trip.price != null
          ? Number(trip.price)
          : Number((5 + distancia * 0.5).toFixed(2)),
          pasajero_nombre: trip.client?.name || "Cliente",
          _trip: trip
        };
      })
    );

    portes.value = portesEnriquecidos;

    console.log("✅ Portes cargados desde Supabase:", portes.value);
  } catch (error) {
    console.error("❌ Error al cargar portes:", error);
  } finally {
    cargando.value = false;
  }
}


// Función para cargar choferes disponibles
async function cargarChoferes() {
  try {
    const datosDB = await obtenerChoferes();
    
    choferes.value = datosDB.map(driver => ({
      id: driver.id,
      name: driver.name,
      phone: driver.phone,
      role: driver.role,
      lat: driver.location?.[0]?.lat || -34.6037,
      lng: driver.location?.[0]?.lng || -58.3816,
      updated_at: driver.location?.[0]?.updated_at
    }));

    console.log("✅ Choferes cargados:", choferes.value);
  } catch (error) {
    console.error("❌ Error al cargar choferes:", error);
  }
}

// Función para cambiar de pestaña
function cambiarTab(tab) {
  vistaActiva.value = tab;
}
function irARastreo(porte) {
  router.push({
    name: 'Rastreo',
    params: { id: porte.id }
    // opcional: pasar info extra por query o usar Supabase en Rastreo.vue
    // query: { destino: porte.destinoNombre }
  })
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
        
        // Actualizar ubicación del chofer en BD (si es chofer)
        if (usuario.value?.role === 'driver') {
          actualizarUbicacionChofer(usuario.value.id, latitud, longitud);
        }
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

// Función para mostrar el mapa con la ubicación y choferes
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

  // Marcar la ubicación actual (en rojo)
  marcadorActual = new google.maps.Marker({
    position: ubicacion,
    map: map,
    title: "Tu ubicación actual",
    icon: "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
  });

  // Mostrar otros choferes en el mapa
  marcadoresChoferes.forEach(marker => marker.setMap(null));
  marcadoresChoferes = [];

  choferes.value.forEach(driver => {
    if (driver.id !== usuario.value?.id) {
      const marcador = new google.maps.Marker({
        position: { lat: driver.lat, lng: driver.lng },
        map: map,
        title: driver.name,
        icon: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png",
      });
      marcadoresChoferes.push(marcador);
    }
  });
}

// Función para eliminar un porte (DEBUG)
function eliminarPorte(idPorte) {
  const listaActualizada = portes.value.filter(porte => porte.id !== idPorte);
  portes.value = listaActualizada;
  alert(`Porte #${idPorte} eliminado correctamente.`);
}
</script>

<template>
  <div class="choferes-app">
    <!-- HEADER NEGRO -->
    <header class="header-negro">
      <div class="header-content">
        <h1 class="logo">PorteX</h1>
      </div>
    </header>

    <!-- CONTENIDO PRINCIPAL -->
    <div class="main-content">
      <!-- VISTA MAPA -->
      <div v-if="vistaActiva === 'mapa'" class="section-mapa">
        <div ref="mapContainer" class="mapa-container-full"></div>
      </div>

<!-- VISTA PORTES -->
<div v-if="vistaActiva === 'portes'" class="section-portes">
  <div v-if="portes.length === 0" class="mensaje-vacio">
    <p>No hay portes en este momento</p>
    <p class="emoji">🎉</p>
  </div>

  <div v-else class="portes-lista">
    <div 
      v-for="porte in portes"
      :key="porte.id"
      class="porte-card"
    >
      <!-- HEADER: destino grande -->
      <div class="card-header" @click="toggleDetalles(porte.id)">
        <h2 class="destino-destacado">
          {{ porte.destinoNombre }}
        </h2>
        <span :class="['estado-tag', porte.estado]">
          {{ porte.estado.toUpperCase() }}
        </span>
      </div>

      <!-- Subtítulo con origen más chico -->
      <p class="origen-sub">
        Desde: {{ porte.origenNombre }}
      </p>

            <!-- DETALLES COLAPSABLES CON ANIMACIÓN -->
      <div class="card-body">
        <div
          :class="[
            'card-body-inner',
            porteExpandidoId === porte.id ? '' : 'card-body-inner-hidden'
          ]"
        >
          <p><strong>Distancia Total:</strong> {{ formatearDistancia(porte.kmTotal) }}</p>
          <p class="precio">
            <strong>Precio:</strong> 
            <span class="precio-valor">${{ porte.precio }}</span>
          </p>
          <p><strong>Fecha Solicitud:</strong> {{ new Date(porte.fecha).toLocaleDateString() }}</p>
          <p><strong>Cliente:</strong> {{ porte.pasajero_nombre || 'N/A' }}</p>

          <!-- Botón de rastreo -->
          <button 
            class="rastreo-btn"
            @click.stop="irARastreo(porte)"
          >
            Ver rastreo en tiempo real
          </button>

          <!-- Botón debug eliminar -->
          <button 
            class="eliminar-btn"
            @click="eliminarPorte(porte.id)"
          >
            Eliminar Porte (DEBUG)
          </button>
        </div>
      </div>
      </div>
      </div>
      </div>


      <!-- VISTA CUENTA -->
      <div v-if="vistaActiva === 'cuenta'" class="section-cuenta">
        <div v-if="usuario" class="cuenta-container">
          <!-- AVATAR Y NOMBRE -->
          <div class="cuenta-header">
            <div class="cuenta-avatar">👤</div>
            <h2>{{ usuario.name }}</h2>
            <p class="cuenta-rol">{{ usuario.role.toUpperCase() }}</p>
          </div>

          <!-- DATOS DE LA CUENTA -->
          <div class="cuenta-datos">
            <div class="dato-item">
              <label>Email:</label>
              <p>{{ usuario.email }}</p>
            </div>
            <div class="dato-item">
              <label>Rol:</label>
              <p>{{ usuario.role === 'driver' ? 'Chofer' : usuario.role === 'admin' ? 'Administrador' : 'Usuario' }}</p>
            </div>
          </div>

          <!-- BOTÓN CERRAR SESIÓN -->
          <button class="btn-cerrar-sesion" @click="cerrarSesion">
            🚪 Cerrar Sesión
          </button>
        </div>

        <div v-else class="mensaje-vacio">
          <p>No hay sesión activa</p>
        </div>
      </div>
    </div>

    <!-- NAVEGACIÓN INFERIOR -->
    <nav class="bottom-nav">
      <button 
        :class="['nav-btn', { active: vistaActiva === 'mapa' }]"
        @click="cambiarVista('mapa')"
      >
        📍 Tu Mapa
      </button>
      <button 
        :class="['nav-btn', { active: vistaActiva === 'portes' }]"
        @click="cambiarVista('portes')"
      >
        🚗 Portes
      </button>
      <button class="nav-btn">📜 Historial</button>
      <button 
        :class="['nav-btn', { active: vistaActiva === 'cuenta' }]"
        @click="cambiarVista('cuenta')"
      >
        👤 Cuenta
      </button>
    </nav>
  </div>
</template>

<style scoped>


/* Tarjeta de porte */
.porte-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 10px;
  box-shadow: 0 3px 8px rgba(0,0,0,0.08);
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.porte-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 14px rgba(0,0,0,0.12);
}

/* Header con destino destacado */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.destino-destacado {
  font-size: 17px;
  font-weight: 600;
  margin: 0;
  color: #222;
}

/* Origen debajo, más suave */
.origen-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #666;
}

/* Estado del porte */
.estado-tag {
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background: #eee;
  color: #444;
}

.estado-tag.pending {
  background: #fff3cd;
  color: #856404;
}

.estado-tag.completed {
  background: #d4edda;
  color: #155724;
}

.estado-tag.cancelled {
  background: #f8d7da;
  color: #721c24;
}

/* CONTENIDO COLAPSABLE CON ANIMACIÓN */
.card-body {
  overflow: hidden;
  margin-top: 8px;
}

/* contenedor animado */
.card-body-inner {
  border-top: 1px solid #eee;
  margin-top: 8px;
  padding-top: 8px;

  max-height: 300px;
  opacity: 1;
  transform: translateY(0);
  transition: max-height 0.2s ease-out, opacity 0.2s ease-out, transform 0.2s ease-out;
}

.card-body-inner-hidden {
  max-height: 0;
  opacity: 0;
  transform: translateY(-4px);
  padding-top: 0;
  border-top: none;
}

/* Texto dentro de detalles */
.card-body p {
  margin: 4px 0;
  font-size: 13px;
  color: #333;
}

/* Precio destacado */
.precio {
  margin-top: 6px;
}

.precio-valor {
  font-weight: 600;
  color: #0b8f2c;
}

/* Botón rastreo */
.rastreo-btn {
  margin-top: 10px;
  padding: 6px 10px;
  border: none;
  border-radius: 6px;
  background: #7EDB76;
  color: #000;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.1s ease;
}

.rastreo-btn:hover {
  background: #6ac662;
  transform: translateY(-1px);
}

/* Botón eliminar (debug) */
.eliminar-btn {
  margin-top: 8px;
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid #f5c6cb;
  background: #f8d7da;
  color: #721c24;
  font-size: 12px;
  cursor: pointer;
}

.eliminar-btn:hover {
  background: #f5c6cb;
}

.destino-destacado {
  font-size: 18px;
  margin: 0;
}

.origen-sub {
  margin: 4px 0 8px;
  font-size: 13px;
  color: #555;
  padding: 0 4px;
}

.rastreo-btn {
  margin-top: 8px;
  padding: 6px 10px;
  border: none;
  border-radius: 6px;
  background: #7EDB76;
  color: #000;
  cursor: pointer;
}

/* tamos la fuente Montserrat */
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;800&display=swap');

/* Variables de color */
:root {
  --portex-green: #7EDB76; 
  --portex-black: #000000;
  --portex-white: #ffffff;
  --portex-light-gray: #f2f2f2;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.choferes-app {
  font-family: 'Montserrat', sans-serif;
  background-color: #ffffff;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* HEADER NEGRO */
.header-negro {
  background-color: var(--portex-black);
  padding: 15px 20px;
  color: var(--portex-white);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 600px;
  margin: 0 auto;
}

.logo {
  font-size: 1.8rem;
  font-weight: 800;
  letter-spacing: 2px;
}

/* MAIN CONTENT */
.main-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 70px;
}

/* VISTA MAPA */
.section-mapa {
  height: 100%;
  width: 100%;
  display: flex;
}

.mapa-container-full {
  width: 100%;
  height: 100%;
  border-radius: 0;
}

/* VISTA PORTES */
.section-portes {
  height: 100%;
  padding: 15px;
}

.portes-lista {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

/* VISTA EN CAMINO */
.section-en-camino,
.section-activos {
  height: 100%;
}

.contenedor-en-camino {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 20px;
}

/* MAPA */
.mapa-container {
  position: relative;
  height: 200px;
  background: linear-gradient(135deg, #e0e0e0 0%, #f5f5f5 100%);
  border-radius: 15px;
  margin-bottom: 20px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  color: #666;
  text-align: center;
  padding: 20px;
}

.placeholder-mapa {
  text-align: center;
}

.mapa-controls {
  position: absolute;
  bottom: 10px;
  right: 10px;
}

.control-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--portex-black);
  color: var(--portex-white);
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
}

/* UBICACIÓN INFO */
.ubicacion-info {
  background-color: #f9f9f9;
  padding: 15px;
  border-radius: 10px;
  margin-bottom: 20px;
}

.ubicacion-item {
  display: flex;
  gap: 15px;
  align-items: flex-start;
}

.ubicacion-marker {
  font-size: 1.5rem;
}

.ubicacion-text {
  flex: 1;
}

.ubicacion-nombre {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--portex-black);
  margin-bottom: 5px;
}

.tiempo-estimado {
  font-size: 0.75rem;
  color: #888;
  font-weight: 600;
}

/* CONDUCTOR INFO */
.conductor-info {
  display: flex;
  gap: 15px;
  align-items: center;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 10px;
  margin-bottom: 20px;
}

.conductor-avatar {
  width: 60px;
  height: 60px;
  background-color: #ddd;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  flex-shrink: 0;
}

.conductor-details {
  flex: 1;
}

.conductor-details h4 {
  font-size: 1rem;
  font-weight: 700;
  margin-bottom: 3px;
}

.conductor-details p {
  font-size: 0.8rem;
  color: #666;
}

.conductor-placa {
  font-weight: 600;
  color: var(--portex-black);
}

.conductor-actions {
  display: flex;
  gap: 10px;
}

.action-btn {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  background-color: var(--portex-green);
  border: none;
  cursor: pointer;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* BOTÓN PORTES DISPONIBLES */
.btn-portes-disponibles {
  width: 100%;
  padding: 15px;
  background-color: var(--portex-green);
  border: 2px solid var(--portex-black);
  border-radius: 25px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  text-transform: uppercase;
  color: var(--portex-black);
  cursor: pointer;
}

/* LISTA DE PORTES ACTIVOS */
.portes-lista {
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 15px;
}

.porte-item {
  background-color: var(--portex-white);
  border: 2px solid #e0e0e0;
  border-radius: 15px;
  padding: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.porte-item:hover,
.porte-item.seleccionado {
  border-color: var(--portex-green);
  box-shadow: 0 4px 12px rgba(126, 219, 118, 0.2);
}

/* PORTE HEADER */
.porte-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e0e0e0;
}

.porte-ubicacion {
  flex: 1;
}

.ubicacion-texto {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--portex-black);
  margin-bottom: 3px;
}

.ubicacion-ciudad {
  font-size: 0.75rem;
  color: #888;
}

.porte-precio {
  text-align: right;
}

.precio-monto {
  font-weight: 800;
  font-size: 1.2rem;
  color: var(--portex-black);
  margin-bottom: 2px;
}

.precio-tarifa {
  font-size: 0.7rem;
  color: #999;
}

/* PORTE CONDUCTOR */
.porte-conductor {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
  padding: 10px;
  background-color: #f9f9f9;
  border-radius: 10px;
}

.conductor-mini-avatar {
  width: 45px;
  height: 45px;
  background-color: #e0e0e0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  flex-shrink: 0;
}

.conductor-mini-info {
  flex: 1;
}

.conductor-nombre {
  font-weight: 700;
  font-size: 0.85rem;
  margin-bottom: 2px;
}

.conductor-vehiculo {
  font-size: 0.75rem;
  color: #666;
}

.data-badge {
  background-color: var(--portex-green);
  padding: 4px 8px;
  border-radius: 20px;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--portex-black);
}

/* PORTE FOOTER */
.porte-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding: 10px 0;
}

.estado-check {
  display: flex;
  align-items: center;
  gap: 6px;
}

.checkmark {
  color: var(--portex-green);
  font-weight: bold;
}

.estado-texto {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--portex-green);
}

.distancia-km {
  font-weight: 700;
  font-size: 0.85rem;
  color: var(--portex-black);
}

/* PORTE DESTINO */
.porte-destino {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  color: #666;
  margin-bottom: 10px;
  padding: 8px;
  background-color: #f9f9f9;
  border-radius: 8px;
}

.destino-pin {
  font-size: 1rem;
}

.destino-nombre {
  font-weight: 600;
  flex: 1;
}

.destino-coordenadas {
  font-size: 0.7rem;
  color: #999;
}

/* BOTÓN ELIMINAR */
.eliminar-btn {
  width: 100%;
  padding: 8px;
  background-color: #FF6B6B;
  border: 1px solid #FF6B6B;
  border-radius: 8px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 600;
  font-size: 0.75rem;
  text-transform: uppercase;
  color: var(--portex-white);
  cursor: pointer;
  transition: all 0.2s ease;
}

.eliminar-btn:hover {
  opacity: 0.8;
}

/* MENSAJE VACÍO */
.mensaje-vacio {
  padding: 40px;
  text-align: center;
  color: #999;
  margin-top: 50px;
}

.mensaje-vacio p {
  font-size: 1rem;
  font-weight: 600;
}

.mensaje-vacio .emoji {
  font-size: 2rem;
  margin-top: 10px;
}

/* BOTTOM NAVIGATION */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  max-width: 600px;
  margin: 0 auto;
  width: 100%;
  display: flex;
  justify-content: space-around;
  background-color: var(--portex-white);
  border-top: 1px solid #e0e0e0;
  padding: 10px 0;
  gap: 5px;
}

.nav-btn {
  flex: 1;
  background: none;
  border: none;
  padding: 10px 5px;
  font-size: 0.7rem;
  font-family: 'Montserrat', sans-serif;
  font-weight: 600;
  color: #999;
  cursor: pointer;
  text-align: center;
  text-transform: uppercase;
  transition: all 0.3s ease;
}

.nav-btn.active {
  color: var(--portex-green);
}

.nav-btn:hover {
  color: var(--portex-black);
}

/* VISTA CUENTA */
.section-cuenta {
  height: 100%;
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cuenta-container {
  width: 100%;
  max-width: 400px;
  text-align: center;
}

.cuenta-header {
  margin-bottom: 30px;
}

.cuenta-avatar {
  font-size: 4rem;
  margin: 0 auto 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--portex-green);
  width: 80px;
  height: 80px;
  border-radius: 50%;
  border: 3px solid var(--portex-black);
}

.cuenta-header h2 {
  font-size: 1.8rem;
  font-weight: 800;
  color: var(--portex-black);
  margin: 15px 0 5px 0;
}

.cuenta-rol {
  font-size: 0.85rem;
  color: #666;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.cuenta-datos {
  background-color: #f9f9f9;
  border: 2px solid var(--portex-black);
  border-radius: 15px;
  padding: 20px;
  margin-bottom: 30px;
  text-align: left;
}

.dato-item {
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #e0e0e0;
}

.dato-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.dato-item label {
  font-weight: 700;
  color: var(--portex-black);
  font-size: 0.9rem;
  display: block;
  margin-bottom: 5px;
}

.dato-item p {
  color: #555;
  font-size: 1rem;
  margin: 0;
}

.btn-cerrar-sesion {
  width: 100%;
  padding: 15px;
  background-color: #FF6B6B;
  border: 2px solid var(--portex-black);
  border-radius: 25px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  text-transform: uppercase;
  color: var(--portex-white);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-cerrar-sesion:hover {
  opacity: 0.8;
  transform: translateY(-2px);
}

/* Responsivo */
@media (max-width: 768px) {
}
</style>