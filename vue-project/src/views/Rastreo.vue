<template>
  <div class="rastreo-container">

    <!-- Header -->
    <div class="header">
      🚛 Rastreo en progreso
    </div>

    <!-- Mapa falso -->
    <div class="fake-map">
      <div class="ubicacion-pulso"></div>
    </div>

    <!-- Info inferior -->
    <div class="info-box">
      <h3>Ubicación en tiempo real</h3>
      <p>Esperando actualización del GPS del conductor...</p>

      <button class="volver-btn" @click="$router.back()">
        Volver
      </button>
    </div>

  </div>
</template>

<script>
export default {
  name: "Rastreo",
  props: ["id"],
};
</script>

<style scoped>

.rastreo-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
  font-family: inherit;
}

/* HEADER */
.header {
  background: white;
  padding: 18px;
  text-align: center;
  font-weight: 700;
  border-bottom: 1px solid #eaeaea;
}

/* MAPA FALSO */
.fake-map {
  flex: 1;
  position: relative;

  /* Fondo tipo mapa minimal */
  background:
    linear-gradient(90deg, #eaeaea 1px, transparent 1px),
    linear-gradient(#eaeaea 1px, transparent 1px);
  background-size: 40px 40px;
  background-color: #f9f9f9;

  display: flex;
  justify-content: center;
  align-items: center;
}

/* Punto con pulso */
.ubicacion-pulso {
  width: 18px;
  height: 18px;
  background: #7EDB76;
  border-radius: 50%;
  position: relative;
}

.ubicacion-pulso::after {
  content: "";
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #7EDB76;
  animation: pulso 1.5s infinite;
}

@keyframes pulso {
  0% {
    transform: scale(1);
    opacity: 0.6;
  }
  70% {
    transform: scale(3);
    opacity: 0;
  }
  100% {
    opacity: 0;
  }
}

/* INFO BOX */
.info-box {
  background: white;
  padding: 20px;
  text-align: center;
  border-top: 1px solid #eaeaea;
}

.volver-btn {
  margin-top: 15px;
  padding: 10px 20px;
  border-radius: 25px;
  border: none;
  background: #7EDB76;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s ease;
}

.volver-btn:hover {
  opacity: 0.85;
}

</style>