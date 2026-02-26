<template>
  <div class="app-container">

    <!-- HEADER -->
    <div class="header">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
      <h1 class="title">BIENVENIDO A PORTEX</h1>
    </div>

    <!-- CONTENIDO DINÁMICO -->
    <div class="contenido">

      <!-- TAB PORTES -->
    <transition name="slide" mode="out-in">
    <div :key="tabActiva">
      <div v-if="tabActiva === 'portes'">

        <div v-if="portes.length > 0">
          <h2 class="subtitle">Portes Activos</h2>

          <div class="portes-list">
            <div v-for="porte in portes" :key="porte.id" class="porte-card" @click="abrirPorte(porte)">
              <div class="porte-header">
                <span class="porte-destino">📍 {{ porte.destino }}</span>
                <span class="porte-estado" :class="porte.estado">{{ porte.estado }}</span>
              </div>
              <div class="porte-info">
                <p>🕒 {{ formatearFecha(porte.fecha) }}</p>
              </div>

              <div class="barra-progreso-card">
                <div class="barra-relleno-card" :style="{ width: porte.progreso + '%'}"></div>
              </div>

              <p class="texto-progreso-card">{{ porte.progreso }}%</p>
              
            </div>
          </div>
        </div>

        <div v-else class="no-portes">
          <img
            src="/assets/Portex Camioneta.jpg"
            alt="No hay portes"
            class="no-portes-img"
            :class="{ moverCamioneta: animandoCamioneta }"
          />
          <p class="no-portes-text">
            Aún no tienes ningún porte
          </p>
        </div>

        <button class="primary-button" @click="animarYRedirigir">
          CALCULAR UN PRESUPUESTO
        </button>

      </div>

      <!-- TAB HISTORIAL -->
      <div v-else-if="tabActiva === 'historial'">
        <h2 class="subtitle">Historial</h2>
        <p>Próximamente historial de viajes 🚛</p>
      </div>

      <!-- TAB CUENTA -->
      <div v-else-if="tabActiva === 'cuenta'" class="cuenta-container">

        <div class="perfil-header">
          <img v-if="usuario?.avatar" :src="usuario.avatar" />
          <span v-else>👤</span>

          <h2 class="nombre-usuario">{{ usuario?.nombre || "Cliente" }} </h2>
          <p class="value">{{ usuario?.email }}</p>
          <p class="rol-usuario">Usuario</p>
        </div>

        <div class="info-card">
          <div class="info-item">
            <p class="label">Email:</p>
            <p class="value">user@portex.com</p>
          </div>

          <div class="divider"></div>

          <div class="info-item">
            <p class="label">Tipo de cuenta:</p>
            <p class="value">Cliente</p>
          </div>
        </div>

        <button class="changePass-button" @click="mostrarModalPassword = true">🔐 Cambiar contraseña</button>

        <button class="logout-button" @click="cerrarSesion">🚪 Cerrar sesión</button>

      </div>
    </div>
    
    </transition>
    </div>
    

    <!-- FONDO GEOMÉTRICO -->
    <div
      v-if="tabActiva === 'portes' && portes.length === 0"
      class="geometric-footer"
    >
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>

    <!-- NAVBAR INFERIOR -->
     
    <div class="bottom-nav" ref="navbar">
      <div class="nav-indicator" :style="{ width: '33.33%', transform: `translateX(${indicatorIndex * 100}%)` }"></div>

      <button ref="portes" :class="{ activo: tabActiva === 'portes' }" @click="cambiarTab('portes', $event)">
        🚛
        <span>Portes</span>
      </button>

      <button ref="historial" :class="{ activo: tabActiva === 'historial' }" @click="cambiarTab('historial', $event)">
        🕓
        <span>Historial</span>
      </button>

      <button ref="cuenta" :class="{ activo: tabActiva === 'cuenta' }" @click="cambiarTab('cuenta', $event)">

        👤
        <span>Cuenta</span>
      </button>
    </div>
    
    <!-- Modal para el cambio de contraseña-->

    <div v-if="mostrarModalPassword" class="modal-overlay">
      <div class="modal">
        <h3>Cambiar contraseña</h3>

        <input type="password" v-model="nuevaPassword" placeholder="Nueva contraseña" />
        <input type="password" v-model="confirmNuevaPassword" placeholder="Confirmar contraseña" />

        <button @click="guardarPassword">Guardar</button>
        <button @click="mostrarModalPassword = false">Cancelar</button>
      </div>
    </div>


    <!--Mosal para los portes-->
    <div v-if="mostrarModalPorte" class="modal-overlay">
      <div class="modal">
        <h3>Detalles del Porte</h3>

        <p><strong>Origen:</strong> {{  porteSeleccionado.origen }}</p>
        <p><strong>Destino:</strong> {{  porteSeleccionado.destino }}</p>
        <p><strong>Fecha:</strong> {{ formatearFecha(porteSeleccionado.fecha) }}</p>
        <p><strong>Estado:</strong> {{ porteSeleccionado.estado }}</p>
        <p><strong>Km:</strong> {{  porteSeleccionado.kmTotal }}</p>
        <p><strong>Precio:</strong> €{{ porteSeleccionado.precio }}</p>

        <div id="mapaPorte" style="height: 300px; margin-top: 15px;"></div>

        <button class="cerrarModalPorte" @click="mostrarModalPorte = false">Cerrar</button>
      </div>
      

    </div>

    <!-- Burbuja de contacto flotante -->

    <div class="burbujaDeContacto">
      <div class="menuContacto" :class="{ open: mostrarContacto}">
        <a href="tel:+34912345678">📞 Llamar</a>
        <a href="https://wa.me/34912345678">💬 WhatsApp</a>
      </div>

      <button class="botonContacto" @click.stop="mostrarContacto = !mostrarContacto">💬</button>

    </div>

  </div>
    

</template>

<script>
import {obtenerPortes} from "../utilidades/supabase";
import { logout } from "@/utilidades/auth";

export default {
  name: "PortexHome",

  data() {
    return {
      tabActiva: "portes",
      indicatorIndex: 0,
      portes: [],
      animandoCamioneta: false,
      usuario: null,
      mostrarModalPassword: false,
      nuevaPassword: "",
      confirmNuevaPassword: "",
      mostrarContacto: false,
      porteSeleccionado: null,
      mostrarModalPorte: false,
      cargando: true
    };
  },

  methods: {

    formatearFecha(fechaISO) {
      const fecha = new Date(fechaISO);
      return fecha.toLocaleString("es-ES", {
        day:"2-digit",
        month:"2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    },

    handleClickOutside(e){
      if (this.mostrarContacto && !this.$el.querySelector('.burbujaDeContacto').contains(e.target)){
        this.mostrarContacto = false;
      }
    },

    cerrarSesion() {
      if (confirm("¿Seguro que deseas cerrar sesión?")) {
        logout();
        this.$router.push({ name: "Login" });
      }
    },

    cambiarTab(tab) {
      this.tabActiva = tab;

      const posiciones = {
        portes: 0,
        historial: 1,
        cuenta: 2
      };
      this.indicatorIndex = posiciones[tab];
    },

    /**
     * Calcula la distancia entre dos puntos geograficos (Haversine)
     * retorna la distancia en km
     */

     calcularDistancia(lat1, lon1, lat2, lon2) {
      const R = 6371; //radio de la tierra en km
      const dlat = (lat2 - lat1) * Math.PI / 100;
      const dlon = (lon2 - lon1) * Math.PI / 100;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      return R * c;
     },

     /**
      * Obtiene nombre aproximado de ubicación desde coordenadas
      * (En producción se usaría Google Maps Geocoding API)
      */

      async obtenerNombreUbicacion(lat, lng) {
      // Por ahora retornamos coordenadas, en futuro usaremos Google Maps
      return `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
    },

    /**
     * Convierte estado de BD a formato de UI
     */
    mapearEstado(estadoDB) {
      const mapeo = {
        "pending": "pendiente",
        "in_progress": "en_progreso",
        "completed": "completado",
        "cancelled": "cancelado"
      };
      return mapeo[estadoDB] || estadoDB;
    },
    

    async fetchPortes() {
      this.cargando = true;
      try {
        const datosDB = await obtenerPortes();
        
        // Convertimos datos de BD al formato que espera la UI
        this.portes = await Promise.all(
          datosDB.map(async (trip) => {
            const distancia = this.calcularDistancia(
              trip.origin_lat,
              trip.origin_lng,
              trip.destination_lat,
              trip.destination_lng
            );

            return {
              id: trip.id,
              destino: await this.obtenerNombreUbicacion(trip.destination_lat, trip.destination_lng),
              origen: await this.obtenerNombreUbicacion(trip.origin_lat, trip.origin_lng),
              estado: this.mapearEstado(trip.status),
              fecha: trip.created_at,
              kmTotal: distancia.toFixed(1),
              precio: Number(trip.price),
              // Guardamos datos originales para acceso si es necesario
              _trip: trip
            };
          })
        );

        console.log("✅ Portes cargados desde Supabase:", this.portes);
      } catch (error) {
        console.error("❌ Error al obtener los portes:", error);
      } finally {
        this.cargando = false;
      }
    },

    animarYRedirigir() {
      this.animandoCamioneta = true;

      setTimeout(() => {
        this.$router.push({ name: "Presupuesto" });
      }, 800);
    },

    guardarPassword() {
      if (this.nuevaPassword.length < 6) {
        alert("Mínimo 6 caracteres");
        return;
      }

      if (this.nuevaPassword !== this.confirmNuevaPassword) {
        alert("Las contraseñas no coinciden");
        return;
      }

      alert("Contraseña actualizada correctamente");
      this.mostrarModalPassword = false;
      this.nuevaPassword = "";
      this.confirmNuevaPassword = "";
    },


    abrirPorte(portes) {
      this.porteSeleccionado = portes;
      this.mostrarModalPorte = true;

      //Mapa
      this.$nextTick(() =>{
        const map = new google.maps.Map(
          document.getElementById("mapaPorte"),
          {
            zoom: 7,
            center: { lat: 40.4168, lng: -3.7038 } // Coordenadas de Madrid
          }
        );

        const directionsService = new google.maps.DirectionsService();
        const directionsRenderer = new google.maps.DirectionsRenderer();

        directionsRenderer.setMap(map);

        directionsService.route({
          origin: portes.origen,
          destination: portes.destino,
          travelMode: google.maps.TravelMode.DRIVING
        }, (result, status) => {
          if (status === "OK") {
            directionsRenderer.setDirections(result);            
          }
        });
      });
    },
  },

  created() {
    this.fetchPortes();

    const user = localStorage.getItem("usuario");
    if (user) {
      this.usuario = JSON.parse(user);
    }
  },

  mounted(){
    document.addEventListener("click", this.handleClickOutside);
  },
  beforeUnmount() {
    document.removeEventListener("click", this.handleClickOutside);
  }
};
</script>

<style scoped>

/* Modal de cambio de contraseña */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;  /* 👈 clave */
}

.modal {
  background: white;
  padding: 20px;
  border-radius: 15px;
  width: 85%;
  max-width: 350px;
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Montserrat', sans-serif;
  position: relative;
  min-height: 100vh;
  overflow-x: hidden;
}

.header {
  text-align: center;
  padding: 20px 0;
}

.logo {
  max-width: 150px;
}

.title {
  font-size: 1rem;
  font-weight: 800;
}

.contenido {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  position: relative;
  z-index: 2;
  padding-bottom: 100px; /* para que no choque con navbar */
}

.subtitle {
  margin-bottom: 15px;
  font-weight: 700;
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 70px;
  background: white;
  display: flex;
  justify-content: space-around;
  align-items: center;
  border-top: 1px solid #eee;
  z-index: 100;
}

.bottom-nav {
  position: fixed;
  overflow: hidden;   /* 👈 evita que el indicador se salga */
}

/* Estilos para los botones de navegación */
.bottom-nav button {
  background: none;
  border: none;
  font-family: 'Montserrat', sans-serif;
  font-weight: 600;
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: #999;
  cursor: pointer;
  flex: 1;
  transition: color 0.3s ease;
}

.bottom-nav button.activo {
  color: #7EDB76;
}

.nav-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 4px;
  background-color: #7EDB76;
  transition: all 0.3s ease;
}

.no-portes {
  text-align: center;
}

.no-portes-img {
  width: clamp(200px, 80%, 350px);
  margin: 20px auto;
}

.primary-button {
  width: 100%;
  padding: 15px;
  background-color: #7EDB76;
  border: 2px solid black;
  border-radius: 30px;
  font-weight: 800;
  margin-top: 15px;
}

.moverCamioneta {
  animation: moverIzquierda 0.8s ease forwards;
}

@keyframes moverIzquierda {
  0% { transform: translateX(0); }
  100% { transform: translateX(-300px); opacity: 0; }
}

.geometric-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 35vh; /* Ocupa el 35% inferior */
  z-index: 1;
  pointer-events: none; /* Para que no interfiera con clicks si hay algo */
}


/* Fade de aparición */
@keyframes fadeInBg {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Triángulo verde central */
.triangle-green-center {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 150px solid transparent;
  border-right: 150px solid transparent;
  border-bottom: 250px solid #7EDB76;
  z-index: 3;
}

/* Triángulos negros decorativos laterales */
.triangle-black-left {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 0;
  border-right: 150px solid transparent;
  border-bottom: 150px solid black;
  z-index: 2;
}

.triangle-black-right {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 0;
  height: 0;
  border-left: 150px solid transparent;
  border-bottom: 150px solid black;
  z-index: 2;
}


.triangle-black-right {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 0;
  height: 0;

  border-left: 18vw solid transparent;
  border-bottom: 20vh solid rgba(0, 0, 0, 0.9);
  
}

/* Movimiento sutil */
@keyframes moverSuave {
  from {
    transform: translateY(0px);
  }
  to {
    transform: translateY(-10px);
  }
}

.cuenta-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.perfil-header {
  text-align: center;
  margin-top: 20px;
}

.avatar {
  width: 80px;
  height: 80px;
  background: #f0f0f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  margin: 0 auto 10px auto;
  border: 3px solid black;
}

.avatar img {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
}

.nombre-usuario {
  font-weight: 800;
  margin: 0;
}

.rol-usuario {
  font-size: 0.8rem;
  letter-spacing: 2px;
  color: gray;
  margin: 0;
}

.info-card {
  width: 100%;
  max-width: 350px;
  background: #f5f5f5;
  padding: 20px;
  border-radius: 20px;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}

.info-item {
  text-align: left;
}

.label {
  font-weight: 700;
  margin: 0;
}

.value {
  margin: 5px 0;
  color: #444;
}

.divider {
  height: 1px;
  background: #ddd;
  margin: 15px 0;
}

.logout-button {
  width: 100%;
  max-width: 350px;
  padding: 15px;
  background-color: #ff5e5e;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  color: white;
  cursor: pointer;
  transition: 0.2s ease;
}

.logout-button:hover {
  transform: scale(1.02);
}

.changePass-button {
  width: 100%;
  max-width: 350px;
  padding: 15px;
  background-color: #7EDB76;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  color: white;
  cursor: pointer;
  transition: 0.2s ease;
}

.changePass-button:hover {
  transform: scale(1.02);
}

/* Transiciones para cambio de panel*/
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from {
  opacity: 0;
  transform: translateX(30px);
}

.slide-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}

/* Burbuja de contacto */
.burbujaDeContacto {
  position: fixed;
  bottom: 90px; /* arriba de la navbar */
  right: 20px;
  z-index: 999;
}

.botonContacto {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: none;
  background-color: #25D366;
  font-size: 24px;
  cursor: pointer;
  box-shadow: 0 5px 15px rgba(0,0,0,0.2);
  transition: all 0.3s ease;
  animation: pulso 2s infinite;
}

.botonContacto:hover {
  transform: scale(1.1);
}

/* Cuando está abierto */
.botonContacto.activo {
  transform: rotate(45deg) scale(1.05);
  animation: none;
}

@keyframes pulso {
  0% {
    box-shadow: 0 0 0 0 rgba(37, 211, 102, 0.6);
  }
  70% {
    box-shadow: 0 0 0 15px rgba(37, 211, 102, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(37, 211, 102, 0);
  }
}

.menuContacto {
  position: absolute;
  bottom: 75px;
  right: 0;
  background: white;
  border-radius: 15px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  opacity: 0;
  transform: translateY(20px) scale(0.8);
  pointer-events: none;
  transition: all 0.3s ease;
  box-shadow: 0 8px 25px rgba(0,0,0,0.2);
}

.menuContacto.open {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.menuContacto a {
  text-decoration: none;
  color: black;
  font-weight: 600;
  transition: 0.2s ease;
}

.menuContacto a:hover {
  transform: translateX(5px);
  color: #25D366;
}

/* Estilos para porte activo */
.portes-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.porte-card {
  background: white;
  border-radius: 18px;
  padding: 18px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.08);
  border-left: 5px solid #7EDB76;
  transition: transform 0.2s ease;
}

.porte-card:hover {
  transform: translateY(-3px);
}

.porte-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.porte-destino {
  font-weight: 700;
}

.porte-estado {
  font-size: 0.8rem;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 20px;
  text-transform: capitalize;
}

.porte-estado.pendiente {
  background: #fff3cd;
  color: #856404;
}

.porte-estado.completado {
  background: #d4edda;
  color: #155724;
}

.porte-estado.cancelado {
  background: #f8d7da;
  color: #721c24;
}

/*Barra de progreso*/
.barra-progreso-card {
  width: 100%;
  height: 6px;
  background: #eee;
  border-radius: 20%;
  overflow: hidden;
  margin-top: 10px;
}

.barra-relleno-card {
  height: 100%;
  background: #7EDB76;
  width: 0%;
  transition: width 0.3s ease;
}

.texto-progreso-card {
  font-size: 0.75rem;
  font-weight: 600;
  text-align: right;
  color: #555;
  margin-top: 4px;
}

</style>