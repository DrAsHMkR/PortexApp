<script setup>
import { useRoute, useRouter } from "vue-router";
import { ref, onMounted } from "vue";
import { crearPorte } from "../utilidades/supabase";
import { getCurrentUser } from "../utilidades/auth";


const route = useRoute();
const router = useRouter();


const origen = route.query.origen || "";
const destino = route.query.destino || "";

// 🔹 Datos desde Home
const kmTrayecto = parseFloat(route.query.km) || 0;
const tipoVehiculo = route.query.tipo || "M"; // M por defecto

// 🔹 Simulación KM desde el camión al origen (editable)
const kmCamionAOrigen = ref(12); 
// 🚨 Cambialo con el radar cuando lo tengas: ej. kmCamionAOrigen.value = distanciaGPS;

// 🔹 Distancia total
const kmTotal = ref(0);

// 🔹 Precio final
const precio = ref(0);

// 🔹 Estado de pantalla de carga
const cargando = ref(true);

//🔹 Coordenadas obtenidas de Geocoding
const coordenadasOrigen = ref({ lat: 0, lng: 0 });
const coordenadasDestino = ref({ lat: 0, lng: 0 });


// 🔹 Tarifas según vehículo
const tarifas = {
  P: 4,   // Pequeño
  M: 5.5, // Mediano
  G: 8    // Grande
};



/**
 * Convierte una dirección a coordenadas usando Google Geocoding API
 */
async function obtenerCoordenadas(direccion) {
  try {
    if (typeof google === "undefined" || !google.maps) {
      console.warn("Google Maps API no disponible");
      return { lat: 0, lng: 0 };
    }

    const geocoder = new google.maps.Geocoder();
    return new Promise((resolve, reject) => {
      geocoder.geocode({ address: direccion }, (results, status) => {
        if (status === "OK" && results[0]) {
          resolve({
            lat: results[0].geometry.location.lat(),
            lng: results[0].geometry.location.lng()
          });
        } else {
          reject(`Geocoding error: ${status}`);
        }
      });
    });
  } catch (error) {
    console.error("Error en Geocoding:", error);
    return { lat: 0, lng: 0 };
  }
}

// --- CALCULAR PRESUPUESTO ---
onMounted(async () => {
  const tarifa = tarifas[tipoVehiculo] || tarifas.M;

  // Obtener coordenadas reales
  coordenadasOrigen.value = await obtenerCoordenadas(origen);
  coordenadasDestino.value = await obtenerCoordenadas(destino);

  kmTotal.value = (kmCamionAOrigen.value + kmTrayecto).toFixed(2);
  precio.value = Number(kmTotal.value * tarifa).toFixed(0);

  setTimeout(() => {
    cargando.value = false;
  }, 2000);
});

// --- Guardar porte ---
async function aceptarPorte() {
  const usuario = getCurrentUser();

  if (!usuario) {
    alert("Debes iniciar sesión para crear un porte.");
    return;
  }

  const nuevoPorte = {
    client_id: usuario.id,
    origin_name: origen || null,
    destination_name: destino || null,
    origin_lat: coordenadasOrigen.value.lat,
    origin_lng: coordenadasOrigen.value.lng,
    destination_lat: coordenadasDestino.value.lat,
    destination_lng: coordenadasDestino.value.lng,
    status: "pending",
    price: Number(precio.value)
  };

  const porteCreado = await crearPorte(nuevoPorte);

  if (porteCreado) {
    alert("¡Su porte fue creado correctamente! 🚚");
    router.push({ name: "Inicio" });
  } else {
    alert("Error al crear el porte.");
  }
}

function volverInicio() {
  router.push({ name: "Inicio" });
}
</script>


<template>
  <div class="calculo">

    <!-- PANTALLA COMPLETA DE CARGA -->
    <div v-if="cargando" class="cargandoPantalla">
      <div class="loader-circle"></div>
      <h1>Calculando...</h1>
      <p>Buscando la mejor ruta para ti</p>
    </div>

    <!-- RESULTADO FINAL -->
    <div v-else class="resultado-container glass-card">
      <div class="success-icon">✅</div>
      <h1>¡Presupuesto Listo!</h1>

      <div class="stats-grid">
        <div class="stat-item">
          <span class="label">Distancia Camión</span>
          <span class="value">{{ kmCamionAOrigen }} km</span>
        </div>
        <div class="stat-item">
          <span class="label">Trayecto</span>
          <span class="value">{{ kmTrayecto }} km</span>
        </div>
        <div class="stat-item full">
          <span class="label">Distancia Total</span>
          <span class="value highlight">{{ kmTotal }} km</span>
        </div>
      </div>

      <div class="price-container">
        <p class="price-label">Precio Estimado</p>
        <h2 class="price-value">€{{ precio }}</h2>
      </div>

      <div class="actions">
        <button class="aceptarPorte shimmer-btn" @click="aceptarPorte">
          ACEPTAR PORTE
        </button>
        <button class="volverAlInicio" @click="volverInicio">
          Cancelar
        </button>
      </div>
    </div>
  </div>
</template>


<style>
.loader-circle {
  width: 50px;
  height: 50px;
  border: 5px solid rgba(126, 219, 118, 0.3);
  border-top-color: #7EDB76;
  border-radius: 50%;
  animation: spin 1s infinite linear;
  margin-bottom: 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

:root {
  --portex-green: #7EDB76;
  --portex-black: #000000;
  --portex-white: #ffffff;
}

.calculo {
  font-family: 'Montserrat', sans-serif;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f8f9fa;
  padding: 20px;
}

.glass-card {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 10px 40px rgba(0,0,0,0.08);
  border-radius: 30px;
  padding: 40px 30px;
  width: 100%;
  max-width: 400px;
  text-align: center;
  animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

.cargandoPantalla {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
}

.cargandoPantalla h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: #333;
  margin-bottom: 5px;
}

.cargandoPantalla p {
  color: #888;
}

.success-icon {
  font-size: 3rem;
  margin-bottom: 15px;
  animation: bounce 1s infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.resultado-container h1 {
  font-size: 1.6rem;
  font-weight: 800;
  color: #333;
  margin-bottom: 30px;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 30px;
}

.stat-item {
  background: #f9f9f9;
  padding: 15px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.stat-item.full {
  grid-column: span 2;
  background: #e8f5e9;
}

.label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #888;
  text-transform: uppercase;
}

.value {
  font-size: 1.1rem;
  font-weight: 700;
  color: #333;
}

.value.highlight {
  color: #2e7d32;
}

.price-container {
  margin-bottom: 30px;
}

.price-label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #888;
  margin-bottom: 5px;
}

.price-value {
  font-size: 3rem;
  font-weight: 800;
  color: #333;
  line-height: 1;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.aceptarPorte {
  width: 100%;
  padding: 16px;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  font-size: 1rem;
  cursor: pointer;
  color: #000;
  box-shadow: 0 10px 20px rgba(126, 219, 118, 0.3);
  transition: transform 0.2s;
}

.aceptarPorte:active {
  transform: scale(0.98);
}

.shimmer-btn {
  background: linear-gradient(90deg, #7EDB76 0%, #a5f09e 50%, #7EDB76 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.volverAlInicio {
  background: transparent;
  border: none;
  color: #888;
  font-weight: 600;
  cursor: pointer;
  padding: 10px;
}

.volverAlInicio:hover {
  color: #333;
}
</style>
