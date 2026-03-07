<template>
  <div class="profile-page">
    <!-- Botón Volver -->
    <button class="back-btn" @click="goBack">
      <span class="icon">←</span> Volver
    </button>

    <div class="logo-container">
      <img class="logo" src="/assets/Portexlogo.JPG" alt="Portex logo" />
    </div>

    <div class="profile-card glass-card">
      <div class="header-section">
        <div class="avatar-large">
          <span>👤</span>
        </div>
        <h2>Mi Perfil</h2>
        <p class="role-badge">{{ form.role.toUpperCase() }}</p>
      </div>

      <div class="info-list">
        <!-- Nombre -->
        <div class="info-item">
          <div class="info-content">
            <span class="label">Nombre completo</span>
            <p v-if="!editMode.name" class="value">{{ form.name || 'No especificado' }}</p>
            <input v-else v-model="form.name" type="text" class="edit-input" />
          </div>
          <button class="edit-toggle" @click="toggleEdit('name')">
            {{ editMode.name ? 'Guardar' : 'Modificar' }}
          </button>
        </div>

        <!-- Email -->
        <div class="info-item">
          <div class="info-content">
            <span class="label">Correo electrónico</span>
            <p v-if="!editMode.email" class="value">{{ form.email }}</p>
            <div v-else class="edit-field-group">
              <input v-model="form.email" type="email" class="edit-input" />
              <small class="hint">Te enviaremos un correo de confirmación.</small>
            </div>
          </div>
          <button class="edit-toggle" @click="toggleEdit('email')">
            {{ editMode.email ? 'Guardar' : 'Modificar' }}
          </button>
        </div>

        <!-- Teléfono -->
        <div class="info-item">
          <div class="info-content">
            <span class="label">Teléfono</span>
            <p v-if="!editMode.phone" class="value">{{ form.phone || 'No especificado' }}</p>
            <input v-else v-model="form.phone" type="text" class="edit-input" />
          </div>
          <button class="edit-toggle" @click="toggleEdit('phone')">
            {{ editMode.phone ? 'Guardar' : 'Modificar' }}
          </button>
        </div>

        <!-- Dirección -->
        <div class="info-item border-none">
          <div class="info-content">
            <span class="label">Dirección / Ciudad</span>
            <p v-if="!editMode.address" class="value">{{ form.address || 'No especificado' }}</p>
            <input v-else v-model="form.address" type="text" class="edit-input" />
          </div>
          <button class="edit-toggle" @click="toggleEdit('address')">
            {{ editMode.address ? 'Guardar' : 'Modificar' }}
          </button>
        </div>

        <div class="divider"></div>

        <!-- Fecha Creación -->
        <div class="info-item static">
          <div class="info-content">
            <span class="label">Miembro desde</span>
            <p class="value secondary">{{ formatFriendlyDate(createdAt) }}</p>
          </div>
        </div>

      </div>

      <div v-if="hasChanges" class="footer-actions">
        <button class="primary-button shimmer-btn" @click="saveAllChanges" :disabled="saving">
          {{ saving ? 'Guardando...' : 'GUARDAR TODO' }}
        </button>
      </div>
    </div>

    <!-- Fondo Geométrico compatible con el resto de la app -->
    <div class="geometric-footer">
      <div class="triangle-black-left"></div>
      <div class="triangle-green-center"></div>
      <div class="triangle-black-right"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../utilidades/supabase'
import { getCurrentUser, completeUserSession } from '../utilidades/auth'

const router = useRouter()
const saving = ref(false)
const createdAt = ref(null)
const user = ref(null)

const form = ref({
  name: '',
  phone: '',
  address: '',
  email: '',
  role: 'user'
})

const initialData = ref({})

const editMode = ref({
  name: false,
  phone: false,
  address: false,
  email: false
})

onMounted(async () => {
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  if (!currentUser) {
    router.push('/login')
    return
  }
  
  user.value = currentUser
  createdAt.value = currentUser.created_at
  form.value.email = currentUser.email || ''

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .maybeSingle()

  if (!error && data) {
    form.value.name = data.name || ''
    form.value.phone = data.phone || ''
    form.value.address = data.address || ''
    form.value.role = data.role || 'user'
    
    // Guardar estado inicial para detectar cambios
    initialData.value = { ...form.value }
  }
})

const hasChanges = computed(() => {
  return JSON.stringify(form.value) !== JSON.stringify(initialData.value)
})

function toggleEdit(field) {
  if (editMode.value[field]) {
    editMode.value[field] = false
  } else {
    editMode.value[field] = true
  }
}

async function saveAllChanges() {
  saving.value = true
  try {
    // 1. Actualizar tabla profiles
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        name: form.value.name,
        phone: form.value.phone,
        address: form.value.address
      })
      .eq('id', user.value.id)

    if (profileError) throw profileError

    // 2. Actualizar email si cambió
    if (form.value.email !== user.value.email) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: form.value.email
      })
      if (emailError) throw emailError
      alert('Se ha enviado un correo de confirmación a tu nuevo email.')
    }

    // 3. Sincronizar localStorage
    await completeUserSession(user.value)
    
    initialData.value = { ...form.value }
    Object.keys(editMode.value).forEach(k => editMode.value[k] = false)
    alert('Perfil actualizado con éxito.')
  } catch (err) {
    alert('Error: ' + err.message)
  } finally {
    saving.value = false
  }
}

function formatFriendlyDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
}

function goBack() {
  router.back()
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

.profile-page {
  font-family: 'Montserrat', sans-serif;
  min-height: 100vh;
  background-color: #f8f9fa;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px 100px;
  position: relative;
  overflow-x: hidden;
}

.back-btn {
  position: absolute;
  top: 20px;
  left: 20px;
  background: white;
  border: 1px solid #eee;
  padding: 10px 15px;
  border-radius: 20px;
  font-weight: 700;
  cursor: pointer;
  z-index: 100;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-container {
  margin-bottom: 25px;
  z-index: 10;
}

.logo {
  max-width: 150px;
  border-radius: 15px;
}

.profile-card {
  width: 100%;
  max-width: 500px;
  padding: 30px;
  z-index: 10;
  animation: fadeInUp 0.5s ease backwards;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.glass-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 10px 40px rgba(0,0,0,0.08);
  border-radius: 28px;
}

.header-section {
  text-align: center;
  margin-bottom: 30px;
}

.avatar-large {
  width: 80px;
  height: 80px;
  background: white;
  border: 3px solid #7EDB76;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.5rem;
  margin: 0 auto 15px;
  box-shadow: 0 8px 20px rgba(126, 219, 118, 0.2);
}

h2 {
  font-weight: 800;
  margin-bottom: 8px;
  color: #1a1a1a;
}

.role-badge {
  display: inline-block;
  background: #000;
  color: #7EDB76;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 1px;
}

.info-list {
  display: flex;
  flex-direction: column;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid #f0f0f0;
}

.border-none {
  border-bottom: none;
}

.info-content {
  flex: 1;
  padding-right: 15px;
}

.label {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  color: #888;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}

.value {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.value.secondary {
  color: #666;
}

.edit-toggle {
  background: #f0f0f0;
  border: none;
  padding: 8px 14px;
  border-radius: 15px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #555;
  cursor: pointer;
  transition: all 0.2s;
}

.edit-toggle:hover {
  background: #e0e0e0;
  color: #000;
}

.edit-input {
  width: 100%;
  padding: 10px;
  border: 2px solid #7EDB76;
  border-radius: 12px;
  font-family: inherit;
  font-size: 0.95rem;
  outline: none;
  background: #f9f9f9;
}

.edit-field-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.hint {
  font-size: 0.7rem;
  color: #999;
}

.divider {
  height: 1px;
  background: #eee;
  margin: 10px 0;
}

.static .value {
  color: #666;
}

.footer-actions {
  margin-top: 30px;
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
  box-shadow: 0 10px 20px -5px rgba(126, 219, 118, 0.4);
  transition: all 0.3s;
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

/* Fondo Geométrico Estándar */
.geometric-footer {
  position: fixed;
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

@media (max-width: 480px) {
  .profile-card {
    padding: 20px;
  }
}
</style>
