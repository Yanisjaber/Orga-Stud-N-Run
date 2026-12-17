import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configManquante = !url || !key

// Type du lien reçu par mail (invitation ou réinitialisation), lu avant que le client ne nettoie l'URL.
export const typeLienInitial: 'invite' | 'recovery' | null = (() => {
  const p = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const t = p.get('type')
  return t === 'invite' || t === 'recovery' ? t : null
})()

export const supabase = createClient(url ?? 'http://localhost', key ?? 'manquante', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
