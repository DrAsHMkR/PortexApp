import { supabase } from '../supabase'

export async function loginUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', data.user.id)
    .single()

  return profile ? { email: data.user.email, id: data.user.id, ...profile } : null
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', user.id)
    .single()

  return profile ? { email: user.email, id: user.id, ...profile } : null
}

export async function logout() {
  await supabase.auth.signOut()
}

export async function isAuthenticated() {
  const { data: { user } } = await supabase.auth.getUser()
  return !!user
}

export function getRouteByRole(role) {
  const roleRoutes = {
    'user': '/inicio',
    'driver': '/choferes',
    'admin': '/admin'
  }
  return roleRoutes[role] || '/login'
}
