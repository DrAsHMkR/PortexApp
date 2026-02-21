export const TripStatus = Object.freeze({
  SEARCHING: 'searching',
  ACCEPTED: 'accepted',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
})

export const VehicleType = Object.freeze({
  SMALL: 'P',
  MEDIUM: 'M',
  LARGE: 'G',
})

export const UserRole = Object.freeze({
  USER: 'user',
  DRIVER: 'driver',
  ADMIN: 'admin',
})

export const RouteName = Object.freeze({
  LOGIN: 'Login',
  REGISTER: 'Register',
  INICIO: 'Inicio',
  PRESUPUESTO: 'Presupuesto',
  CALCULO: 'Calculo',
  CHOFERES: 'Choferes',
  ADMIN: 'Admin',
})

export const RoleDefaultRoute = Object.freeze({
  [UserRole.USER]: RouteName.INICIO,
  [UserRole.DRIVER]: RouteName.CHOFERES,
  [UserRole.ADMIN]: RouteName.ADMIN,
})
