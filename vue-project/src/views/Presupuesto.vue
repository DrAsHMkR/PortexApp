<script setup>
// 1. IMPORTACIONES SIEMPRE ARRIBA DEL TODO
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { RouteName } from "../utilidades/constantes.js";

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
  <div class="presupuesto-page">

    <div class="header">
      <button class="btn-volver" @click="router.push({ name: RouteName.INICIO })">
        ← Volver
      </button>
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
      <div class="header-spacer"></div>
    </div>

    <h1 class="titulo">Calcula tu presupuesto</h1>

    <div class="vehiculos-container">
      <div class="vehiculo" @click="select('P')">
        <img src="/assets/PortexCoche.png" alt="Pequeño" />
        <span class="vehiculo-label">Pequeño</span>
      </div>
      <div class="vehiculo" @click="select('M')">
        <img src="/assets/PortexCoche.png" alt="Mediano" />
        <span class="vehiculo-label">Mediano</span>
      </div>
      <div class="vehiculo" @click="select('G')">
        <img src="/assets/PortexCoche.png" alt="Grande" />
        <span class="vehiculo-label">Grande</span>
      </div>
      <div class="selector" :class="'pos-' + selected"></div>
    </div>

    <div class="form-wrapper">

      <div class="campo">
        <label class="campo-label">Origen</label>
        <input
          ref="inputOrigenRef"
          v-model="origen"
          type="text"
          class="campo-input"
          placeholder="Indica el origen"
        />
      </div>

      <div class="campo">
        <label class="campo-label">Destino</label>
        <input
          ref="inputDestinoRef"
          v-model="destino"
          type="text"
          class="campo-input"
          placeholder="Indica el destino"
        />
      </div>

      <div class="campo">
        <label class="campo-label">¿Qué vas a enviar?</label>
        <input
          type="text"
          v-model="queEnvia"
          :disabled="camionCompleto"
          class="campo-input"
          :class="{ deshabilitado: camionCompleto }"
          placeholder="Indica el contenido"
        />
        <button
          class="btn-camion-completo"
          :class="{ activo: camionCompleto }"
          @click="toggleCamionCompleto"
        >
          {{ camionCompleto ? '✓ Camión completo' : 'Camión completo' }}
        </button>
      </div>

      <button
        class="btn-calcular"
        @click="calcularPresupuesto"
        :disabled="!puedeCalcular"
      >
        {{ cargando ? 'Calculando...' : 'Calcular Presupuesto' }}
      </button>

    </div>
  </div>

  <div>
    <label class="labelDestino">Destino</label>
    <input 
      ref="inputDestinoRef" 
      v-model="destino" 
      type="text" 
      placeholder="Indica el destino" 
    />
  </div>
<div class="porte">
  <h2 class="quePorta">¿Qué vas a enviar?</h2>

  <input
    type="text"
    v-model="queEnvia"
    :disabled="camionCompleto"
    placeholder="Indica el contenido"
  />

  <button
    class="camionCompletoBtn"
    @click="toggleCamionCompleto"
    :class="{ activo: camionCompleto }"
  >
    Camión completo
  </button>
</div>

<div class="calcularPresupuestoDiv">
  <button
    class="calcularPresupuestoBtn"
    @click="calcularPresupuesto"
    :disabled="!puedeCalcular"
  >
    Calcular Presupuesto
  </button>
</div>



</template>


<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

.presupuesto-page {
  min-height: 100vh;
  background: #fff;
  font-family: 'Montserrat', sans-serif;
  padding-bottom: 48px;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
}

.header-spacer {
  width: 90px;
}

.logo {
  width: 120px;
  height: auto;
}

.btn-volver {
  background: none;
  border: 2px solid #000;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  padding: 8px 18px;
  cursor: pointer;
  color: #000;
  transition: background-color 0.2s;
  white-space: nowrap;
}

.btn-volver:hover {
  background-color: #f2f2f2;
}

.titulo {
  text-align: center;
  font-size: 1.4rem;
  font-weight: 800;
  letter-spacing: 2px;
  margin: 0 0 20px 0;
  text-transform: uppercase;
}

.vehiculos-container {
  position: relative;
  display: flex;
  justify-content: space-around;
  align-items: center;
  background: #efefef;
  border: 2px solid #000;
  border-radius: 22px;
  padding: 16px 10px;
  width: 90%;
  max-width: 480px;
  margin: 0 auto 28px auto;
  box-shadow: 4px 4px 0 #000;
}

.vehiculo {
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 16px;
  cursor: pointer;
  transition: 0.2s;
}

.vehiculo img {
  width: 72px;
  height: auto;
}

.vehiculo-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: #000;
}

.selector {
  position: absolute;
  top: 8px;
  left: 0;
  width: calc(100% / 3);
  height: calc(100% - 16px);
  border: 3px solid #7EDB76;
  border-radius: 18px;
  pointer-events: none;
  transition: transform 0.3s ease;
}

.pos-P { transform: translateX(0%); }
.pos-M { transform: translateX(100%); }
.pos-G { transform: translateX(200%); }

/* ---- FORMULARIO ---- */
.form-wrapper {
  width: 90%;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo-label {
  font-size: 0.9rem;
  font-weight: 700;
  color: #000;
}

.campo-input {
  width: 100%;
  padding: 14px 18px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.95rem;
  border: 2px solid #000;
  border-radius: 30px;
  outline: none;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}

.campo-input:focus {
  border-color: #7EDB76;
  box-shadow: 0 0 0 3px rgba(126, 219, 118, 0.25);
}

.campo-input.deshabilitado {
  background: #f2f2f2;
  color: #999;
  cursor: not-allowed;
}

.btn-camion-completo {
  align-self: flex-start;
  background: #fff;
  border: 2px solid #000;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  padding: 8px 20px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-camion-completo.activo {
  background-color: #7EDB76;
}

.btn-calcular {
  width: 100%;
  padding: 16px;
  background-color: #7EDB76;
  border: 2px solid #000;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 800;
  font-size: 1rem;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #000;
  cursor: pointer;
  box-shadow: 0 4px 0 rgba(0,0,0,0.5);
  transition: transform 0.1s ease;
  margin-top: 8px;
}

.btn-calcular:active {
  transform: translateY(3px);
  box-shadow: none;
}

.btn-calcular:disabled {
  background-color: #d4d4d4;
  border-color: #aaa;
  color: #888;
  cursor: not-allowed;
  box-shadow: none;
}

@media (max-width: 480px) {
  .titulo {
    font-size: 1.1rem;
  }

  .vehiculo img {
    width: 56px;
  }

  .campo-input {
    padding: 12px 16px;
    font-size: 0.9rem;
  }
}
</style>
