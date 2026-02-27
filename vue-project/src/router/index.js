import { createRouter, createWebHistory } from "vue-router";
import { isAuthenticated, getCurrentUser } from "../utilidades/auth.js";
import { RouteName, UserRole, RoleDefaultRoute } from "../utilidades/constantes.js";

// Importar las páginas
import Inicio from "../views/Inicio.vue";
import Presupuesto from "../views/Presupuesto.vue";
import Calculo from "../views/Calculo.vue";
import Choferes from "../views/Choferes.vue";
import Rastreo from "../views/Rastreo.vue";
import Admin from "../views/Admin.vue";
import Login from "../views/Login.vue";
import Register from "../views/Register.vue";

const routes = [

  {
    path: "/rastreo",
    name: "Rastreo",
    component: Rastreo,
    props: true,
    
  },

  {
    path: "/register",
    name: "Register",
    component: Register    
  },
  {
    path: "/login",
    name: RouteName.LOGIN,
    component: Login
  },
  {
    path: "/register",
    name: RouteName.REGISTER,
    component: Register
  },
  {
    path: "/inicio",
    name: RouteName.INICIO,
    component: Inicio,
    meta: { requiresAuth: true, roles: [UserRole.USER] }
  },
  {
    path: "/presupuesto",
    name: RouteName.PRESUPUESTO,
    component: Presupuesto,
    meta: { requiresAuth: true }
  },
  {
    path: "/choferes",
    name: "Choferes", 
    component: Choferes,
    meta: { requiresAuth: true, roles: ['driver', 'admin'] }
  },
  {
    path: "/rastreo/:id",
    name: "Rastreo",
    component: Rastreo,
    meta: { requiresAuth: true }
  },
  {
    path: "/calculo",
    name: RouteName.CALCULO,
    component: Calculo,
    props: true,
    meta: { requiresAuth: true }
  },
  {
    path: "/choferes",
    name: RouteName.CHOFERES,
    component: Choferes,
    meta: { requiresAuth: true, roles: [UserRole.DRIVER] }
  },
  {
    path: "/inicio",
    name: "Inicio",
    component: Inicio,
    meta: { requiresAuth: true, roles: ['user', 'admin'] }
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/login"
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Guard de navegación
router.beforeEach(async (to, from, next) => {
  const isAuth = await isAuthenticated();
  const requiresAuth = to.meta.requiresAuth;
  const roles = to.meta.roles;

  if (requiresAuth) {
    if (!isAuth) {
      next({ name: RouteName.LOGIN });
      return;
    }
    if (roles) {
      const user = await getCurrentUser();
      if (!user || !roles.includes(user.role)) {
        next({ name: RoleDefaultRoute[user?.role] || RouteName.LOGIN });
        return;
      }
    }
    next();
  } else {
    if (to.name === RouteName.LOGIN && isAuth) {
      const user = await getCurrentUser();
      next({ name: RoleDefaultRoute[user?.role] || RouteName.LOGIN });
    } else {
      next();
    }
  }
});

export default router;
