import type { SupabaseClient } from '@supabase/supabase-js'
import { datosIniciales, type Datos, type Movimiento, type Tipo } from './tipos.ts'
import { aplicarCambio, type Cambio } from './calculos.ts'

export interface Almacen {
  cargar(): Promise<Datos>
  /** Escribe el cambio y devuelve los datos resultantes. Lanza un Error con texto para el usuario si falla. */
  guardar(datos: Datos, cambio: Cambio): Promise<Datos>
}

// ---- Modo local: un archivo en este ordenador ----
export const almacenLocal: Almacen = {
  async cargar() {
    const r = await fetch('/api/datos')
    if (!r.ok) throw new Error((await r.json()).error)
    return (await r.json()) ?? datosIniciales()
  },
  async guardar(datos, cambio) {
    let r: Response
    try {
      r = await fetch('/api/datos', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aplicarCambio(datos, cambio)) })
    } catch { throw new Error('El programa no responde. Ábrelo de nuevo y repite el cambio.') }
    const cuerpo = await r.json()
    if (!r.ok) throw new Error(cuerpo.error)
    return cuerpo
  },
}

// ---- Modo internet: Supabase ----
const POR_PAGINA = 1000

function explicar(error: { code?: string; message: string }): Error {
  if (error.code === '23505') return new Error('Ya existe un tipo con ese nombre. Recarga la página.')
  if (error.code === '23503') return new Error('Ese tipo tiene movimientos o ya no existe. Recarga la página.')
  if (error.code === 'PGRST301' || error.code === 'PGRST303' || error.code === '42501') return new Error('La sesión ha caducado. Sal y vuelve a entrar.')
  if (/fetch|network|load failed/i.test(error.message)) return new Error('No hay conexión. Comprueba internet y repite el cambio.')
  console.error(error)
  return new Error('La base de datos no aceptó la operación.')
}

export function almacenNube(db: SupabaseClient): Almacen {
  // Supabase devuelve como mucho 1000 filas por consulta: sin paginar, los
  // totales saldrían mal en silencio a partir de ahí.
  async function todas<T>(tabla: string, columnas: string): Promise<T[]> {
    const filas: T[] = []
    for (;;) {
      const { data, error } = await db.from(tabla).select(columnas).order('creado_en').order('id').range(filas.length, filas.length + POR_PAGINA - 1)
      if (error) throw explicar(error)
      filas.push(...(data as T[]))
      if (data.length < POR_PAGINA) return filas
    }
  }
  const leerTipos = () => todas<Tipo>('finanzas_tipos', 'id, clase, nombre, archivado')

  return {
    async cargar() {
      let tipos = await leerTipos()
      if (!tipos.length) {
        // De uno en uno para que queden en este orden. Si otra pestaña los creó a la vez, valen los suyos.
        for (const { clase, nombre } of datosIniciales().tipos) {
          const { error } = await db.from('finanzas_tipos').insert({ clase, nombre })
          if (error && error.code !== '23505') throw explicar(error)
        }
        tipos = await leerTipos()
      }
      const filas = await todas<Omit<Movimiento, 'tipoId'> & { tipo_id: string }>('finanzas_movimientos', 'id, tipo_id, fecha, centimos, detalle, notas')
      return { version: 0, tipos, movimientos: filas.map(({ tipo_id, ...m }) => ({ ...m, tipoId: tipo_id })) }
    },
    async guardar(datos, cambio) {
      const { error } = await (() => {
        switch (cambio.que) {
          case 'guardar-movimiento': {
            const { tipoId, ...m } = cambio.movimiento
            return db.from('finanzas_movimientos').upsert({ ...m, tipo_id: tipoId })
          }
          case 'borrar-movimiento': return db.from('finanzas_movimientos').delete().eq('id', cambio.id)
          case 'guardar-tipo': return db.from('finanzas_tipos').upsert(cambio.tipo)
          case 'borrar-tipo': return db.from('finanzas_tipos').delete().eq('id', cambio.id)
        }
      })()
      if (error) throw explicar(error)
      return aplicarCambio(datos, cambio)
    },
  }
}
