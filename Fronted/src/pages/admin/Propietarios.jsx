import { Users } from 'lucide-react'
import PaginaCrud from '../../components/admin/PaginaCrud'
import { Insignia } from '../../components/ui'

export const GENEROS = [
  { value: 'femenino', label: 'Femenino' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'otro', label: 'Otro' },
]

export const CAMPOS_PROPIETARIO = [
  { nombre: 'nombres', etiqueta: 'Nombres', requerido: true, max: 100 },
  { nombre: 'apellidos', etiqueta: 'Apellidos', requerido: true, max: 100 },
  { nombre: 'genero', etiqueta: 'Género', tipo: 'select', opciones: GENEROS },
]

export default function Propietarios() {
  return (
    <PaginaCrud titulo="Propietarios" singular="Propietario" icono={Users}
      endpoint="/admin/propietarios" idKey="id_propietario"
      descripcion="Representantes legales de los emprendimientos."
      buscarEn={['nombres', 'apellidos']}
      etiqueta={(f) => `${f.nombres} ${f.apellidos}`}
      columnas={[
        { titulo: 'Nombre', clase: 'font-medium', render: (f) => `${f.apellidos} ${f.nombres}` },
        { titulo: 'Género', render: (f) => f.genero
          ? <Insignia color={f.genero === 'femenino' ? 'ambar' : 'azul'}>{GENEROS.find((g) => g.value === f.genero)?.label}</Insignia> : '—' },
      ]}
      campos={CAMPOS_PROPIETARIO} />
  )
}
