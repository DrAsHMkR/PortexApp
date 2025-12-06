import { createRouter, createWebHistory } from "vue-router";

// Importar las páginas
import Inicio from "../views/Inicio.vue";
import Presupuesto from "../views/Presupuesto.vue";
import Calculo from "../views/Calculo.vue";
import Choferes from "../views/Choferes.vue"; // 👈 Nueva importación

const routes = [
  {
    path: "/",
    name: "Inicio", // He cambiado 'inicio' a 'Inicio' para coincidir con tu otro código
    component: Inicio
  },
  {
    path: "/presupuesto",
    name: "Presupuesto", // He cambiado 'presupuesto' a 'Presupuesto'
    component: Presupuesto
  },
  {
    path: "/choferes",
    name: "Choferes", // 👈 Nueva ruta para Choferes
    component: Choferes
  },
  {
    path: "/calculo",
    name: "Calculo", // He cambiado 'calculo' a 'Calculo'
    component: Calculo,
    props: true
  },
  // Opcional – redirigir rutas inexistentes al inicio
  {
    path: "/:pathMatch(.*)*",
    redirect: "/"
  }
];

export default createRouter({
  history: createWebHistory(),
  routes,
});