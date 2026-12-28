import { useRef, useState, type FormEvent } from 'react'
import type { Clase, Datos, Movimiento } from '../lib/tipos.ts'
import type { Guardar } from '../App.tsx'
import { enRango } from '../lib/calculos.ts'
import { euros, importeEditable, leerImporte } from '../lib/dinero.ts'
import { hoy, mesDe, mover, nombreMes } from '../lib/periodos.ts'
import Tabla from '../componentes/Tabla.tsx'
import ConfigurarTipos from '../componentes/ConfigurarTipos.tsx'

export default function Movimientos({ clase, datos, guardar }: { clase: Clase; datos: Datos; guardar: Guardar }) {
  const ingreso = clase === 'ingreso'
  const tipos = datos.tipos.filter(t => t.clase === clase)
  const vacio = { id: '', fecha: hoy(), tipoId: '', importe: '', detalle: '', notas: '' }
  const [form, setForm] = useState(vacio)
  const [mes, setMes] = useState(hoy())
  const [filtro, setFiltro] = useState('')
  const [aviso, setAviso] = useState('')
  const [hecho, setHecho] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [configurando, setConfigurando] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)
  const poner = (campo: keyof typeof vacio) => (e: { target: { value: string } }) => { setForm({ ...form, [campo]: e.target.value }); setHecho('') }

  // Un tipo oculto solo aparece si el movimiento que se edita ya lo tenía.
  const elegibles = tipos.filter(t => !t.archivado || t.id === form.tipoId)
  const delMes = enRango(datos.movimientos, mesDe(mes)).filter(m => tipos.some(t => t.id === m.tipoId))
  const visibles = filtro ? delMes.filter(m => m.tipoId === filtro) : delMes

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const centimos = leerImporte(form.importe)
    if (!elegibles.some(t => t.id === form.tipoId)) return setAviso('Elige un tipo.')
    if (centimos === null) return setAviso('El importe no es válido. Ejemplo: 1.234,56')
    const m: Movimiento = { id: form.id || crypto.randomUUID(), tipoId: form.tipoId, fecha: form.fecha, centimos, detalle: form.detalle.trim(), notas: form.notas.trim() }
    setOcupado(true); setAviso('')
    const bien = await guardar({ que: 'guardar-movimiento', movimiento: m })
    setOcupado(false)
    if (!bien) return
    // Enseñar el mes de lo apuntado: si no, parece que se perdió.
    setMes(m.fecha); if (filtro !== m.tipoId) setFiltro('')
    setForm({ ...vacio, fecha: form.id ? hoy() : m.fecha })
    setHecho(form.id ? 'Cambios guardados.' : `${ingreso ? 'Ingreso' : 'Egreso'} de ${euros(centimos)} apuntado.`)
  }
  const editar = (m: Movimiento) => {
    setForm({ id: m.id, fecha: m.fecha, tipoId: m.tipoId, importe: importeEditable(m.centimos), detalle: m.detalle, notas: m.notas })
    setAviso(''); setHecho('')
    formulario.current!.scrollIntoView({ block: 'center' })
  }
  const borrar = async (id: string) => {
    setOcupado(true)
    const bien = await guardar({ que: 'borrar-movimiento', id })
    setOcupado(false)
    if (bien) { setHecho('Movimiento borrado.'); if (form.id === id) setForm(vacio) }
  }

  return (
    <>
      <div className="fila entre"><h1>{ingreso ? 'Ingresos' : 'Egresos'}</h1><button onClick={() => setConfigurando(true)}>Configurar tipos</button></div>
      <form className="panel formulario" onSubmit={enviar} ref={formulario}>
        <h2>{form.id ? 'Editar' : 'Apuntar'} {clase}</h2>
        <label>Fecha<input type="date" required value={form.fecha} onChange={poner('fecha')} /></label>
        <label>{ingreso ? 'Tipo' : 'Por'}
          <select required value={form.tipoId} onChange={poner('tipoId')}>
            <option value="">Elegir…</option>
            {elegibles.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        </label>
        <label>Importe (€)<input required inputMode="decimal" autoComplete="off" placeholder="0,00" value={form.importe} onChange={poner('importe')} /></label>
        <label>Detalle (opcional)<input maxLength={120} placeholder={ingreso ? 'Cliente, factura…' : 'Quién, dónde, qué…'} value={form.detalle} onChange={poner('detalle')} /></label>
        <label className="ancho">Notas (opcional)<textarea rows={2} maxLength={2000} value={form.notas} onChange={poner('notas')} /></label>
        <div className="fila ancho">
          <button className="primario" disabled={ocupado}>{form.id ? 'Guardar cambios' : `Apuntar ${clase}`}</button>
          {form.id && <button type="button" onClick={() => { setForm(vacio); setAviso('') }}>Cancelar</button>}
          {aviso ? <span className="aviso" role="alert">{aviso}</span> : <span className="suave" role="status">{hecho}</span>}
        </div>
      </form>
      <section className="panel">
        <div className="fila entre">
          <div className="fila">
            <button aria-label="Mes anterior" onClick={() => setMes(mover('mes', mes, -1))}>‹</button>
            <h2 className="periodo">{nombreMes(mes)}</h2>
            <button aria-label="Mes siguiente" onClick={() => setMes(mover('mes', mes, 1))}>›</button>
          </div>
          <div className="fila">
            <select className="corto" aria-label="Filtrar por tipo" value={filtro} onChange={e => setFiltro(e.target.value)}>
              <option value="">Todos los tipos</option>
              {tipos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
            <strong>Total: {euros(visibles.reduce((s, m) => s + m.centimos, 0))}</strong>
          </div>
        </div>
        <Tabla movimientos={visibles} tipos={datos.tipos} onEditar={editar} onBorrar={borrar} ocupado={ocupado}
          vacio={filtro ? 'No hay movimientos de este tipo en este mes.' : `No hay ${ingreso ? 'ingresos' : 'egresos'} apuntados en este mes.`} />
      </section>
      {configurando && <ConfigurarTipos clase={clase} datos={datos} guardar={guardar} onCerrar={() => setConfigurando(false)} />}
    </>
  )
}
