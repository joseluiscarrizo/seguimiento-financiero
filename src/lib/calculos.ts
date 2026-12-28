import type { Clase, Datos, Movimiento, Tipo } from './tipos.ts'
import type { Rango } from './periodos.ts'

export const enRango = (ms: Movimiento[], r: Rango) => ms.filter(m => m.fecha >= r.desde && m.fecha <= r.hasta)

export function totales(ms: Movimiento[], tipos: Tipo[]) {
  const clase = new Map(tipos.map(t => [t.id, t.clase]))
  let ingreso = 0, egreso = 0
  for (const m of ms) clase.get(m.tipoId) === 'ingreso' ? (ingreso += m.centimos) : (egreso += m.centimos)
  return { ingreso, egreso, balance: ingreso - egreso }
}

export const porTipo = (ms: Movimiento[], tipos: Tipo[], clase: Clase) =>
  tipos.filter(t => t.clase === clase)
    .map(t => ({ id: t.id, nombre: t.nombre, centimos: ms.filter(m => m.tipoId === t.id).reduce((s, m) => s + m.centimos, 0) }))
    .filter(f => f.centimos > 0)
    .sort((a, b) => b.centimos - a.centimos)

export type Cambio =
  | { que: 'guardar-movimiento'; movimiento: Movimiento }
  | { que: 'borrar-movimiento'; id: string }
  | { que: 'guardar-tipo'; tipo: Tipo }
  | { que: 'borrar-tipo'; id: string }

const poner = <T extends { id: string }>(lista: T[], x: T) =>
  lista.some(y => y.id === x.id) ? lista.map(y => (y.id === x.id ? x : y)) : [...lista, x]

export function aplicarCambio(d: Datos, c: Cambio): Datos {
  switch (c.que) {
    case 'guardar-movimiento': return { ...d, movimientos: poner(d.movimientos, c.movimiento) }
    case 'borrar-movimiento': return { ...d, movimientos: d.movimientos.filter(m => m.id !== c.id) }
    case 'guardar-tipo': return { ...d, tipos: poner(d.tipos, c.tipo) }
    case 'borrar-tipo': return { ...d, tipos: d.tipos.filter(t => t.id !== c.id) }
  }
}
export const enUso = (d: Datos, tipoId: string) => d.movimientos.filter(m => m.tipoId === tipoId).length
/** Devuelve el motivo por el que el nombre no vale, o null si vale. */
export function errorNombre(d: Datos, clase: Clase, nombre: string, propioId?: string): string | null {
  if (!nombre.trim()) return 'Escribe un nombre.'
  const igual = d.tipos.some(t => t.clase === clase && t.id !== propioId && t.nombre.toLowerCase() === nombre.trim().toLowerCase())
  return igual ? 'Ya existe un tipo con ese nombre.' : null
}
