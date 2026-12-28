import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { almacen } from './almacen.ts'

export default defineConfig(({ command, mode }) => {
  // Nombres que ya puede tener el proyecto de Vercel. Solo variables públicas.
  const env = loadEnv(mode, process.cwd(), ['VITE_SUPABASE_', 'NEXT_PUBLIC_SUPABASE_'])
  const url = env.VITE_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const clave = env.VITE_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
  // Mejor un deploy que falla que una web publicada sin base de datos.
  if (command === 'build' && process.env.VERCEL && !(url && clave)) throw new Error('Faltan las variables de Supabase en Vercel.')
  return {
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(url),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(clave),
  },
  plugins: [react(), almacen()],
  server: { host: 'localhost', port: 5180, strictPort: true, watch: { ignored: ['**/datos/**'] } },
  }
})
