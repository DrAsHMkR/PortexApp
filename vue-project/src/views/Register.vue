<template>
  <div class="login-container">
    <div class="logo-container">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
    </div>

    <div class="glass-card form-card">
      <h1 class="title">Registrarse</h1>

      <div class="form-wrapper">

        <div class="input-group">
          <label class="input-label">Nombre y Apellido</label>
          <input v-model="nombre" type="text" class="modern-input" placeholder="Introduce tu nombre completo"/>
        </div>

        <div class="input-group">
          <label class="input-label">Email</label>
          <input v-model="email" type="email" class="modern-input" placeholder="Introduce tu email"/>
        </div>

        <div class="input-group">
          <label class="input-label">Localización</label>
          <input ref="inputLocalizacionRef" v-model="localizacion" type="text" class="modern-input" placeholder="Tu ciudad"/>
        </div>

        <div class="input-group">
          <label class="input-label">Contraseña</label>
          <div class="password-wrapper">
            <input :type="mostrarPassword ? 'text' : 'password'" v-model="password" class="modern-input" placeholder="Contraseña"/>
            <button type="button" class="toggle-password" @click="mostrarPassword = !mostrarPassword">
              {{ mostrarPassword ? '🙈' : '👁' }}
            </button>
          </div>
        </div>

        <div class="input-group">
          <label class="input-label">Confirmar Contraseña</label>
          <div class="password-wrapper">
            <input :type="mostrarConfirmPassword ? 'text' : 'password'" v-model="confirmPassword" class="modern-input" placeholder="Confirmar contraseña"/>
            <button type="button" class="toggle-password" @click="mostrarConfirmPassword = !mostrarConfirmPassword">
              {{ mostrarConfirmPassword ? '🙈' : '👁' }}
            </button>
          </div>
        </div>

        <button class="primary-button shimmer-btn" @click="handleRegister">
          Registrarse
        </button>

        <button class="secondary-button" @click="volverALogin">
          Volver al Login
        </button>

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
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { registerUser } from "../utilidades/auth.js"

const router = useRouter();

// 🔹 Variables reactivas
const nombre = ref("");
const email = ref("");
const localizacion = ref("");
const password = ref("");
const confirmPassword = ref("");
const mostrarPassword = ref(false);
const mostrarConfirmPassword = ref(false);

const inputLocalizacionRef = ref(null);

// 🔹 Google Autocomplete
onMounted(() => {
  if (typeof google !== "undefined" && google.maps && google.maps.places) {

    const autocompleteLocalizacion = new google.maps.places.Autocomplete(
      inputLocalizacionRef.value,
      {
        types: ["(cities)"],
        componentRestrictions: { country: "es" }
      }
    );

    autocompleteLocalizacion.addListener("place_changed", () => {
      const place = autocompleteLocalizacion.getPlace();
      if (place.formatted_address) {
        localizacion.value = place.formatted_address;
      }
    });

  } else {
    console.warn("Google Maps API no cargada");
  }
});

function volverALogin() {
  router.push({ name: "Login" });
};

// 🔹 Registro
async function handleRegister() {
  if (!nombre.value || !email.value || !password.value || !confirmPassword.value) {
    alert("Completa todos los campos")
    return
  }

  if (password.value.length < 6) {
    alert("La contraseña debe tener al menos 6 caracteres")
    return
  }

  if (password.value !== confirmPassword.value) {
    alert("Las contraseñas no coinciden")
    return
  }

  // Crear usuario en Supabase Auth
  const user = await registerUser(email.value, password.value, nombre.value)

  if (!user) {
    alert("Error al registrar. Revisa el email o intenta más tarde.")
    return
  }

  console.log("Usuario Supabase creado:", {
    id: user.id,
    email: user.email,
    nombre: nombre.value,
    localizacion: localizacion.value,
  })

  alert("Registro exitoso. Ahora puedes iniciar sesión.")
  router.push({ name: "Login" })
}

// 🔹 Reset
function resetForm() {
  nombre.value = ""
  email.value = ""
  localizacion.value = ""
  password.value = ""
  confirmPassword.value = ""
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
  justify-content: flex-start;
  min-height: 100vh;
  background-color: #f8f9fa;
  padding-top: 40px;
  position: relative;
  overflow: hidden;
  padding-bottom: 40px;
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
  padding: 30px 30px;
  width: 90%;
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
  margin-bottom: 25px;
  color: #333;
  text-align: center;
}

.form-wrapper {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.input-group {
  margin-bottom: 10px;
}

.input-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 700;
  margin-bottom: 6px;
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
  margin-top: 15px;
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 25px -5px rgba(126, 219, 118, 0.5);
}

.primary-button:active {
  transform: scale(0.98);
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