// Guarda los datos en un archivo de este Mac, no en el navegador: así no se
// pierden al borrar el historial ni al cambiar de navegador.
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { IncomingMessage } from 'node:http'
import type { Plugin } from 'vite'

const carpeta = process.env.DATOS_DIR ?? join(process.cwd(), 'datos')
const archivo = join(carpeta, 'finanzas.json')

async function leer() {
  return existsSync(archivo) ? JSON.parse(await readFile(archivo, 'utf8')) : null
}

async function cuerpo(req: IncomingMessage) {
  const trozos: Buffer[] = []
  for await (const t of req) trozos.push(t as Buffer)
  return JSON.parse(Buffer.concat(trozos).toString('utf8'))
}

async function escribir(datos: unknown) {
  await mkdir(join(carpeta, 'copias'), { recursive: true })
  if (existsSync(archivo)) {
    const hoy = new Date().toLocaleDateString('sv-SE')
    const copia = join(carpeta, 'copias', `finanzas-${hoy}.json`)
    if (!existsSync(copia)) await copyFile(archivo, copia)
  }
  // Escribir aparte y renombrar: un corte a mitad no deja el archivo roto.
  await writeFile(archivo + '.tmp', JSON.stringify(datos, null, 2))
  await rename(archivo + '.tmp', archivo)
}

let cola: Promise<unknown> = Promise.resolve()

export function almacen(): Plugin {
  return {
    name: 'almacen-local',
    configureServer(server) {
      server.middlewares.use('/api/datos', (req, res) => {
        const responder = (codigo: number, valor: unknown) => {
          res.statusCode = codigo
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(valor))
        }
        const host = (req.headers.host ?? '').split(':')[0]
        if (host !== 'localhost' && host !== '127.0.0.1') return responder(403, { error: 'Solo local' })

        const atender = async () => {
          try {
            if (req.method === 'GET') return responder(200, await leer())
            if (req.method !== 'PUT' || !req.headers['content-type']?.startsWith('application/json'))
              return responder(405, { error: 'No permitido' })
            const nuevo = await cuerpo(req)
            if (!Array.isArray(nuevo?.tipos) || !Array.isArray(nuevo?.movimientos) || !Number.isInteger(nuevo?.version))
              return responder(400, { error: 'Datos no válidos' })
            const actual = await leer()
            // Otra pestaña guardó antes: rechazar en vez de pisar sus cambios.
            if ((actual?.version ?? 0) !== nuevo.version)
              return responder(409, { error: 'Los datos cambiaron en otra pestaña. Recarga la página.' })
            const guardado = { ...nuevo, version: nuevo.version + 1 }
            await escribir(guardado)
            responder(200, guardado)
          } catch (e) {
            console.error(e)
            responder(500, { error: 'No se pudo leer o guardar el archivo de datos.' })
          }
        }
        cola = cola.then(atender)
      })
    },
  }
}
