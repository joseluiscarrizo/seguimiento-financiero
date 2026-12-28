import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Sin estas variables la app trabaja en modo local, con el archivo de este ordenador. */
export const supabase = url && clave ? createClient(url, clave) : null
