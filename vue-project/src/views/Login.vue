<template>
  <div class="login-container">
    <div class="logo-container">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
    </div>

    <h1 class="title">Inicio de Sesión</h1>

    <div class="form-wrapper">
      <div class="input-group">
        <label class="input-label">Email</label>
        <input v-model="email" type="email" class="styled-input" placeholder="Introduce tu email" @keyup.enter="iniciarSesion" />
      </div>

      <div class="input-group">
        <label class="input-label">Contraseña</label>
        <div class="password-wrapper">
          <input :type="mostrarPassword ? 'text' : 'password'" v-model="password" class="styled-input" placeholder="Introduce tu contraseña" @keyup.enter="iniciarSesion" />
          <button type="button" class="toggle-password" @click="mostrarPassword = !mostrarPassword">👁</button>
        </div>
      </div>

      <button class="primary-button" :disabled="cargando" @click="iniciarSesion">
        {{ cargando ? 'Ingresando...' : 'Iniciar Sesión' }}
      </button>

      <button class="secondary-button" @click="irARegistrarse">
        Registrarse
      </button>

      <div class="contact-section">
        <p>Contáctanos:</p>
        <a href="tel:+34912345678" class="phone-number">+34 912 345 678</a>
      </div>
    </div>

    <div class="geometric-footer">
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { loginUser } from '../utilidades/auth.js'
import { useToast } from '../composables/useToast.js'
import { RouteName, RoleDefaultRoute } from '../utilidades/constantes.js'

const router = useRouter()
const { error: toastError, exito: toastExito } = useToast()

const email = ref('')
const password = ref('')
const mostrarPassword = ref(false)
const cargando = ref(false)

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function iniciarSesion() {
  const emailVal = email.value.trim()
  const passVal = password.value.trim()

  const validaciones = [
    { falla: !emailVal && !passVal,          mensaje: 'Completá tu email y contraseña para continuar.' },
    { falla: !emailVal,                       mensaje: 'Ingresá tu email para continuar.' },
    { falla: !EMAIL_REGEX.test(emailVal),     mensaje: 'El formato del email no es válido.' },
    { falla: !passVal,                        mensaje: 'Ingresá tu contraseña para continuar.' },
    { falla: passVal.length < 6,             mensaje: 'La contraseña debe tener al menos 6 caracteres.' },
  ]

  const error = validaciones.find(v => v.falla)
  if (error) {
    toastError(error.mensaje)
    return
  }

  cargando.value = true
  try {
    const user = await loginUser(emailVal, password.value)
    if (!user) {
      toastError('El email o la contraseña son incorrectos.')
      return
    }
    toastExito(`¡Bienvenido, ${user.name}!`)
    const destino = RoleDefaultRoute[user.role] || RouteName.LOGIN
    setTimeout(() => router.push({ name: destino }), 800)
  } catch {
    toastError('Error de conexión. Intentá de nuevo.')
  } finally {
    cargando.value = false
  }
}

function irARegistrarse() {
  router.push({ name: RouteName.REGISTER })
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;800&display=swap');

:root {
  --portex-green: #7EDB76;
  --portex-black: #000000;
  --portex-white: #ffffff;
}

.login-container {
  font-family: 'Montserrat', sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background-color: white;
  position: relative;
  overflow: hidden;
}

.logo-container {
  margin-bottom: 20px;
}

.logo {
  max-width: 200px;
  height: auto;
}

.title {
  font-weight: 800;
  text-transform: uppercase;
  font-size: 1.2rem;
  letter-spacing: 2px;
  margin-bottom: 30px;
  color: black;
  text-align: center;
}

.form-wrapper {
  width: 85%;
  max-width: 350px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.input-group {
  margin-bottom: 20px;
}

.input-label {
  display: block;
  font-size: 0.9rem;
  font-weight: 700;
  margin-bottom: 5px;
  text-align: center;
}

.styled-input {
  width: 100%;
  padding: 15px;
  border: 2px solid black;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-size: 1rem;
  background-color: white;
  outline: none;
  text-align: center;
  box-sizing: border-box;
}

.password-wrapper {
  position: relative;
}

.toggle-password {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
}

.primary-button {
  width: 100%;
  padding: 15px;
  background-color: #7EDB76;
  border: 2px solid black;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 800;
  font-size: 1rem;
  text-transform: uppercase;
  color: black;
  cursor: pointer;
  box-shadow: 0 4px 0 rgba(0,0,0,0.1);
  transition: transform 0.1s ease;
  margin-bottom: 10px;
  margin-top: 25px;
}

.primary-button:active {
  transform: translateY(2px);
  box-shadow: none;
}

.contact-section {
  text-align: center;
  margin-top: 10px;
}

.contact-section p {
  margin: 0;
  font-weight: 600;
}

.phone-number {
  display: block;
  font-size: 1.2rem;
  font-weight: 800;
  color: black;
  text-decoration: none;
  margin-top: 5px;
}

.geometric-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 35vh;
  z-index: 1;
  pointer-events: none;
}

.triangle-green-center {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 150px solid transparent;
  border-right: 150px solid transparent;
  border-bottom: 250px solid #7EDB76;
  z-index: 3;
}

.triangle-black-left {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 0;
  border-right: 150px solid transparent;
  border-bottom: 150px solid black;
  z-index: 2;
}

.triangle-black-right {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 0;
  height: 0;
  border-left: 150px solid transparent;
  border-bottom: 150px solid black;
  z-index: 2;
}

.secondary-button {
  width: 100%;
  padding: 15px;
  background-color: white;
  border: 2px solid black;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 800;
  font-size: 1rem;
  text-transform: uppercase;
  color: black;
  cursor: pointer;
  margin-top: 8px;
}
</style>
