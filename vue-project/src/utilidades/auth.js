import { supabase } from '../supabase'

export async function loginUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    console.error('[auth] signInWithPassword error:', error.message)
    return null
  }
  if (!data.user) return null

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', data.user.id)
    .single()

  if (profileError) {
    console.warn('[auth] No se encontró perfil en profiles para este usuario:', profileError.message)
  }

  return {
    email: data.user.email,
    id: data.user.id,
    name: profile?.name ?? email.split('@')[0],
    role: profile?.role ?? 'user',
  }
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.warn('[auth] No se encontró perfil en profiles:', profileError.message)
  }

  return {
    email: user.email,
    id: user.id,
    name: profile?.name ?? user.email.split('@')[0],
    role: profile?.role ?? 'user',
  }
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
