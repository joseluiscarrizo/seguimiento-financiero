import { useEffect, useRef, useState, type FormEvent } from 'react'
import { enUso, errorNombre, type Cambio } from '../lib/calculos.ts'
import type { Clase, Datos } from '../lib/tipos.ts'
import type { Guardar } from '../App.tsx'

export default function ConfigurarTipos({ clase, datos, guardar, onCerrar }: { clase: Clase; datos: Datos; guardar: Guardar; onCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [nuevo, setNuevo] = useState('')
  const [editando, setEditando] = useState<{ id: string; nombre: string } | null>(null)
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { dialogo.current!.showModal() }, [])

  const aplicar = async (cambio: Cambio) => {
    setOcupado(true)
    const bien = await guardar(cambio)
    setOcupado(false)
    setAviso(bien ? '' : 'No se pudo guardar el cambio. Cierra esta ventana para ver el motivo.')
    return bien
  }
  const anadir = async (e: FormEvent) => {
    e.preventDefault()
    const fallo = errorNombre(datos, clase, nuevo)
    if (fallo) return setAviso(fallo)
    if (await aplicar({ que: 'guardar-tipo', tipo: { id: crypto.randomUUID(), clase, nombre: nuevo.trim(), archivado: false } })) setNuevo('')
  }
  const renombrar = async (e: FormEvent) => {
    e.preventDefault()
    const fallo = errorNombre(datos, clase, editando!.nombre, editando!.id)
    if (fallo) return setAviso(fallo)
    if (await aplicar({ que: 'guardar-tipo', tipo: { ...propios.find(t => t.id === editando!.id)!, nombre: editando!.nombre.trim() } })) setEditando(null)
  }
  const propios = datos.tipos.filter(t => t.clase === clase)
  const activos = propios.filter(t => !t.archivado).length

  return (
    <dialog ref={dialogo} onClose={onCerrar} aria-labelledby="titulo-tipos">
      <div className="fila entre"><h2 id="titulo-tipos">Tipos de {clase}</h2><button onClick={() => dialogo.current!.close()}>Cerrar</button></div>
      <p className="suave">Un tipo oculto deja de salir al apuntar, pero conserva su historial en los informes.</p>
      <ul className="tipos">
        {propios.map(t => {
          const usos = enUso(datos, t.id)
          return (
            <li key={t.id}>
              {editando?.id === t.id ? (
                <form className="fila" onSubmit={renombrar}>
                  <input autoFocus aria-label="Nuevo nombre" maxLength={40} value={editando.nombre} onChange={e => setEditando({ id: t.id, nombre: e.target.value })} />
                  <button className="primario" disabled={ocupado}>Guardar</button>
                  <button type="button" onClick={() => { setEditando(null); setAviso('') }}>Cancelar</button>
                </form>
              ) : <>
                <span className={t.archivado ? 'suave' : ''}>{t.nombre}{t.archivado && ' (oculto)'} <small className="suave">{usos === 1 ? '1 movimiento' : `${usos} movimientos`}</small></span>
                <span className="acciones">
                  <button onClick={() => { setEditando({ id: t.id, nombre: t.nombre }); setAviso('') }}>Renombrar</button>
                  {(t.archivado || activos > 1) && <button disabled={ocupado} onClick={() => aplicar({ que: 'guardar-tipo', tipo: { ...t, archivado: !t.archivado } })}>{t.archivado ? 'Mostrar' : 'Ocultar'}</button>}
                  {usos === 0 && (t.archivado || activos > 1) && <button className="peligro" disabled={ocupado} onClick={() => aplicar({ que: 'borrar-tipo', id: t.id })}>Quitar</button>}
                </span>
              </>}
            </li>
          )
        })}
      </ul>
      <form className="fila" onSubmit={anadir}>
        <input aria-label="Nombre del tipo nuevo" placeholder="Nombre del tipo nuevo" maxLength={40} value={nuevo} onChange={e => setNuevo(e.target.value)} />
        <button className="primario" disabled={ocupado}>Añadir</button>
      </form>
      {aviso && <p className="error" role="alert">{aviso}</p>}
    </dialog>
  )
}
