<template>
  <div class="login-container">
    <div class="logo-container">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
    </div>

    <h1 class="title">BIENVENIDO A PORTEX</h1>

    <div class="form-wrapper">
      <div v-if="portes.length > 0">
        <h2 class="subtitle">Tus portes activos:</h2>
        <ul class="portes-list">
          <li v-for="porte in portes" :key="porte.id" class="porte-item">
            <p><strong>Destino:</strong> {{ porte.destination_address || 'N/A' }}</p>
            <p><strong>Fecha:</strong> {{ new Date(porte.created_at).toLocaleDateString() }}</p>
            <p><strong>Estado:</strong> {{ porte.status }}</p>
          </li>
        </ul>
      </div>
      <div v-else class="no-portes">
        <img src="/assets/Portex%20Camioneta.jpg" alt="No hay portes" class="no-portes-img" />
        <p class="no-portes-text">Aún no tienes ningún porte, ¡solicita tu presupuesto!</p>
      </div>

      <button class="primary-button" @click="irAPresupuesto">
        CALCULAR UN PRESUPUESTO
      </button>

      <div class="contact-section">
        <p>Contáctanos:</p>
        <a href="tel:+34912345678" class="phone-number">+34 912 345 678</a>
      </div>
    </div>

    <div class="geometric-footer">
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>
  </div>
</template>

<script>
import { cargarPortes } from "../utilidades/calcularDistancia";

export default {
  name: 'PortexHome',
  data() {
    return {
      portes: [] // Inicialmente vacío, se llenará con los datos de los portes
    };
  },
  methods: {
    async fetchPortes() {
      try {
        this.portes = await cargarPortes(); // Obtener los portes desde localStorage
      } catch (error) {
        console.error("Error al obtener los portes:", error);
      }
    },
    irAPresupuesto() {
      this.$router.push({ name: 'Presupuesto' });
    }
  },
  created() {
    this.fetchPortes(); // Cargar los portes al iniciar la vista
  }
};
</script>

<style scoped>
/* Importamos una fuente similar a la de la imagen (Montserrat o similar sans-serif) */
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;800&display=swap');

/* Variables de color basadas en tu imagen */
:root {
  --portex-green: #7EDB76; /* Verde lima aproximado */
  --portex-black: #000000;
  --portex-white: #ffffff;
}

.login-container {
  font-family: 'Montserrat', sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start; /* Empieza arriba */
  min-height: 100vh;
  background-color: white;
  padding-top: 40px;
  position: relative;
  overflow: hidden; /* Para que la decoración de abajo no rompa el scroll */
}

.logo-container {
  margin-bottom: 20px;
}

.logo {
  max-width: 200px;
  height: auto;
}

.title {
  font-weight: 800; /* Extra bold */
  text-transform: uppercase;
  font-size: 1.2rem;
  letter-spacing: 2px;
  margin-bottom: 30px;
  color: black;
  text-align: center;
}

.form-wrapper {
  width: 85%;
  max-width: 350px;
  z-index: 10; /* Para que esté por encima del fondo */
}

/* Estilo para inputs y selects */
.input-group {
  margin-bottom: 20px;
}

.input-label {
  display: block;
  font-size: 0.9rem;
  font-weight: 700;
  margin-bottom: 5px;
  text-align: center;
}

.styled-input {
  width: 100%;
  padding: 15px;
  border: 2px solid black;
  border-radius: 30px; /* Bordes muy redondeados como en la foto */
  font-family: 'Montserrat', sans-serif;
  font-size: 1rem;
  background-color: white;
  outline: none;
  appearance: none; /* Quita el estilo por defecto del navegador */
  text-align: center;
  font-weight: 500;
  cursor: pointer;
}

/* Botón Principal */
.primary-button {
  width: 100%;
  padding: 15px;
  background-color: #7EDB76; /* El color verde de la imagen */
  border: 2px solid black;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 800;
  font-size: 1rem;
  text-transform: uppercase;
  color: black;
  cursor: pointer;
  box-shadow: 0 4px 0 rgba(0,0,0,0.1); /* Sutil sombra */
  transition: transform 0.1s ease;
  margin-bottom: 20px;
}

.primary-button:active {
  transform: translateY(2px);
  box-shadow: none;
}

/* Sección de Contacto */
.contact-section {
  text-align: center;
  margin-top: 10px;
}

.contact-section p {
  margin: 0;
  font-weight: 600;
}

.phone-number {
  display: block;
  font-size: 1.2rem;
  font-weight: 800;
  color: black;
  text-decoration: none;
  margin-top: 5px;
}

/* --- DECORACIÓN GEOMÉTRICA (FOOTER) --- */
/* Esto imita los triángulos de la parte inferior de la imagen */
.geometric-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 35vh; /* Ocupa el 35% inferior */
  z-index: 1;
  pointer-events: none; /* Para que no interfiera con clicks si hay algo */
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

.secondary-button {
  width: 100%;
  padding: 15px;
  background-color: white; /* Fondo blanco */
  border: 2px solid black;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 800;
  font-size: 1rem;
  text-transform: uppercase;
  color: black;
  cursor: pointer;
  margin-top: 15px; /* Separación del otro botón */
}
</style>