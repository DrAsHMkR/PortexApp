<template>
  <div class="login-container">
    <div class="logo-container">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
    </div>

    <div class="glass-card form-card">
      <h1 class="title">Inicio de Sesión</h1>

      <div class="form-wrapper">
        <div class="input-group">
          <label class="input-label">Email</label>
          <input v-model="email" type="email" class="modern-input" placeholder="Introduce tu email" @keyup.enter="login" />
        </div>

        <div class="input-group">
          <label class="input-label">Contraseña</label>
          <div class="password-wrapper">
            <input :type="mostrarPassword ? 'text' : 'password'" v-model="password" class="modern-input" placeholder="Introduce tu contraseña" @keyup.enter="login" />
            <button type="button" class="toggle-password" @click="mostrarPassword = !mostrarPassword">
              {{ mostrarPassword ? '🙈' : '👁' }}
            </button>
          </div>
        </div>

        <div v-if="error" class="error-message">{{ error }}</div>

        <button class="primary-button shimmer-btn" @click="login" :disabled="cargando">
          <span v-if="cargando">Cargando...</span>
          <span v-else>Iniciar Sesión</span>
        </button>

        <button class="secondary-button" @click="irARegistrarse">
          Registrarse
        </button>

        <div class="contact-section">
          <p>Contáctanos</p>
          <a href="tel:+34912345678" class="phone-number">+34 912 345 678</a>
        </div>
      </div>
    </div>

    <div class="geometric-footer">
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>
  </div>
</template>

<script>
import { loginUser } from '../utilidades/auth.js'

export default {
  name: 'PortexHome',

  data() {
    return {
      email: '',
      password: '',
      mostrarPassword: false,
      error: '',
      cargando: false,
    }
  },

  methods: {
    async login() {
      this.error = ''
      this.cargando = true

      if (!this.email.trim()) {
        this.error = 'Por favor ingresa tu email'
        this.cargando = false
        return
      }

      if (!this.password.trim()) {
        this.error = 'Por favor ingresa tu contraseña'
        this.cargando = false
        return
      }

      // 👇 ahora loginUser es async (Supabase)
      const currentUser = await loginUser(this.email, this.password)

      this.cargando = false

      if (currentUser) {
        if (currentUser._unverified) {
          this.$router.push({ name: 'Verify' })
          return
        }

        if (currentUser.role === 'admin') {
          this.$router.push({ name: 'Admin' })
        } else if (currentUser.role === 'driver') {
          this.$router.push({ name: 'Choferes' })
        } else if (currentUser.role === 'user' || currentUser.role === 'client') {
          this.$router.push({ name: 'Inicio' })
        } else {
          // rol desconocido
          this.$router.push({ name: 'Inicio' })
        }
      } else {
        this.error = 'Email o contraseña incorrectos'
      }
    },

    irARegistrarse() {
      this.$router.push({ name: 'Register' })
    },
  },
}
</script>


<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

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
  min-height: 100vh;
  background-color: #f8f9fa;
  padding: 20px;
  position: relative;
  overflow: hidden;
}

.logo-container {
  margin-bottom: 20px;
  z-index: 10;
}

.logo {
  max-width: 180px;
  height: auto;
  border-radius: 20px;
}

.glass-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
  border-radius: 24px;
  padding: 40px 30px;
  width: 100%;
  max-width: 400px;
  z-index: 10;
  animation: fadeInUp 0.5s ease backwards;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.title {
  font-weight: 800;
  text-transform: uppercase;
  font-size: 1.4rem;
  letter-spacing: 1px;
  margin-bottom: 30px;
  color: #333;
  text-align: center;
}

.form-wrapper {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.input-group {
  margin-bottom: 15px;
}

.input-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 700;
  margin-bottom: 8px;
  color: #666;
  margin-left: 5px;
}

.modern-input {
  width: 100%;
  padding: 14px 18px;
  border: 2px solid #eee;
  border-radius: 16px;
  font-family: 'Montserrat', sans-serif;
  font-size: 1rem;
  background-color: #fcfcfc;
  outline: none;
  transition: all 0.3s ease;
  color: #333;
}

.modern-input:focus {
  border-color: #7EDB76;
  background: white;
  box-shadow: 0 0 0 4px rgba(126, 219, 118, 0.15);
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
  font-size: 1.2rem;
  opacity: 0.5;
  transition: opacity 0.2s;
}

.toggle-password:hover {
  opacity: 1;
}

.error-message {
  background-color: #ffebee;
  color: #c62828;
  padding: 12px;
  border-radius: 12px;
  margin-bottom: 10px;
  text-align: center;
  font-weight: 600;
  font-size: 0.9rem;
  border: 1px solid #ffcdd2;
}

.primary-button {
  width: 100%;
  padding: 16px;
  background-color: #7EDB76;
  color: #000;
  border: none;
  border-radius: 30px;
  font-weight: 800;
  font-size: 1rem;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 10px 20px -5px rgba(126, 219, 118, 0.4);
  transition: all 0.2s ease;
  margin-top: 10px;
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 25px -5px rgba(126, 219, 118, 0.5);
}

.primary-button:active {
  transform: scale(0.98);
}

.primary-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.shimmer-btn {
  background: linear-gradient(90deg, #7EDB76 0%, #a5f09e 50%, #7EDB76 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.secondary-button {
  width: 100%;
  padding: 14px;
  background-color: transparent;
  border: 2px solid #eee;
  border-radius: 30px;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  color: #666;
  cursor: pointer;
  margin-top: 10px;
  transition: all 0.2s;
}

.secondary-button:hover {
  border-color: #ccc;
  color: #333;
  background: #fff;
}

.contact-section {
  text-align: center;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.contact-section p {
  margin: 0;
  font-size: 0.8rem;
  color: #888;
  font-weight: 600;
}

.phone-number {
  display: block;
  font-size: 1.1rem;
  font-weight: 800;
  color: #333;
  text-decoration: none;
  margin-top: 5px;
  transition: color 0.2s;
}

.phone-number:hover {
  color: #7EDB76;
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
  opacity: 0.9;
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
  opacity: 0.8;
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
  opacity: 0.8;
}
</style>
