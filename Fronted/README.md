# GeoEmprende · Frontend

Geoportal de los emprendimientos que transforman materia prima en las parroquias rurales del cantón Guaranda (Bolívar, Ecuador). Proyecto de investigación de la **Universidad Estatal de Bolívar (UEB)**.

Este repositorio contiene la aplicación web: el sitio público y el panel de administración. La API está en [sistema-emprendimientos-ueb-backend]( https://github.com/RenanSigcha/GeoEmprende/tree/main/Backend).

![Página de inicio](docs/capturas/inicio.jpg)

## Funcionalidades

**Sitio público**
- Portada con fotos de las parroquias, cifras del proyecto y accesos rápidos.
- Geoportal: mapa con todos los emprendimientos y filtros por ubicación, tipo de negocio (CIIU), forma de organización, tipo de producción y canal de venta.
- Ficha de cada emprendimiento con fotos, productos, calificación y anuncios.
- Botón «Cómo llegar» que abre la ruta en Google Maps.
- Catálogo de productos por parroquia y anuncios con comentarios y «me gusta».
- Pensado primero para celular y conexiones lentas.

**Panel de administración**
- Registro de emprendimientos, propietarios, ubicaciones, fotos y anuncios.
- Catálogos: cantones, parroquias, tipos de negocio (CIIU), productos y categorías.
- Importación masiva desde Excel con vista previa y validación.
- Reportes territoriales, económicos y sociales con descarga en PDF y Excel.
- Respaldos de la base de datos.

| Geoportal | Panel de administración |
|---|---|
| ![Geoportal](docs/capturas/geoportal.jpg) | ![Panel](docs/capturas/panel.jpg) |

| Reportes | En el celular |
|---|---|
| ![Reportes](docs/capturas/reportes.jpg) | <img src="docs/capturas/celular.jpg" alt="Vista en celular" width="260"> |

## Tecnologías

- [React 19](https://react.dev) + [Vite](https://vite.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [React Router](https://reactrouter.com)
- [Leaflet](https://leafletjs.com) y React Leaflet (mapas OpenStreetMap y satélite)
- [Axios](https://axios-http.com) para la comunicación con la API
- [Lucide](https://lucide.dev) (íconos)

## Requisitos

- Node.js 20 o superior
- El [backend]( https://github.com/RenanSigcha/GeoEmprende/tree/main/Backend) en funcionamiento

## Instalación

```bash
git clone https://github.com/Jeffs4nchez/sistema-emprendimientos-ueb-frontend.git frontend
cd frontend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
npm run dev
```

La aplicación queda en `http://localhost:5173` y el panel de administración en `/admin`.

> Clone el backend y el frontend en la misma carpeta, uno junto al otro (`backend/` y `frontend/`).

### Variables de entorno

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_API_URL` | Dirección de la API | `http://localhost:8000/api` |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción en `dist/` |
| `npm run preview` | Sirve la versión compilada |
| `npm run lint` | Revisa el código con Oxlint |

## Estructura

```
src/
├── api/          Cliente Axios y utilidades de la API
├── components/
│   ├── admin/    Componentes del panel
│   ├── mapa/     Capas base de los mapas
│   ├── publico/  Componentes del sitio público
│   └── ui.jsx    Botones, tarjetas, ventanas y otros elementos comunes
├── config/       Textos y datos del sitio
├── hooks/        Hooks reutilizables
├── pages/
│   ├── admin/    Pantallas del panel
│   └── public/   Inicio y geoportal
└── index.css     Colores, tipografía y estilos globales
```

 

 
## Desarrollado por:
- **Ing. Renan Sigcha**[repositoiro](https://github.com/RenanSigcha)
- - **Ing. Jefferson Sanchez**[repositoiro]( https://github.com/Jeffs4nchez)  
Desarrollado para el grupo de investigación de la Universidad Estatal de Bolívar.
