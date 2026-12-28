import test from 'node:test'
import assert from 'node:assert/strict'
import { leerImporte } from '../src/lib/dinero.ts'
import { mover, rangoDe, tramos } from '../src/lib/periodos.ts'
import { enRango, porTipo, totales } from '../src/lib/calculos.ts'
import { datosIniciales } from '../src/lib/tipos.ts'

test('lee importes escritos a la española y con punto decimal', () => {
  for (const [t, v] of [['1234,56', 123456], ['1.234,56', 123456], ['1234.56', 123456], ['1.234', 123400], ['12,5 €', 1250], ['1,15', 115]] as const)
    assert.equal(leerImporte(t), v, t)
  for (const t of ['', '0', '-5', 'abc', '1,2,3', '1.23,4', '1,234.56', '12,345']) assert.equal(leerImporte(t), null, t)
})

test('la semana va de lunes a domingo y cruza el año', () => {
  assert.deepEqual(rangoDe('semana', '2026-12-28'), { desde: '2026-12-28', hasta: '2027-01-03' })
  assert.deepEqual(rangoDe('semana', '2027-01-03'), { desde: '2026-12-28', hasta: '2027-01-03' })
})

test('meses: fin de mes, bisiesto y retroceso desde el día 31', () => {
  assert.equal(rangoDe('mes', '2028-02-10').hasta, '2028-02-29')
  assert.equal(mover('mes', '2026-12-31', -1), '2026-11-01')
})

test('los tramos cubren el rango sin huecos ni días repetidos', () => {
  for (const r of [{ desde: '2026-10-07', hasta: '2026-12-28' }, { desde: '2026-01-15', hasta: '2026-12-28' }, rangoDe('mes', '2026-03-29')]) {
    const t = tramos(r)
    assert.equal(t[0].desde, r.desde)
    assert.equal(t.at(-1)!.hasta, r.hasta)
    for (let i = 1; i < t.length; i++) assert.equal(mover('dia', t[i - 1].hasta, 1), t[i].desde)
  }
})

test('totales incluyen los bordes y separan los dos tipos "Trabajo"', () => {
  const { tipos } = datosIniciales()
  const m = (id: string, tipoId: string, fecha: string, centimos: number) => ({ id, tipoId, fecha, centimos, detalle: '', notas: '' })
  const ms = [m('1', 'ingreso-trabajo', '2026-12-01', 10010), m('2', 'egreso-trabajo', '2026-12-31', 5020), m('3', 'egreso-dietas', '2027-01-01', 999)]
  const dic = enRango(ms, rangoDe('mes', '2026-12-15'))
  assert.deepEqual(totales(dic, tipos), { ingreso: 10010, egreso: 5020, balance: 4990 })
  assert.deepEqual(porTipo(dic, tipos, 'egreso').map(f => f.centimos), [5020])
})
