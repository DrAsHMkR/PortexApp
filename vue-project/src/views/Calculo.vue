<script setup>
import { useRoute } from "vue-router";

const route = useRoute();
const km = route.query.km;

// ejemplo de cálculo de precio
const precio = (km * 80).toFixed(2); // 80 pesos por km (podés cambiarlo)
</script>

<template>
  <div class="calculo">
    <h1>Calculo del Envío</h1>

    <p><strong>Distancia:</strong> {{ km }} km</p>
    <p><strong>Precio estimado:</strong> ${{ precio }}</p>
  </div>
</template>
