import { useState } from 'react'
import { euros } from '../lib/dinero.ts'
import { fechaCorta } from '../lib/periodos.ts'
import type { Movimiento, Tipo } from '../lib/tipos.ts'

interface Props {
  movimientos: Movimiento[]; tipos: Tipo[]; vacio: string; conClase?: boolean
  onEditar?: (m: Movimiento) => void; onBorrar?: (id: string) => void; ocupado?: boolean
}
export default function Tabla({ movimientos, tipos, vacio, conClase, onEditar, onBorrar, ocupado }: Props) {
  const [porBorrar, setPorBorrar] = useState('')
  if (!movimientos.length) return <p className="suave">{vacio}</p>
  const tipo = new Map(tipos.map(t => [t.id, t]))
  // Más reciente primero; en el mismo día, lo último apuntado arriba.
  const orden = movimientos.map((m, i) => ({ m, i })).sort((a, b) => b.m.fecha.localeCompare(a.m.fecha) || b.i - a.i)
  return (
    <div className="desliza">
      <table>
        <thead><tr>
          <th>Fecha</th>{conClase && <th>Movimiento</th>}<th>Tipo</th><th>Detalle</th><th>Notas</th><th className="num">Importe</th>{onEditar && <th><span className="oculto">Acciones</span></th>}
        </tr></thead>
        <tbody>
          {orden.map(({ m }) => {
            const t = tipo.get(m.tipoId)
            return (
              <tr key={m.id}>
                <td className="fecha">{fechaCorta(m.fecha)}</td>
                {conClase && <td>{t?.clase === 'ingreso' ? 'Ingreso' : 'Egreso'}</td>}
                <td>{t?.nombre}</td><td>{m.detalle}</td><td className="notas">{m.notas}</td>
                <td className="num">{conClase && t?.clase === 'egreso' ? '−' : ''}{euros(m.centimos)}</td>
                {onEditar && (
                  <td className="acciones">
                    {porBorrar === m.id ? <>
                      <button className="peligro" disabled={ocupado} onClick={() => onBorrar!(m.id)}>Sí, borrar</button>
                      <button onClick={() => setPorBorrar('')}>Cancelar</button>
                    </> : <>
                      <button onClick={() => onEditar(m)}>Editar</button>
                      <button onClick={() => setPorBorrar(m.id)}>Borrar</button>
                    </>}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
