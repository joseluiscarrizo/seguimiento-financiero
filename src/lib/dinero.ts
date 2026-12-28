const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: true })
export const euros = (centimos: number) => formato.format(centimos / 100)

/** Acepta 1234,56 · 1.234,56 · 1234.56 · 1.234 (mil). Devuelve céntimos, o null si no es un importe positivo. */
export function leerImporte(texto: string): number | null {
  let t = texto.replace(/[\s€]/g, '')
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '')
  t = t.replace(',', '.')
  if (!/^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(t)) return null
  const centimos = Math.round(Number(t) * 100)
  return centimos > 0 && Number.isSafeInteger(centimos) ? centimos : null
}
export const importeEditable = (centimos: number) => (centimos / 100).toFixed(2).replace('.', ',')
