<script setup>
import { useToast } from '../composables/useToast'
const { toasts } = useToast()
</script>

<template>
  <Teleport to="body">
    <div class="toast-wrapper">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :class="['toast', toast.tipo]"
        >
          <span class="toast-icono">
            {{ toast.tipo === 'exito' ? '✓' : toast.tipo === 'aviso' ? '!' : '✕' }}
          </span>
          <span class="toast-mensaje">{{ toast.mensaje }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;800&display=swap');

.toast-wrapper {
  position: fixed;
  bottom: 24px;
  right: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  z-index: 9999;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-radius: 20px;
  border: 2px solid #000;
  font-family: 'Montserrat', sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  min-width: 260px;
  max-width: 340px;
  box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.85);
  pointer-events: all;
}

.toast.error {
  background-color: #FF6B6B;
  color: #000;
}

.toast.exito {
  background-color: #7EDB76;
  color: #000;
}

.toast.aviso {
  background-color: #FFD166;
  color: #000;
}

.toast-icono {
  font-size: 1rem;
  font-weight: 800;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid #000;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.toast-mensaje {
  flex: 1;
  line-height: 1.4;
}

/* Animación */
.toast-enter-active {
  animation: slideIn 0.3s ease;
}
.toast-leave-active {
  animation: slideOut 0.3s ease forwards;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(80px); }
  to   { opacity: 1; transform: translateX(0); }
}

@keyframes slideOut {
  from { opacity: 1; transform: translateX(0); }
  to   { opacity: 0; transform: translateX(80px); }
}

/* Responsive: en mobile va centrado abajo */
@media (max-width: 480px) {
  .toast-wrapper {
    bottom: 16px;
    right: 16px;
    left: 16px;
  }

  .toast {
    max-width: 100%;
    min-width: unset;
  }
}
</style>
