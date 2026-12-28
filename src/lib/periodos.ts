// Las fechas son días del calendario en texto (AAAA-MM-DD). Se calculan en UTC
// de principio a fin, así el resultado no depende de dónde esté el ordenador.
export type Modo = 'dia' | 'semana' | 'mes' | 'rango'
export interface Rango { desde: string; hasta: string }
export interface Tramo extends Rango { etiqueta: string; titulo: string }

const aDate = (f: string) => new Date(f + 'T00:00:00Z')
const aTexto = (d: Date) => d.toISOString().slice(0, 10)
export const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const sumarDias = (f: string, n: number) => {
  const d = aDate(f); d.setUTCDate(d.getUTCDate() + n); return aTexto(d)
}
export const sumarMeses = (f: string, n: number) => {
  const d = aDate(f); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); return aTexto(d)
}
export const lunes = (f: string) => sumarDias(f, -((aDate(f).getUTCDay() + 6) % 7))
export const mesDe = (f: string): Rango => {
  const desde = f.slice(0, 7) + '-01'
  return { desde, hasta: sumarDias(sumarMeses(desde, 1), -1) }
}
export const diasEntre = (r: Rango) => Math.round((+aDate(r.hasta) - +aDate(r.desde)) / 864e5) + 1

export function rangoDe(modo: Exclude<Modo, 'rango'>, ref: string): Rango {
  if (modo === 'dia') return { desde: ref, hasta: ref }
  if (modo === 'semana') return { desde: lunes(ref), hasta: sumarDias(lunes(ref), 6) }
  return mesDe(ref)
}
export const mover = (modo: Exclude<Modo, 'rango'>, ref: string, n: number) =>
  modo === 'mes' ? sumarMeses(ref, n) : sumarDias(ref, modo === 'semana' ? 7 * n : n)

const fmt = (f: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...o, timeZone: 'UTC' }).format(aDate(f))
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const fechaCorta = (f: string) => fmt(f, { day: '2-digit', month: '2-digit', year: 'numeric' })
export const nombreMes = (f: string) => mayuscula(fmt(f, { month: 'long', year: 'numeric' }))
export const nombreDia = (f: string) => mayuscula(fmt(f, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
export const tituloRango = (r: Rango) =>
  r.desde === r.hasta ? nombreDia(r.desde)
    : r.desde === mesDe(r.desde).desde && r.hasta === mesDe(r.desde).hasta ? nombreMes(r.desde)
      : `${fechaCorta(r.desde)} – ${fechaCorta(r.hasta)}`

/** Parte el rango en columnas: días hasta 31, semanas hasta 120 y meses de ahí en adelante. */
export function tramos(r: Rango): Tramo[] {
  const n = diasEntre(r)
  const paso = n <= 31 ? 'dia' : n <= 120 ? 'semana' : 'mes'
  const lista: Tramo[] = []
  for (let desde = r.desde; desde <= r.hasta;) {
    const fin = rangoDe(paso, desde).hasta
    const hasta = fin < r.hasta ? fin : r.hasta
    lista.push({
      desde, hasta,
      etiqueta: paso === 'mes' ? fmt(desde, { month: 'short', year: '2-digit' })
        : paso === 'semana' ? fmt(desde, { day: 'numeric', month: 'short' })
          : n <= 7 ? mayuscula(fmt(desde, { weekday: 'short', day: 'numeric' })) : String(Number(desde.slice(8))),
      titulo: tituloRango({ desde, hasta }),
    })
    desde = sumarDias(hasta, 1)
  }
  return lista
}
