<script setup>
import { ref, onMounted } from "vue";

const portes = ref([]);

onMounted(() => {
  // 1. Obtener los portes guardados al cargar
  cargarPortes();
});

// Función para cargar los portes desde localStorage
function cargarPortes() {
    const data = JSON.parse(localStorage.getItem("portes") || "[]");
    portes.value = data;
}

// Función para eliminar un porte
function eliminarPorte(idPorte) {
  // 1. Filtra la lista actual para crear una nueva sin el porte a eliminar
  const listaActualizada = portes.value.filter(porte => porte.id !== idPorte);

  // 2. Actualiza el estado local de Vue
  portes.value = listaActualizada;

  // 3. Guarda la lista filtrada de nuevo en localStorage
  localStorage.setItem("portes", JSON.stringify(listaActualizada));
  
  alert(`Porte #${idPorte} eliminado correctamente.`);
}
</script>

<template>
  <div class="choferes-view">
    <h1 class="titulo">PORTES ASIGNADOS</h1>
    <p class="subtitulo">Aquí puedes ver la lista de portes asignados.</p>

    <div v-if="portes.length === 0" class="mensaje-vacio">
      <p>No hay portes por realizar.</p>
      <p class="emoji">🎉</p>
    </div>

    <div v-else class="listaPortes">
      <div 
        class="porteCard"
        v-for="porte in portes"
        :key="porte.id"
      >
        <div class="card-header">
          <h3>Porte #{{ porte.id }} ({{ porte.tipo }})</h3>
          <span :class="['estado-tag', porte.estado]">{{ porte.estado.toUpperCase() }}</span>
        </div>
        
        <div class="card-body">
            <p><strong>Distancia Total:</strong> {{ porte.kmTotal }} km</p>
            <p class="precio"><strong>Precio:</strong> <span class="precio-valor">€{{ porte.precio }}</span></p>
            <p><strong>Fecha Solicitud:</strong> {{ new Date(porte.fecha).toLocaleDateString() }}</p>
        </div>
        
        <button class="eliminar-btn" @click="eliminarPorte(porte.id)">
          Eliminar Porte (DEBUG)
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Importamos la fuente Montserrat */
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;800&display=swap');

/* Variables de color */
:root {
  --portex-green: #7EDB76; /* Verde lima */
  --portex-black: #000000;
  --portex-white: #ffffff;
  --portex-light-gray: #f2f2f2;
}

.choferes-view {
  font-family: 'Montserrat', sans-serif;
  padding: 30px 20px;
  max-width: 600px;
  margin: 0 auto;
  text-align: center;
}

/* ## TÍTULOS */
.titulo {
  font-weight: 800;
  text-transform: uppercase;
  font-size: 1.8rem;
  letter-spacing: 2px;
  margin-bottom: 5px;
  color: var(--portex-black);
}

.subtitulo {
    color: #555;
    margin-bottom: 30px;
}

/* ## MENSAJE VACÍO */
.mensaje-vacio {
    padding: 40px;
    border: 2px solid var(--portex-green);
    border-radius: 20px;
    background-color: #f7fff7;
    margin-top: 50px;
}
.mensaje-vacio p {
    font-size: 1.1rem;
    font-weight: 600;
}
.mensaje-vacio .emoji {
    font-size: 2rem;
    margin-top: 10px;
}

/* ## LISTA DE PORTES */
.listaPortes {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 25px; /* Espacio más grande entre tarjetas */
}

/* Estilo de la Tarjeta */
.porteCard {
  border: 3px solid var(--portex-black); /* Borde negro grueso */
  padding: 20px;
  border-radius: 25px; /* Bordes redondeados Portex */
  background: var(--portex-light-gray);
  text-align: left;
  box-shadow: 4px 4px 0px var(--portex-green); /* Sombra estilo gráfico */
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #ccc;
    padding-bottom: 10px;
    margin-bottom: 15px;
}

.porteCard h3 {
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--portex-black);
}

.card-body p {
    margin: 8px 0;
    font-size: 0.95rem;
}
.card-body strong {
    font-weight: 700;
}

.precio .precio-valor {
    font-size: 1.4rem;
    font-weight: 800;
    color: var(--portex-green); /* Precio resaltado en verde */
    margin-left: 5px;
}

/* Estilo para el estado del porte */
.estado-tag {
    padding: 5px 10px;
    border-radius: 20px;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--portex-black);
    background-color: var(--portex-green);
    border: 1px solid var(--portex-black);
}

/* ## BOTÓN DE ELIMINAR */
.eliminar-btn {
  width: 100%;
  padding: 10px;
  background-color: #FF6B6B; /* Rojo para eliminar */
  border: 2px solid var(--portex-black);
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  text-transform: uppercase;
  color: var(--portex-black);
  cursor: pointer;
  margin-top: 15px;
  box-shadow: 0 3px 0 rgba(0,0,0,0.5);
  transition: transform 0.1s ease;
}

.eliminar-btn:active {
  transform: translateY(2px);
  box-shadow: none;
}
</style>