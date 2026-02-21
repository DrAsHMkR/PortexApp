import { createRouter, createWebHistory } from "vue-router";

// Importar las páginas
import Inicio from "../views/Inicio.vue";
import Presupuesto from "../views/Presupuesto.vue";
import Calculo from "../views/Calculo.vue";
import Choferes from "../views/Choferes.vue";
import Admin from "../views/Admin.vue";
import Login from "../views/Login.vue";
import Register from "../views/Register.vue";

const routes = [

  {
    path: "/register",
    name: "Register",
    component: Register    
  },
  
  {
    path: "/login",
    name: "Login",
    component: Login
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
    path: "/admin",
    name: "Admin",
    component: Admin
  },
  {
    path: "/login",
    name: "Login",
    component: Login  
  },
  {
    path: "/inicio",
    name: "Inicio",
    component: Inicio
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