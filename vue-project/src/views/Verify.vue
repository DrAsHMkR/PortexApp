<template>
  <div class="app-container">
    <!-- HEADER -->
    <div class="header">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
      <h1 class="title">VERIFICAR CUENTA</h1>
    </div>

    <div class="contenido">
      <transition name="fadeInUp" appear>
        <div class="glass-card verify-card">
          <h2>Verifica tu correo</h2>
          
          <div v-if="loading" class="loading-state">
            <p>Cargando información...</p>
          </div>
          
          <div v-else-if="userEmail">
            <p class="instruction-text">
              Hemos enviado un enlace de verificación a:
            </p>
            <p class="email-highlight">{{ displayEmail }}</p>
            
            <p class="info-text">
              Revisa tu bandeja de entrada (y carpeta de spam). Si no lo recibiste, podés reenviarlo.
            </p>

            <div class="actions">
              <button 
                class="primary-button shimmer-btn" 
                @click="checkVerification" 
                :disabled="isChecking"
              >
                {{ isChecking ? 'Comprobando...' : 'Ya verifiqué mi correo' }}
              </button>

              <button 
                class="glass-btn" 
                @click="resendVerification" 
                :disabled="isResending || countdown > 0"
              >
                {{ isResending 
                  ? 'Reenviando...' 
                  : countdown > 0 
                    ? `Reenviar en ${countdown}s` 
                    : 'Reenviar' 
                }}
              </button>

              <button class="glass-btn secondary-btn" @click="changeEmail">
                Cambiar correo
              </button>

              <button class="glass-btn back-btn" @click="handleRegresar">
                Regresar al Login
              </button>
            </div>

            <transition name="fade">
              <p v-if="message" class="message" :class="{ success: !isError, error: isError }">
                {{ message }}
              </p>
            </transition>
          </div>

          <div v-else class="error-state">
            <p>No pudimos obtener tu información de usuario.</p>
            <button class="glass-btn danger" @click="handleRegresar">Regresar al Login</button>
          </div>
        </div>
      </transition>
    </div>

    <!-- Modal personalizado para cambiar email -->
    <transition name="fade">
      <div v-if="mostrarModalEmail" class="modal-overlay glass-overlay">
        <transition name="fadeInUp" appear>
          <div class="modal glass-card">
            <h3>Cambiar correo</h3>
            <p class="modal-info">Ingresá la nueva dirección para recibir el enlace de verificación.</p>
            
            <div class="input-group">
              <input 
                type="email" 
                v-model="nuevoEmailInput" 
                placeholder="nuevo@correo.com" 
                class="modern-input"
              />
            </div>

            <div class="modal-actions">
              <button class="primary-button small" @click="confirmarCambioEmail" :disabled="isUpdatingEmail">
                {{ isUpdatingEmail ? 'Guardando...' : 'Guardar' }}
              </button>
              <button class="glass-btn small" @click="mostrarModalEmail = false">Cancelar</button>
            </div>
            
            <p v-if="modalMessage" class="modal-error">{{ modalMessage }}</p>
          </div>
        </transition>
      </div>
    </transition>

    <!-- FONDO GEOMÉTRICO -->
    <div class="geometric-footer">
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { supabase } from '../utilidades/supabase';
import { logout, completeUserSession } from '../utilidades/auth';

const router = useRouter();
const userEmail = ref('');
const displayEmail = ref('');
const loading = ref(true);
const isResending = ref(false);
const isChecking = ref(false);
const countdown = ref(0);
const message = ref('');
const isError = ref(false);

// Refs para el modal de cambio de email
const mostrarModalEmail = ref(false);
const nuevoEmailInput = ref('');
const isUpdatingEmail = ref(false);
const modalMessage = ref('');

onMounted(async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (user) {
      userEmail.value = user.email || '';
      displayEmail.value = user.new_email || user.email || 'tu correo';

      if (user.email_confirmed_at) {
        await completeUserSession(user);
        router.push('/'); 
      }
      return;
    }

    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      if (parsed.email) {
        userEmail.value = parsed.email;
        displayEmail.value = parsed.email;
        return;
      }
    }

    message.value = 'No se encontró sesión activa.';
    isError.value = true;
  } catch (err) {
    console.error(err);
    message.value = 'Ocurrió un error inesperado.';
    isError.value = true;
  } finally {
    loading.value = false;
  }
});

const checkVerification = async () => {
  isChecking.value = true;
  message.value = '';
  isError.value = false;

  try {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error) throw error;

    if (user && user.email_confirmed_at) {
      await completeUserSession(user);
      message.value = '¡Cuenta verificada! Redirigiendo...';
      setTimeout(() => router.push('/'), 1000);
    } else {
      message.value = 'El correo aún no ha sido verificado. Revisa tu bandeja.';
      isError.value = true;
    }
  } catch (error) {
    console.error(error);
    message.value = 'Error al comprobar: ' + (error.message || 'vuelve a intentarlo.');
    isError.value = true;
  } finally {
    isChecking.value = false;
  }
};

const handleRegresar = async () => {
  await logout();
  router.push('/login');
};

const resendVerification = async () => {
  if (countdown.value > 0) return;

  isResending.value = true;
  message.value = '';
  isError.value = false;

  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: userEmail.value,
    });

    if (error) throw error;

    message.value = '¡Enviado! Revisa tu bandeja.';
    isError.value = false;

    countdown.value = 30;
    const interval = setInterval(() => {
      countdown.value--;
      if (countdown.value <= 0) clearInterval(interval);
    }, 1000);
  } catch (error) {
    message.value = error.message || 'Error al reenviar.';
    isError.value = true;
    console.error(error);
  } finally {
    isResending.value = false;
  }
};

const changeEmail = () => {
  nuevoEmailInput.value = userEmail.value;
  modalMessage.value = '';
  mostrarModalEmail.value = true;
};

const confirmarCambioEmail = async () => {
  const newEmail = nuevoEmailInput.value;
  
  if (!newEmail || newEmail === userEmail.value) {
    modalMessage.value = 'Ingresá un correo diferente.';
    return;
  }

  isUpdatingEmail.value = true;
  modalMessage.value = '';

  try {
    const { error } = await supabase.auth.updateUser({ email: newEmail });

    if (error) throw error;

    message.value = 'Se envió una confirmación al nuevo correo.';
    isError.value = false;
    userEmail.value = newEmail;
    displayEmail.value = newEmail;
    mostrarModalEmail.value = false;
  } catch (error) {
    modalMessage.value = error.message || 'Error al cambiar correo.';
    console.error(error);
  } finally {
    isUpdatingEmail.value = false;
  }
};
</script>


<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap');

.app-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  font-family: 'Montserrat', sans-serif;
  position: relative;
  overflow-x: hidden;
  background: #f8f9fa;
}

.header {
  text-align: center;
  padding: 30px 0 10px;
  z-index: 10;
}

.logo {
  max-width: 140px;
  border-radius: 20px;
}

.title {
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 2px;
  color: #333;
  margin-top: 10px;
  opacity: 0.7;
}

.contenido {
  flex: 1;
  padding: 20px;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  z-index: 2;
}

.verify-card {
  width: 100%;
  max-width: 400px;
  padding: 30px;
  text-align: center;
  margin-top: 20px;
}

.glass-card {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
  border-radius: 24px;
}

h2 {
  font-weight: 800;
  font-size: 1.5rem;
  color: #1a1a1a;
  margin-bottom: 20px;
}

.instruction-text {
  color: #666;
  font-weight: 500;
  margin-bottom: 8px;
}

.email-highlight {
  font-weight: 800;
  color: #333;
  font-size: 1.1rem;
  margin-bottom: 20px;
  word-break: break-all;
}

.info-text {
  color: #888;
  font-size: 0.9rem;
  line-height: 1.5;
  margin-bottom: 30px;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 10px 20px -5px rgba(126, 219, 118, 0.4);
}

.primary-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  box-shadow: none;
}

.shimmer-btn {
  background: linear-gradient(90deg, #7EDB76 0%, #9eff96 50%, #7EDB76 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

.glass-btn {
  width: 100%;
  padding: 14px;
  border-radius: 30px;
  border: 1px solid rgba(0,0,0,0.1);
  background: white;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
  color: #333;
}

.glass-btn.danger {
  color: #D32F2F;
  border-color: rgba(211, 47, 47, 0.1);
  margin-top: 20px;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fadeInUp-enter-active {
  animation: fadeInUp 0.5s ease;
}

.message {
  margin-top: 20px;
  font-weight: 700;
  font-size: 0.9rem;
}

.success { color: #28a745; }
.error { color: #dc3545; }

.modern-input {
  width: 100%;
  padding: 14px 18px;
  border: 2px solid #eee;
  border-radius: 30px;
  font-family: inherit;
  font-size: 1rem;
  transition: all 0.3s ease;
  background: #f9f9f9;
}

.modern-input:focus {
  outline: none;
  border-color: #7EDB76;
  background: white;
  box-shadow: 0 0 0 4px rgba(126, 219, 118, 0.15);
}

/* Estilos para el modal personalizado */
.modal-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 20px;
}

.modal {
  width: 100%;
  max-width: 380px;
  padding: 30px;
  text-align: center;
}

.modal h3 {
  font-weight: 800;
  margin-top: 0;
  margin-bottom: 10px;
}

.modal-info {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 20px;
}

.input-group {
  margin-bottom: 20px;
}

.small {
  margin-top: 0 !important;
  font-size: 0.9rem !important;
  padding: 12px 20px !important;
  width: auto !important;
  min-width: 100px;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.modal-error {
  color: #dc3545;
  font-size: 0.8rem;
  font-weight: 600;
  margin-top: 15px;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

.geometric-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 25vh;
  z-index: 1;
  pointer-events: none;
  opacity: 0.3;
}

.triangle-green-center {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 100px solid transparent;
  border-right: 100px solid transparent;
  border-bottom: 180px solid #7EDB76;
  z-index: 3;
}

.triangle-black-left {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 0;
  border-right: 100px solid transparent;
  border-bottom: 100px solid black;
  z-index: 2;
}

.triangle-black-right {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 0;
  height: 0;
  border-left: 100px solid transparent;
  border-bottom: 100px solid black;
  z-index: 2;
}
</style>
