import { supabase } from '../supabase'

export async function calcularDistancia(origen, destino) {
  return new Promise((resolve, reject) => {
    const service = new google.maps.DistanceMatrixService()

    service.getDistanceMatrix(
      {
        origins: [origen],
        destinations: [destino],
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC,
      },
      (response, status) => {
        if (status !== "OK") {
          reject("Error al calcular distancia")
          return
        }
        const distancia = response.rows[0].elements[0].distance.value
        resolve(distancia / 1000)
      }
    )
  })
}

export async function cargarPortes() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error al cargar portes:', error)
    return []
  }

  return data || []
}

export async function cargarPortesChofer() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('trips')
    .select('*, profiles!client_id(name)')
    .eq('driver_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error al cargar portes del chofer:', error)
    return []
  }

  return data || []
}
