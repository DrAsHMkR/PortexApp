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
    <transition name="fade-slide" mode="out-in">
    <div :key="tabActiva" class="tab-content">
      <div v-if="tabActiva === 'portes'">

        <div v-if="portesActivos.length > 0">
          <h2 class="subtitle">Portes Activos</h2>

          <div class="portes-list">
            <div 
              v-for="(porte, index) in portesActivos" 
              :key="porte.id" 
              class="porte-card glass-card" 
              :style="{ animationDelay: `${index * 0.1}s` }"
              @click="abrirPorte(porte)"
            >
              <div class="porte-header">
                <span class="porte-destino">📍 {{ porte.destino }}</span>
                <span class="porte-estado" :class="porte.estado">{{ porte.estado === 'en_progreso' ? 'En camino' : porte.estado }}</span>
              </div>
              <div class="porte-info">
                <p>🕒 {{ formatearFecha(porte.fecha) }}</p>
              </div>
              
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

        <button class="primary-button shimmer-btn" @click="animarYRedirigir">
          CALCULAR UN PRESUPUESTO
        </button>

      </div>

      <!-- TAB HISTORIAL -->
      <div v-else-if="tabActiva === 'historial'">
        <h2 class="subtitle">Historial</h2>
        <div v-if="portesHistorial.length > 0" class="portes-list">
          <div 
            v-for="(porte, index) in portesHistorial" 
            :key="porte.id" 
            class="porte-card glass-card"
            :style="{ animationDelay: `${index * 0.1}s` }"
            @click="abrirPorte(porte)"
          >
            <div class="porte-header">
              <span class="porte-destino">📍 {{ porte.destino }}</span>
              <span class="porte-estado" :class="porte.estado">{{ porte.estado }}</span>
            </div>
            <div class="porte-info">
              <p>🕒 {{ formatearFecha(porte.fecha) }}</p>
            </div>
          </div>
        </div>
        <div v-else class="empty-state">
          <p>No hay viajes completados todavía.</p>
        </div>
      </div>

      <!-- TAB CUENTA -->
      <div v-else-if="tabActiva === 'cuenta'" class="cuenta-container">

        <div class="perfil-header">
          <div class="avatar-circle">
            <img v-if="usuario?.avatar" :src="usuario.avatar" />
            <span v-else>👤</span>
          </div>
        </div>

        <div class="info-card glass-card">
          <div class="info-item">
            <p class="label">Email</p>
            <p class="value">{{ usuario?.email || "-" }}</p>
          </div>

          <div class="divider"></div>

          <div class="info-item">
            <p class="label">Tipo de cuenta</p>
            <p class="value">{{ usuario?.role || "-" }}</p>
          </div>
        </div>

        <button class="changePass-button glass-btn" @click="mostrarModalPassword = true">🔐 Cambiar contraseña</button>

        <button class="logout-button glass-btn danger" @click="cerrarSesion">🚪 Cerrar sesión</button>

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
     
    <div class="bottom-nav-container">
      <div class="bottom-nav glass-nav" ref="navbar">
        <div class="nav-indicator" :style="{ width: '33.33%', transform: `translateX(${indicatorIndex * 100}%)` }"></div>

        <button ref="portes" :class="{ activo: tabActiva === 'portes' }" @click="cambiarTab('portes', $event)">
          <span class="nav-icon">🚛</span>
          <span class="nav-label">Portes</span>
        </button>

        <button ref="historial" :class="{ activo: tabActiva === 'historial' }" @click="cambiarTab('historial', $event)">
          <span class="nav-icon">🕓</span>
          <span class="nav-label">Historial</span>
        </button>

        <button ref="cuenta" :class="{ activo: tabActiva === 'cuenta' }" @click="cambiarTab('cuenta', $event)">
          <span class="nav-icon">👤</span>
          <span class="nav-label">Cuenta</span>
        </button>
      </div>
    </div>
    
    <!-- Modal para el cambio de contraseña-->

    <div v-if="mostrarModalPassword" class="modal-overlay glass-overlay">
      <div class="modal glass-card">
        <h3>Cambiar contraseña</h3>

        <div class="input-group">
          <input type="password" v-model="nuevaPassword" placeholder="Nueva contraseña" class="modern-input" />
        </div>
        <div class="input-group">
          <input type="password" v-model="confirmNuevaPassword" placeholder="Confirmar contraseña" class="modern-input" />
        </div>

        <div class="modal-actions">
          <button class="primary-button small" @click="guardarPassword">Guardar</button>
          <button class="secondary-button small" @click="mostrarModalPassword = false">Cancelar</button>
        </div>
      </div>
    </div>


    <!--Mosal para los portes-->
    <div v-if="mostrarModalPorte" class="modal-overlay glass-overlay">
      <div class="modal glass-card">
        <h3>Detalles del Porte</h3>

        <div class="detail-row">
          <strong>Origen:</strong> <span>{{  porteSeleccionado.origen }}</span>
        </div>
        <div class="detail-row">
          <strong>Destino:</strong> <span>{{  porteSeleccionado.destino }}</span>
        </div>
        <div class="detail-row">
          <strong>Fecha:</strong> <span>{{ formatearFecha(porteSeleccionado.fecha) }}</span>
        </div>
        <div class="detail-row">
          <strong>Estado:</strong> <span class="status-badge" :class="porteSeleccionado.estado">{{ porteSeleccionado.estado }}</span>
        </div>
        <div class="detail-row">
          <strong>Km:</strong> <span>{{  porteSeleccionado.kmTotal }}</span>
        </div>
        <div class="detail-row price">
          <strong>Precio:</strong> <span>€{{ porteSeleccionado.precio }}</span>
        </div>

        <button v-if="porteSeleccionado.estado === 'en_progreso'" class="rastrear-btn shimmer-btn" @click="irARastreo">🚛 Rastrear camión</button>
        
        <button class="secondary-button" @click="mostrarModalPorte = false">Cerrar</button>

      </div>

    </div>

    <!-- Burbuja de contacto flotante -->

    <div class="burbujaDeContacto">
      <div class="menuContacto glass-card" :class="{ open: mostrarContacto}">
        <a href="tel:+34670424679">📞 Llamar</a>
        <a href="https://wa.me/34670424679?text=Hola%20tengo%20una%20consulta">💬 WhatsApp</a>
      </div>

      <button class="botonContacto" @click.stop="mostrarContacto = !mostrarContacto">💬</button>

    </div>

  </div>
    

</template>

<script>
import { obtenerPortesCliente } from "../utilidades/supabase";
import { logout } from "../utilidades/auth";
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
      cargando: true,
    };
  },

  computed: {
    portesActivos() {
      return this.portes.filter((porte) => porte._trip?.status !== "completed");
    },
    portesHistorial() {
      return this.portes.filter((porte) => porte._trip?.status === "completed");
    },
  },

  methods: {

    irARastreo() {
      if(this.porteSeleccionado.estado !== "en_progreso") {
        return;
      }

      this.$router.push({ name: "Rastreo", params: { id: this.porteSeleccionado.id } });
    },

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
     * Calcula la distancia entre dos puntos geográficos (Haversine)
     * Retorna distancia en km
     */
    calcularDistancia(lat1, lon1, lat2, lon2) {
      const R = 6371; // Radio de la tierra en km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      return R * c;
    },

    /**
     * Prioriza nombre guardado en BD y cae a coordenadas si no existe.
     */
    resolverNombreUbicacion(nombre, lat, lng) {
      if (nombre && String(nombre).trim()) return nombre;

      const latNum = Number(lat);
      const lngNum = Number(lng);
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
        return "N/A";
      }

      return `${latNum.toFixed(3)}, ${lngNum.toFixed(3)}`;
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
        const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
        if (!currentUser?.id) {
          this.portes = [];
          return;
        }

        const datosDB = await obtenerPortesCliente(currentUser.id);
        
        // Convertimos datos de BD al formato que espera la UI
        this.portes = datosDB.map((trip) => {
            const distancia = this.calcularDistancia(
              trip.origin_lat,
              trip.origin_lng,
              trip.destination_lat,
              trip.destination_lng
            );

            return {
              id: trip.id,
              destino: this.resolverNombreUbicacion(trip.destination_name, trip.destination_lat, trip.destination_lng),
              origen: this.resolverNombreUbicacion(trip.origin_name, trip.origin_lat, trip.origin_lng),
              estado: this.mapearEstado(trip.status),
              fecha: trip.created_at,
              kmTotal: distancia.toFixed(1),
              precio: Number(trip.price),
              // Guardamos datos originales para acceso si es necesario
              _trip: trip
            };
          });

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

    abrirPorte(porte) {
      this.porteSeleccionado = porte;
      this.mostrarModalPorte = true;
    },
  },

  created() {
    this.fetchPortes();

    const user = localStorage.getItem("currentUser");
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

* {
  -webkit-tap-highlight-color: transparent;
}

button:active {
  transform: scale(0.96);
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.glass-card {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
  border-radius: 24px;
}

.glass-nav {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-top: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 -4px 20px rgba(0,0,0,0.05);
}

.glass-overlay {
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.primary-button {
  width: 100%;
  padding: 16px;
  background-color: #7EDB76;
  color: #000;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  font-size: 1rem;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  box-shadow: 0 10px 20px -5px rgba(126, 219, 118, 0.4);
  position: relative;
  overflow: hidden;
  margin-top: 20px;
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 25px -5px rgba(126, 219, 118, 0.5);
}

.shimmer-btn {
  background: linear-gradient(90deg, #7EDB76 0%, #9eff96 50%, #7EDB76 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

.secondary-button {
  width: 100%;
  padding: 14px;
  background: #f5f5f5;
  color: #333;
  border: none;
  border-radius: 30px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 10px;
}

.small {
  width: auto;
  min-width: 100px;
  padding: 10px 20px;
  font-size: 0.9rem;
}

.modern-input {
  width: 100%;
  padding: 14px 18px;
  border: 2px solid #eee;
  border-radius: 16px;
  font-family: inherit;
  font-size: 1rem;
  transition: all 0.3s ease;
  background: #f9f9f9;
}

.modern-input:focus {
  outline: none;
  border-color: #7EDB76;
  background: white;
  box-shadow: 0 0 0 4px rgba(126, 219, 118, 0.15);
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Montserrat', sans-serif;
  position: relative;
  overflow-x: hidden;
  background: #f8f9fa;
}

.header {
  text-align: center;
  padding: 20px 0 10px;
  z-index: 10;
}

.logo {
  max-width: 140px;
  border-radius: 20px;
}

.title {
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 2px;
  color: #333;
  margin-top: 10px;
  opacity: 0.7;
}

.contenido {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  padding-bottom: 120px;
  position: relative;
  z-index: 2;
}

.subtitle {
  margin-bottom: 20px;
  font-weight: 800;
  font-size: 1.4rem;
  color: #1a1a1a;
}

.portes-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.porte-card {
  padding: 20px;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  border-left: 6px solid #7EDB76;
  cursor: pointer;
  animation: fadeInUp 0.5s ease backwards;
}

.porte-card:hover {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 15px 30px rgba(0,0,0,0.08);
}

.porte-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.porte-destino {
  font-weight: 700;
  font-size: 1.1rem;
  color: #000;
}

.porte-estado {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 20px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.porte-estado.pendiente { background: #FFF8E1; color: #F57F17; }
.porte-estado.en_progreso { background: #E3F2FD; color: #1976D2; }
.porte-estado.completado { background: #E8F5E9; color: #388E3C; }
.porte-estado.cancelado { background: #FFEBEE; color: #D32F2F; }

.porte-info p {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
  font-weight: 500;
}

.no-portes {
  text-align: center;
  padding: 40px 20px;
}

.no-portes-img {
  width: clamp(200px, 80%, 300px);
  margin: 0 auto 20px;
  filter: drop-shadow(0 10px 20px rgba(0,0,0,0.1));
}

.no-portes-text {
  color: #888;
  font-weight: 600;
}

.cuenta-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

.avatar-circle {
  width: 100px;
  height: 100px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  border: 4px solid #7EDB76;
  box-shadow: 0 10px 30px rgba(126, 219, 118, 0.3);
  overflow: hidden;
}

.avatar-circle img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-card {
  width: 100%;
  max-width: 400px;
  padding: 24px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.label {
  font-weight: 600;
  color: #888;
}

.value {
  font-weight: 700;
  color: #333;
}

.divider {
  height: 1px;
  background: rgba(0,0,0,0.05);
  margin: 16px 0;
}

.glass-btn {
  width: 100%;
  max-width: 400px;
  padding: 16px;
  border-radius: 30px;
  border: 1px solid rgba(0,0,0,0.1);
  background: white;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}

.glass-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.08);
}

.glass-btn.danger {
  color: #D32F2F;
  border-color: rgba(211, 47, 47, 0.1);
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
  height: 70px;
  border-radius: 35px;
  display: flex;
  justify-content: space-around;
  align-items: center;
  position: relative;
  overflow: hidden;
}

.bottom-nav button {
  background: none;
  border: none;
  font-family: 'Montserrat', sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #aaa;
  cursor: pointer;
  flex: 1;
  z-index: 2;
  transition: color 0.3s ease;
}

.nav-icon {
  font-size: 1.2rem;
  transition: transform 0.3s ease;
}

.nav-label {
  font-size: 0.7rem;
  font-weight: 600;
}

.bottom-nav button.activo {
  color: #333;
}

.bottom-nav button.activo .nav-icon {
  transform: translateY(-2px);
}

.nav-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 100%;
  background: rgba(126, 219, 118, 0.2);
  border-radius: 35px;
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
  z-index: 1;
  transform-origin: left;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.modal {
  width: 90%;
  max-width: 380px;
  padding: 30px;
  animation: fadeInUp 0.3s ease;
}

.modal h3 {
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 1.4rem;
  text-align: center;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

.detail-row.price {
  margin-top: 10px;
  font-size: 1.2rem;
  font-weight: 800;
  color: #7EDB76;
  border-bottom: none;
}

.modal-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.burbujaDeContacto {
  position: fixed;
  bottom: 110px;
  right: 20px;
  z-index: 999;
}

.botonContacto {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #25D366, #128C7E);
  color: white;
  font-size: 24px;
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(37, 211, 102, 0.4);
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.botonContacto:hover {
  transform: scale(1.1);
}

.menuContacto {
  position: absolute;
  bottom: 75px;
  right: 0;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  opacity: 0;
  transform: translateY(20px) scale(0.9);
  pointer-events: none;
  transition: all 0.3s ease;
  min-width: 150px;
}

.menuContacto.open {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.menuContacto a {
  text-decoration: none;
  color: #333;
  font-weight: 600;
  padding: 8px 12px;
  border-radius: 10px;
  transition: background 0.2s;
}

.menuContacto a:hover {
  background: rgba(37, 211, 102, 0.1);
  color: #128C7E;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.rastrear-btn {
  width: 100%;
  margin-top: 20px;
  padding: 14px;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  color: white;
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(126,219,118,0.4);
  text-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.geometric-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 35vh;
  z-index: 1;
  pointer-events: none;
  opacity: 0.5;
}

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

</style>
