import { createRouter, createWebHistory } from "vue-router";

// Importar las páginas
import Inicio from "../views/Inicio.vue";
import Presupuesto from "../views/Presupuesto.vue";
import Calculo from "../views/Calculo.vue";
import Choferes from "../views/Choferes.vue";

const routes = [
  {
    path: "/",
    name: "Inicio", 
    component: Inicio
  },
  {
    path: "/presupuesto",
    name: "Presupuesto", 
    component: Presupuesto
  },
  {
    path: "/choferes",
    name: "Choferes", 
    component: Choferes
  },
  {
    path: "/calculo",
    name: "Calculo", 
    component: Calculo,
    props: true
  },
 
  {
    path: "/:pathMatch(.*)*",
    redirect: "/"
  }
];

export default createRouter({
  history: createWebHistory(),
  routes,
});