import type { Datos } from '../lib/tipos.ts'
import { enRango, porTipo, totales } from '../lib/calculos.ts'
import { euros } from '../lib/dinero.ts'
import { hoy, mesDe, nombreMes, sumarMeses, tramos } from '../lib/periodos.ts'
import { BarrasTipo, Columnas } from '../componentes/Graficos.tsx'
import Tabla from '../componentes/Tabla.tsx'

const comparar = (ahora: number, antes: number) => {
  const d = ahora - antes
  return d === 0 ? 'Igual que el mes pasado' : `${euros(Math.abs(d))} ${d > 0 ? 'más' : 'menos'} que el mes pasado`
}

export default function Dashboard({ datos }: { datos: Datos }) {
  const mes = mesDe(hoy())
  const delMes = enRango(datos.movimientos, mes)
  const t = totales(delMes, datos.tipos)
  const previo = totales(enRango(datos.movimientos, mesDe(sumarMeses(hoy(), -1))), datos.tipos)
  const ultimos = datos.movimientos.map((m, i) => ({ m, i })).sort((a, b) => b.m.fecha.localeCompare(a.m.fecha) || b.i - a.i).slice(0, 6).reverse().map(x => x.m)
  return (
    <>
      <div className="fila entre">
        <h1>{nombreMes(hoy())}</h1>
        <div className="fila"><a className="boton" href="#ingresos">Apuntar ingreso</a><a className="boton" href="#egresos">Apuntar egreso</a></div>
      </div>
      <div className="cifras">
        <div className="panel"><span>Balance del mes</span><b className="heroe">{euros(t.balance)}</b><small>{comparar(t.balance, previo.balance)}</small></div>
        <div className="panel"><span>Ingresos</span><b>{euros(t.ingreso)}</b><small>{comparar(t.ingreso, previo.ingreso)}</small></div>
        <div className="panel"><span>Egresos</span><b>{euros(t.egreso)}</b><small>{comparar(t.egreso, previo.egreso)}</small></div>
      </div>
      <div className="dos">
        <section className="panel"><h2>Últimos seis meses</h2>
          <Columnas tramos={tramos({ desde: sumarMeses(hoy(), -5), hasta: mes.hasta })} movimientos={datos.movimientos} tipos={datos.tipos} /></section>
        <section className="panel"><h2>En qué se fue el dinero este mes</h2>
          <BarrasTipo filas={porTipo(delMes, datos.tipos, 'egreso')} color="egr" vacio="Aún no hay egresos este mes." /></section>
      </div>
      <section className="panel"><h2>Últimos movimientos</h2>
        <Tabla movimientos={ultimos} tipos={datos.tipos} conClase vacio="Todavía no hay movimientos. Apunta el primero en Ingresos o en Egresos." /></section>
    </>
  )
}
