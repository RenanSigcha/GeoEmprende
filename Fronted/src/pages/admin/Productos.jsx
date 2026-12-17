import { Package } from 'lucide-react'
import { useMemo, useState } from 'react'
import PaginaCrud from '../../components/admin/PaginaCrud'
import { Insignia, Selector } from '../../components/ui'
import useCatalogo from '../../hooks/useCatalogo'

export function camposProducto(categorias) {
  return [
    { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, max: 150 },
    { nombre: 'id_categoria', etiqueta: 'Categoría', tipo: 'select',
      opciones: categorias.map((c) => ({ value: c.id_categoria, label: c.nombre })) },
    { nombre: 'codigo_producto', etiqueta: 'Código CIIU', max: 30, ayuda: 'Opcional. Ej.: C1050' },
    { nombre: 'estado', etiqueta: 'Activo', tipo: 'checkbox' },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' },
  ]
}

export default function Productos() {
  const { datos: categorias } = useCatalogo('/categorias-producto')
  const [categoria, setCategoria] = useState('')

  const filtros = useMemo(() => ({
    predicado: (p) => !categoria || String(p.id_categoria) === categoria,
    control: <Selector value={categoria} onChange={(e) => setCategoria(e.target.value)} vacio="Todas las categorías"
      className="w-auto" opciones={categorias.map((c) => ({ value: c.id_categoria, label: c.nombre }))} />,
  }), [categoria, categorias])

  return (
    <PaginaCrud titulo="Productos" singular="Producto" icono={Package}
      endpoint="/admin/productos" idKey="id_producto" buscarEn={['nombre', 'codigo_producto']}
      descripcion="Catálogo de productos. Luego se asignan a cada emprendimiento."
      filtros={filtros}
      columnas={[
        { campo: 'nombre', titulo: 'Producto', clase: 'font-medium' },
        { titulo: 'Categoría', render: (f) => f.categoria?.nombre ?? '—' },
        { campo: 'codigo_producto', titulo: 'Código CIIU', clase: 'font-mono text-slate-500' },
        { titulo: 'Estado', render: (f) => f.estado ? <Insignia color="verde">Activo</Insignia> : <Insignia>Inactivo</Insignia> },
      ]}
      campos={camposProducto(categorias)}
      inicial={{ estado: true, id_categoria: categoria }} />
  )
}
