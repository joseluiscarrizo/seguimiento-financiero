import { useEffect, useRef, useState } from 'react'
import { euros } from '../lib/dinero.ts'
import { totales, enRango } from '../lib/calculos.ts'
import type { Movimiento, Tipo } from '../lib/tipos.ts'
import type { Tramo } from '../lib/periodos.ts'

function escala(maximo: number) {
  const bruto = Math.max(maximo, 100) / 100 / 4
  const base = 10 ** Math.floor(Math.log10(bruto))
  const paso = Math.max(1, [1, 2, 5, 10].map(n => n * base).find(p => p >= bruto)!)
  const n = Math.max(1, Math.ceil(maximo / 100 / paso))
  return Array.from({ length: n + 1 }, (_, i) => i * paso * 100)
}
const eje = (c: number) => {
  const e = c / 100
  return e >= 1e6 ? `${(e / 1e6).toLocaleString('es-ES')} M€` : `${e.toLocaleString('es-ES', { useGrouping: true })} €`
}

const ALTO = 240, ARRIBA = 12, ABAJO = 26
/** Ingresos y egresos por tramo de tiempo. */
export function Columnas({ tramos, movimientos, tipos }: { tramos: Tramo[]; movimientos: Movimiento[]; tipos: Tipo[] }) {
  const caja = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(600)
  const [activo, setActivo] = useState<number | null>(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setAncho(e.contentRect.width))
    o.observe(caja.current!)
    return () => o.disconnect()
  }, [])
  const filas = tramos.map(t => ({ ...t, ...totales(enRango(movimientos, t), tipos) }))
  const marcas = escala(Math.max(...filas.map(f => Math.max(f.ingreso, f.egreso))))
  const tope = marcas.at(-1)!
  const izq = Math.max(...marcas.map(m => eje(m).length)) * 7 + 10
  const banda = Math.max(1, ancho - izq) / filas.length
  const barra = Math.min(24, Math.max(1.5, (banda * 0.7 - 2) / 2))
  const util = ALTO - ARRIBA - ABAJO
  const y = (c: number) => ARRIBA + util * (1 - c / tope)
  const salto = Math.ceil((Math.max(...filas.map(f => f.etiqueta.length)) * 7 + 10) / banda)
  const columna = (x: number, c: number, color: string) => {
    if (!c) return null
    const h = Math.max(1, ALTO - ABAJO - y(c)), r = Math.min(4, barra / 2, h), arriba = ALTO - ABAJO - h
    return <path fill={color} d={`M${x},${arriba + h}v${-(h - r)}q0,${-r} ${r},${-r}h${barra - 2 * r}q${r},0 ${r},${r}v${h - r}z`} />
  }
  const f = activo === null ? null : filas[activo]
  return (
    <div>
      <div className="leyenda"><span><i className="ing" />Ingresos</span><span><i className="egr" />Egresos</span></div>
      <div className="grafico" ref={caja} onPointerLeave={() => setActivo(null)}>
        <svg width={ancho} height={ALTO} role="group" aria-label="Ingresos y egresos por periodo">
          {marcas.map(m => (
            <g key={m}>
              <line x1={izq} x2={ancho} y1={y(m)} y2={y(m)} stroke={m ? 'var(--rejilla)' : 'var(--eje)'} />
              <text x={izq - 8} y={y(m) + 4} textAnchor="end">{eje(m)}</text>
            </g>
          ))}
          {filas.map((t, i) => {
            const centro = izq + banda * (i + 0.5)
            return (
              <g key={t.desde} tabIndex={0} role="img" aria-label={`${t.titulo}: ingresos ${euros(t.ingreso)}, egresos ${euros(t.egreso)}`}
                onPointerEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)}>
                <rect x={izq + banda * i} y={ARRIBA} width={banda} height={util} fill={activo === i ? 'var(--realce)' : 'transparent'} />
                {columna(centro - barra - 1, t.ingreso, 'var(--ingreso)')}
                {columna(centro + 1, t.egreso, 'var(--egreso)')}
                {i % salto === 0 && <text x={centro} y={ALTO - 8} textAnchor="middle">{t.etiqueta}</text>}
              </g>
            )
          })}
        </svg>
        {f && (
          <div className="globo" style={{ left: Math.min(Math.max(izq + banda * (activo! + 0.5), 95), Math.max(95, ancho - 95)) }}>
            <b>{f.titulo}</b>
            <span><i className="ing" />Ingresos <em>{euros(f.ingreso)}</em></span>
            <span><i className="egr" />Egresos <em>{euros(f.egreso)}</em></span>
            <span>Balance <em>{euros(f.balance)}</em></span>
          </div>
        )}
      </div>
    </div>
  )
}

export function BarrasTipo({ filas, color, vacio }: { filas: { id: string; nombre: string; centimos: number }[]; color: 'ing' | 'egr'; vacio: string }) {
  if (!filas.length) return <p className="suave">{vacio}</p>
  const total = filas.reduce((s, f) => s + f.centimos, 0)
  return (
    <ul className="barras">
      {filas.map(f => (
        <li key={f.id}>
          <span>{f.nombre}</span>
          <span className="cifra">{euros(f.centimos)} <small>{Math.round((f.centimos / total) * 100)} %</small></span>
          <div className="pista"><div className={color} style={{ width: `${(f.centimos / filas[0].centimos) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}
