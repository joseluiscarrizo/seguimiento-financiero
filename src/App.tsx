import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Datos } from './lib/tipos.ts'
import type { Cambio } from './lib/calculos.ts'
import { almacenLocal, almacenNube, type Almacen } from './lib/almacen.ts'
import { supabase } from './lib/supabase.ts'
import { Entrar, NuevaClave } from './paginas/Acceso.tsx'
import Dashboard from './paginas/Dashboard.tsx'
import Movimientos from './paginas/Movimientos.tsx'
import Informes from './paginas/Informes.tsx'

const PAGINAS = [['dashboard', 'Dashboard'], ['ingresos', 'Ingresos'], ['egresos', 'Egresos'], ['informes', 'Informes']] as const
type Pagina = (typeof PAGINAS)[number][0]
const paginaActual = (): Pagina => PAGINAS.find(([id]) => id === location.hash.slice(1))?.[0] ?? 'dashboard'

/** Guarda y devuelve si salió bien; la pantalla solo cambia cuando el dato ya está escrito. */
export type Guardar = (cambio: Cambio) => Promise<boolean>

export default function App() {
  return supabase ? <ConSesion db={supabase} /> : <Programa almacen={almacenLocal} />
}

function ConSesion({ db }: { db: SupabaseClient }) {
  // undefined: aún no se sabe si hay sesión.
  const [usuario, setUsuario] = useState<{ id: string; email: string } | null>()
  const [cambiarClave, setCambiarClave] = useState(false)
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'PASSWORD_RECOVERY') setCambiarClave(true)
      const nuevo = sesion ? { id: sesion.user.id, email: sesion.user.email ?? '' } : null
      // La renovación de la sesión llega cada hora: mismo usuario, nada que recargar.
      setUsuario(antes => (antes && nuevo && antes.id === nuevo.id ? antes : nuevo))
    })
    return () => data.subscription.unsubscribe()
  }, [db])
  const almacen = useMemo(() => almacenNube(db), [db])

  if (usuario === undefined) return <main><p className="suave">Cargando…</p></main>
  if (!usuario) return <Entrar db={db} />
  if (cambiarClave) return <NuevaClave db={db} onLista={() => setCambiarClave(false)} />
  // La key separa a un usuario de otro: al cambiar de cuenta no queda nada en pantalla.
  return <Programa key={usuario.id} almacen={almacen} email={usuario.email} onSalir={() => db.auth.signOut({ scope: 'local' })} />
}

function Programa({ almacen, email, onSalir }: { almacen: Almacen; email?: string; onSalir?: () => void }) {
  const [pagina, setPagina] = useState(paginaActual)
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const actuales = useRef<Datos | null>(null)
  const escrituras = useRef(0)
  const mostrar = (d: Datos) => { actuales.current = d; setDatos(d) }

  useEffect(() => {
    const alCambiar = () => setPagina(paginaActual())
    addEventListener('hashchange', alCambiar)
    return () => removeEventListener('hashchange', alCambiar)
  }, [])

  useEffect(() => {
    let vivo = true, cargando = false
    const cargar = async () => {
      if (cargando) return
      cargando = true
      const antes = escrituras.current
      try {
        const d = await almacen.cargar()
        // Si se guardó algo mientras tanto, esta lectura puede ser vieja: se descarta.
        if (vivo && antes === escrituras.current) mostrar(d)
        if (vivo) setError('')
      } catch (e) {
        console.error(e)
        if (vivo && !actuales.current) setError('No se pudieron cargar los datos. Comprueba la conexión y recarga la página.')
      } finally { cargando = false }
    }
    cargar()
    // Al volver a la app, traer lo apuntado desde otro dispositivo.
    const alVolver = () => { if (document.visibilityState === 'visible') cargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => { vivo = false; document.removeEventListener('visibilitychange', alVolver) }
  }, [almacen])

  const guardar: Guardar = useCallback(async cambio => {
    escrituras.current++
    try {
      mostrar(await almacen.guardar(actuales.current!, cambio))
      setError(''); return true
    } catch (e) {
      setError(`No se guardó. ${(e as Error).message}`); scrollTo({ top: 0 }); return false
    } finally { escrituras.current++ }
  }, [almacen])

  return (
    <>
      <header className="cabecera">
        <strong>Seguimiento financiero</strong>
        <nav aria-label="Páginas">
          {PAGINAS.map(([id, nombre]) => (
            <a key={id} href={`#${id}`} aria-current={pagina === id ? 'page' : undefined}>{nombre}</a>
          ))}
        </nav>
        {onSalir && <button className="salir" title={email} onClick={onSalir}>Salir</button>}
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {!datos ? !error && <p className="suave">Cargando…</p>
          : pagina === 'dashboard' ? <Dashboard datos={datos} />
            : pagina === 'informes' ? <Informes datos={datos} />
              : <Movimientos key={pagina} clase={pagina === 'ingresos' ? 'ingreso' : 'egreso'} datos={datos} guardar={guardar} />}
      </main>
    </>
  )
}
