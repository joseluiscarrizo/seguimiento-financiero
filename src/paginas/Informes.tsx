import { useState } from 'react'
import type { Datos } from '../lib/tipos.ts'
import { enRango, porTipo, totales } from '../lib/calculos.ts'
import { euros } from '../lib/dinero.ts'
import { hoy, mesDe, mover, rangoDe, tituloRango, tramos, type Modo } from '../lib/periodos.ts'
import { BarrasTipo, Columnas } from '../componentes/Graficos.tsx'
import Tabla from '../componentes/Tabla.tsx'

const MODOS: [Modo, string][] = [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['rango', 'Rango']]

export default function Informes({ datos }: { datos: Datos }) {
  const [modo, setModo] = useState<Modo>('mes')
  const [ref, setRef] = useState(hoy())
  const [libre, setLibre] = useState({ desde: mesDe(hoy()).desde, hasta: hoy() })
  const valido = modo !== 'rango' || (!!libre.desde && !!libre.hasta && libre.desde <= libre.hasta)
  const rango = modo === 'rango' ? libre : rangoDe(modo, ref)
  const ms = valido ? enRango(datos.movimientos, rango) : []
  const t = totales(ms, datos.tipos)
  return (
    <>
      <h1>Informes</h1>
      <div className="panel fila">
        <div className="modos" role="group" aria-label="Periodo del informe">
          {MODOS.map(([id, nombre]) => <button key={id} aria-pressed={modo === id} onClick={() => setModo(id)}>{nombre}</button>)}
        </div>
        {modo === 'rango' ? <>
          <label className="linea">Desde<input type="date" value={libre.desde} onChange={e => setLibre({ ...libre, desde: e.target.value })} /></label>
          <label className="linea">Hasta<input type="date" value={libre.hasta} onChange={e => setLibre({ ...libre, hasta: e.target.value })} /></label>
        </> : <>
          <button aria-label="Periodo anterior" onClick={() => setRef(mover(modo, ref, -1))}>‹</button>
          <input className="corto" type="date" aria-label="Ir a la fecha" value={ref} onChange={e => e.target.value && setRef(e.target.value)} />
          <button aria-label="Periodo siguiente" onClick={() => setRef(mover(modo, ref, 1))}>›</button>
          <button onClick={() => setRef(hoy())}>Hoy</button>
        </>}
      </div>
      {!valido ? <p className="error" role="alert">Elige las dos fechas, con «Desde» anterior o igual a «Hasta».</p> : <>
        <h2>{tituloRango(rango)}</h2>
        <div className="cifras">
          <div className="panel"><span>Balance</span><b className="heroe">{euros(t.balance)}</b></div>
          <div className="panel"><span>Ingresos</span><b>{euros(t.ingreso)}</b></div>
          <div className="panel"><span>Egresos</span><b>{euros(t.egreso)}</b></div>
        </div>
        {rango.desde !== rango.hasta && <section className="panel"><h2>Evolución</h2><Columnas tramos={tramos(rango)} movimientos={ms} tipos={datos.tipos} /></section>}
        <div className="dos iguales">
          <section className="panel"><h2>Ingresos por tipo</h2><BarrasTipo filas={porTipo(ms, datos.tipos, 'ingreso')} color="ing" vacio="Sin ingresos en este periodo." /></section>
          <section className="panel"><h2>Egresos por tipo</h2><BarrasTipo filas={porTipo(ms, datos.tipos, 'egreso')} color="egr" vacio="Sin egresos en este periodo." /></section>
        </div>
        <section className="panel"><h2>Movimientos del periodo</h2><Tabla movimientos={ms} tipos={datos.tipos} conClase vacio="No hay movimientos en este periodo." /></section>
      </>}
    </>
  )
}
