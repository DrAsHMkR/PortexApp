// Base de datos de usuarios
const users = [
  {
    email: 'user@portex.com',
    password: 'user123',
    role: 'user',
    name: 'Usuario'
  },
  {
    email: 'driver@portex.com',
    password: 'driver123',
    role: 'driver',
    name: 'Chofer'
  },
  {
    email: 'admin@portex.com',
    password: 'admin123',
    role: 'admin',
    name: 'Administrador'
  }
];

// Validar credenciales y retornar usuario
export function loginUser(email, password) {
  const user = users.find(u => u.email === email && u.password === password);
  if (user) {
    // Guardar usuario en localStorage
    const userData = { email: user.email, role: user.role, name: user.name };
    localStorage.setItem('currentUser', JSON.stringify(userData));
    return userData;
  }
  return null;
}

// Obtener usuario actual
export function getCurrentUser() {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

// Cerrar sesión
export function logout() {
  localStorage.removeItem('currentUser');
}

// Verificar si hay sesión activa
export function isAuthenticated() {
  return getCurrentUser() !== null;
}

// Obtener ruta según el rol
export function getRouteByRole(role) {
  const roleRoutes = {
    'user': '/inicio',
    'driver': '/choferes',
    'admin': '/admin'
  };
  return roleRoutes[role] || '/login';
}
