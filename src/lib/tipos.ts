export type Clase = 'ingreso' | 'egreso'
export interface Tipo { id: string; clase: Clase; nombre: string; archivado: boolean }
export interface Movimiento {
  id: string
  tipoId: string
  /** Día del calendario, AAAA-MM-DD. Nunca se pasa a Date a secas. */
  fecha: string
  /** En céntimos, para que las sumas sean exactas. */
  centimos: number
  detalle: string
  notas: string
}
export interface Datos { version: number; tipos: Tipo[]; movimientos: Movimiento[] }

const crear = (clase: Clase, nombres: string[]): Tipo[] =>
  nombres.map(nombre => ({ id: `${clase}-${nombre.toLowerCase().replace(/\s+/g, '-')}`, clase, nombre, archivado: false }))

export const datosIniciales = (): Datos => ({
  version: 0,
  tipos: [
    ...crear('ingreso', ['Trabajo', 'Ventas', 'Comisiones', 'Otros ingresos']),
    ...crear('egreso', ['Trabajo', 'Combustible', 'Trabajador', 'Dietas', 'Varios']),
  ],
  movimientos: [],
})
