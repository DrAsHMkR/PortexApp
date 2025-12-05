import { createRouter, createWebHistory } from "vue-router";
import Presupuesto from "../views/Presupuesto.vue";
import Calculo from "../views/Calculo.vue";

const routes = [
  { path: "/", name: "presupuesto", component: Presupuesto },
  { path: "/calculo", name: "calculo", component: Calculo, props: true },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
