<script setup>
// 1. IMPORTACIONES SIEMPRE ARRIBA DEL TODO
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();

// --- VARIABLES ---
const selected = ref("M");
const origen = ref("");
const destino = ref("");
const queEnvia = ref("");
const camionCompleto = ref(false);
const cargando = ref(false);

// Referencias a los elementos HTML (inputs) para el autocompletado
const inputOrigenRef = ref(null);
const inputDestinoRef = ref(null);

// --- FUNCIONES ---
function select(tipo) {
  selected.value = tipo;
}

function toggleCamionCompleto() {
  camionCompleto.value = !camionCompleto.value;
  if (camionCompleto.value) {
    queEnvia.value = ""; 
  }
}

const puedeCalcular = computed(() => {
  if (cargando.value) return false;
  if (!origen.value || !destino.value) return false;
  if (!camionCompleto.value && !queEnvia.value) return false;
  return true;
});

// --- INICIALIZAR GOOGLE AUTOCOMPLETE ---
onMounted(() => {
  // Verificamos si Google Maps cargó
  if (typeof google !== "undefined" && google.maps && google.maps.places) {
    
    // 1. Configurar Autocompletado para ORIGEN
    const autocompleteOrigen = new google.maps.places.Autocomplete(inputOrigenRef.value, {
      types: ['geocode'], 
      componentRestrictions: { country: "es" } 
    });

    // Escuchar cuando el usuario selecciona una dirección
    autocompleteOrigen.addListener("place_changed", () => {
      const place = autocompleteOrigen.getPlace();
      if (place.formatted_address) {
        origen.value = place.formatted_address;
      }
    });

    // 2. Configurar Autocompletado para DESTINO
    const autocompleteDestino = new google.maps.places.Autocomplete(inputDestinoRef.value, {
      types: ['geocode'],
      componentRestrictions: { country: "es" }
    });

    autocompleteDestino.addListener("place_changed", () => {
      const place = autocompleteDestino.getPlace();
      if (place.formatted_address) {
        destino.value = place.formatted_address;
      }
    });

  } else {
    console.warn("Google Maps API no está cargada o falta la librería 'places'.");
  }
});

// --- CALCULAR PRESUPUESTO ---
function calcularPresupuesto() {
  if (!puedeCalcular.value) return;

  if (typeof google === "undefined" || !google.maps) {
    alert("Error: La API de Google Maps no está lista.");
    return;
  }

  cargando.value = true;
  const service = new google.maps.DirectionsService();

  service.route(
    {
      origin: origen.value,
      destination: destino.value,
      travelMode: google.maps.TravelMode.DRIVING,
    },
    (result, status) => {
      cargando.value = false;
      if (status === google.maps.DirectionsStatus.OK) {
        const metros = result.routes[0].legs[0].distance.value;
        const km = (metros / 1000).toFixed(2);

        router.push({
          name: "Calculo",
          query: {
            km,
            tipo: selected.value,
            origen: origen.value,
            destino: destino.value
          },
        });
      } else {
        alert("No se pudo calcular la ruta. Verifica las direcciones.");
      }
    }
  );
}
</script>

<template>
  
    <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
    <h1 class="Titulo">Calcula tu presupuesto</h1>

    <div class="container glass-card">
      <div class="cocheP" @click="select('P')" data-size="P">
        <img src="/assets/PortexCoche.png" alt="">
        <h3 class="descripcion">Pequeño</h3>
      </div>

      <div class="cocheM" @click="select('M')" data-size="M">
        <img src="/assets/PortexCoche.png" alt="">
        <h3 class="descripcion">Mediano</h3>
      </div>

      <div class="cocheG" @click="select('G')" data-size="G">
        <img src="/assets/PortexCoche.png" alt="">
        <h3 class="descripcion">Grande</h3>
      </div>

      <!-- MARCO VERDE ANIMADO -->
      <div class="selector" :class="'pos-' + selected"></div>
    </div>


<div class="zonaEnvio">
  <div class="input-wrapper">
    <label class="label-float">Origen</label>
    <input 
      ref="inputOrigenRef" 
      v-model="origen" 
      type="text" 
      class="modern-input"
      placeholder=" " 
    />
  </div>

  <div class="input-wrapper">
    <label class="label-float">Destino</label>
    <input 
      ref="inputDestinoRef" 
      v-model="destino" 
      type="text" 
      class="modern-input"
      placeholder=" " 
    />
  </div>
</div>
<div class="porte">
  <h2 class="quePorta">¿Qué vas a enviar?</h2>

  <input
    type="text"
    v-model="queEnvia"
    :disabled="camionCompleto"
    :class="{ deshabilitadoPorCamionCompleto: camionCompleto }"
    class="modern-input"
    placeholder="Ej: Muebles, Cajas, etc."
  />

  <button
    class="camionCompletoBtn"
    @click="toggleCamionCompleto"
    :class="{ activo: camionCompleto }"
  >
    <span v-if="camionCompleto">✅ Camión completo</span>
    <span v-else>🚛 Camión completo</span>
  </button>
</div>

<div class="calcularPresupuestoDiv">
  <button
    class="calcularPresupuestoBtn shimmer-btn"
    @click="calcularPresupuesto"
    :disabled="!puedeCalcular"
  >
    CALCULAR PRESUPUESTO
  </button>
</div>



</template>


<style scoped>

/* ------- RESET GENERAL ------- */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: "Montserrat", sans-serif;
  -webkit-tap-highlight-color: transparent;
}

body {
  background: #f8f9fa;
}

.glass-card {
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.05);
}

/* ------- LOGO ------- */
.logo {
  display: block;
  width: 140px;
  margin: 25px auto 10px auto;
  border-radius: 20px;
}

/* ------- TÍTULO ------- */
.Titulo {
  text-align: center;
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: 1px;
  margin-bottom: 30px;
  color: #333;
}

/* ------- CONTENEDOR VEHÍCULOS ------- */
.container {
  position: relative;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 15px 10px;
  border-radius: 25px;
  width: 90%;
  max-width: 500px;
  margin: 0 auto 30px auto;
}

/* Caja con vehículos */
.container > div {
  z-index: 10;
  text-align: center;
  padding: 10px;
  border-radius: 18px;
  transition: 0.2s;
  cursor: pointer;
  flex: 1;
}

.container img {
  transition: transform 0.2s;
}

.cocheP img {
  width: 60px;
}

.cocheM img {
  width: 80px;
}

.cocheG img {
  width: 100px;
}

.container > div:hover img {
  transform: scale(1.1);
}

/* ------- ANIMACIÓN DEL MARCO VERDE ------- */
.selector {
  position: absolute;
  top: 5px;
  left: 5px;
  width: calc((100% - 10px) / 3);
  height: calc(100% - 10px);
  background: rgba(126, 219, 118, 0.2);
  border: 2px solid #7EDB76;
  border-radius: 20px;
  pointer-events: none;
  transition: transform 0.35s cubic-bezier(0.25, 0.8, 0.25, 1);
  box-shadow: 0 4px 15px rgba(126, 219, 118, 0.3);
}

/* POSICIONES PERFECTAS */
.pos-P { transform: translateX(0%); }
.pos-M { transform: translateX(100%); }
.pos-G { transform: translateX(200%); }


/* ------- DESCRIPCIÓN ------- */
.descripcion {
  margin-top: 8px;
  font-weight: 700;
  font-size: 0.9rem;
  color: #444;
}

/* ------- ZONA ORIGEN / DESTINO ------- */
.zonaEnvio {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 90%;
  max-width: 500px;
  margin: 0 auto;
}

.input-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
}

.label-float {
  font-size: 0.85rem;
  font-weight: 700;
  color: #666;
  margin-bottom: 8px;
  margin-left: 4px;
}

.modern-input {
  width: 100%;
  padding: 16px 20px;
  font-size: 1rem;
  border: 2px solid #eee;
  border-radius: 16px;
  outline: none;
  transition: all 0.3s ease;
  background: white;
  color: #333;
}

.modern-input:focus {
  border-color: #7EDB76;
  box-shadow: 0 0 0 4px rgba(126, 219, 118, 0.15);
}

/* SECCIÓN ¿QUÉ VAS A ENVIAR? */
.porte {
  margin-top: 40px;
  width: 90%;
  max-width: 500px;
  margin-left: auto;
  margin-right: auto;
  text-align: center;
}

.porte .quePorta {
  font-size: 1.2rem;
  font-weight: 800;
  margin-bottom: 15px;
  color: #333;
}

.porte input.deshabilitadoPorCamionCompleto {
  opacity: 0.5;
  background: #f0f0f0;
  cursor: not-allowed;
}

.camionCompletoBtn {
  margin-top: 20px;
  background: white;
  color: #333;
  border: 2px solid #eee;
  border-radius: 16px;
  font-size: 0.95rem;
  font-weight: 700;
  padding: 12px 24px;
  cursor: pointer;
  transition: all 0.22s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.camionCompletoBtn:hover {
  background: #f9f9f9;
  transform: translateY(-2px);
}

.camionCompletoBtn.activo {
  background: #e8f5e9;
  border-color: #7EDB76;
  color: #2e7d32;
  box-shadow: 0 4px 12px rgba(46, 125, 50, 0.15);
}

/* BOTÓN CALCULAR */
.calcularPresupuestoDiv {
  margin-top: 40px;
  text-align: center;
  padding-bottom: 40px;
}

.calcularPresupuestoBtn {
  background-color: #7EDB76;
  color: #000;
  border: none;
  font-size: 1.1rem;
  font-weight: 800;
  padding: 18px 40px;
  border-radius: 30px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  box-shadow: 0 10px 25px -5px rgba(126, 219, 118, 0.5);
  width: 90%;
  max-width: 400px;
  letter-spacing: 1px;
}

.calcularPresupuestoBtn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
  box-shadow: none;
  opacity: 0.7;
}

.calcularPresupuestoBtn:not(:disabled):hover {
  transform: translateY(-3px);
  box-shadow: 0 15px 30px -5px rgba(126, 219, 118, 0.6);
}

.calcularPresupuestoBtn:active {
  transform: scale(0.98);
}

.shimmer-btn:not(:disabled) {
  background: linear-gradient(90deg, #7EDB76 0%, #a5f09e 50%, #7EDB76 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

@media (max-width: 480px) {
  .Titulo {
    font-size: 1.3rem;
  }

  .cocheP img {
    width: 45px;
  }

  .cocheM img {
    width: 60px;
  }

  .cocheG img {
    width: 75px;
  }
}

</style>
