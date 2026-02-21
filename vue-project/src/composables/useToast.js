import { ref } from 'vue'

const toasts = ref([])

export function useToast() {
  function mostrar(mensaje, tipo = 'error', duracion = 4000) {
    const id = Date.now()
    toasts.value.push({ id, mensaje, tipo })
    setTimeout(() => {
      toasts.value = toasts.value.filter(t => t.id !== id)
    }, duracion)
  }

  return {
    toasts,
    error: (msg) => mostrar(msg, 'error'),
    exito: (msg) => mostrar(msg, 'exito'),
    aviso: (msg) => mostrar(msg, 'aviso'),
  }
}
