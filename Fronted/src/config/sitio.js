// Textos del sitio público. El grupo de investigación puede editarlos aquí
// sin tocar el resto del código.
// Foto de portada: guardar una imagen como  frontend/public/img/portada.jpg
// (si no existe, se muestra un fondo azul).

export const SITIO = {
  nombre: 'GeoEmprende Bolívar',
  nombreCorto: 'GeoEmprende',
  institucion: 'Universidad Estatal de Bolívar',

  bienvenida: {
    etiqueta: 'Parroquias rurales del cantón Guaranda, Bolívar',
    titulo: 'Guaranda emprende, transforma y progresa.',
    texto: 'Portal georreferenciado de los emprendimientos que transforman materias primas en productos con valor ' +
      'agregado en las parroquias rurales del cantón Guaranda. Conozca dónde están, qué producen y las novedades que publican.',
    boton: 'Explorar el geoportal',
  },

  // ── Datos del proyecto (documento «Plataforma informativa») ──────────
  proyecto: {
    grupos: [
      'Grupo de Administración y Emprendimiento',
      'Grupo de Tecnología Información y Desarrollo',
    ],
    nombre: 'Situación de los emprendimientos, dedicados a la transformación de productos, en las parroquias ' +
      'rurales del cantón Guaranda, Provincia Bolívar, año 2025.',
    objetivo: 'Conocer la situación de los emprendimientos, dedicados a la transformación de productos, en las ' +
      'parroquias rurales del cantón Guaranda, Provincia Bolívar, año 2025.',
    resumen: [
      'Este portal georreferenciado surge del proyecto de investigación “Situación de los emprendimientos, dedicados ' +
        'a la transformación de productos, en las parroquias rurales del cantón Guaranda, Provincia Bolívar, año 2025”, ' +
        'con el propósito de visibilizar los emprendimientos que transforman materias primas en productos con valor ' +
        'agregado y contribuyen al desarrollo económico y productivo de las comunidades rurales. A través de esta ' +
        'plataforma, se busca ubicar y reconocer el esfuerzo de las personas emprendedoras, destacar la diversidad de ' +
        'sus actividades productivas y poner en valor los conocimientos, las capacidades y la identidad de cada territorio.',
      'Los usuarios podrán explorar la ubicación de los emprendimientos mediante un mapa interactivo, encontrando ' +
        'información de los productos que se elaboran en las siguientes parroquias rurales del cantón Guaranda: ' +
        'Salinas, Simiatug, Facundo Vela, San Luis de Pambil, San Simón. Esta herramienta constituye un espacio para ' +
        'acercar a la ciudadanía a la realidad emprendedora del territorio, facilitar el acceso a información de ' +
        'interés y contribuir a la generación de oportunidades de articulación comercial, cooperación e innovación.',
    ],
    parroquias: ['Salinas', 'Simiatug', 'Facundo Vela', 'San Luis de Pambil', 'San Simón'],
  },

  // Los integrantes del proyecto se editan en Panel → Sitio público (se guardan en la base de datos).

  // Paneles de "Plataforma informativa" (el del centro va en azul)
  tarjetas: [
    {
      titulo: 'Investigación',
      // Tema del proyecto de investigación (la foto del grupo se cambia en Panel → Sitio público)
      texto: 'Proyecto: Situación de los emprendimientos, dedicados a la transformación de productos, en las ' +
        'parroquias rurales del cantón Guaranda, Provincia Bolívar, año 2025.',
      enlace: { texto: 'Conozca al grupo', a: '#conocenos' },
    },
    {
      titulo: 'Geoportal',
      texto: 'Explore en el mapa los emprendimientos de las parroquias rurales del cantón Guaranda. Filtre por parroquia, tipo de ' +
        'negocio (CIIU) y forma de organización, y consulte la ficha de cada emprendimiento.',
      enlace: { texto: 'Ir al geoportal', a: '/geoportal' },
    },
    {
      titulo: 'Metodología',
      texto: 'Los emprendimientos se clasifican con la CIIU Rev. 4.0 del INEC (Sección C: Industrias manufactureras) y ' +
        'se ubican con puntos GPS tomados en campo por el equipo de investigación.',
      enlace: { texto: 'Ver anuncios', a: '#anuncios' },
    },
  ],

  // Texto bajo el título de la galería "Nuestras parroquias"
  parroquias: 'Conozca los emprendimientos de las parroquias rurales del cantón Guaranda y lo que producen. Filtre por parroquia o tipo de producto.',

  conocenos: 'Somos un grupo de investigación de la Universidad Estatal de Bolívar (Guaranda, Ecuador) dedicado al ' +
    'estudio del emprendimiento y el desarrollo productivo local. Este geoportal difunde la información levantada en ' +
    'campo para apoyar a los emprendedores, a las instituciones y a la ciudadanía en la toma de decisiones.',

  // Puntos destacados junto a "Conócenos"
  destacados: [
    'Levantamiento de información en campo en las parroquias rurales del cantón Guaranda.',
    'Clasificación según la CIIU Rev. 4.0 del INEC.',
    'Georreferenciación con puntos GPS.',
    'Información abierta a la ciudadanía, sin registro.',
  ],
}
