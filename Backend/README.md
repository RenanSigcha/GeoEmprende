# GeoEmprende · Backend (API)

API REST del geoportal de emprendimientos de las parroquias rurales del cantón Guaranda (Bolívar, Ecuador). Proyecto de investigación de la **Universidad Estatal de Bolívar (UEB)**.

Este repositorio contiene el servidor: base de datos, autenticación, archivos, reportes e importación. La aplicación web está en [sistema-emprendimientos-ueb-frontend](https://github.com/Jeffs4nchez/sistema-emprendimientos-ueb-frontend).

## Funcionalidades

- API pública para el sitio y el geoportal: emprendimientos con ubicación, productos, fotos, anuncios, comentarios, «me gusta» y calificaciones.
- API de administración protegida con tokens (Laravel Sanctum).
- Catálogos: cantones, parroquias, tipos de negocio según la clasificación CIIU, productos y categorías.
- Carga de fotos de parroquias, emprendimientos, productos y anuncios.
- Importación masiva desde Excel con plantilla, vista previa y validación.
- Reportes de indicadores territoriales, económicos y sociales en PDF y Excel.
- Respaldos de la base de datos desde el panel.
- Límite de peticiones en el inicio de sesión y en las acciones públicas.

## Tecnologías

- [Laravel 13](https://laravel.com) (PHP 8.3+)
- [PostgreSQL](https://www.postgresql.org)
- [Laravel Sanctum](https://laravel.com/docs/sanctum) (autenticación por token)
- [DomPDF](https://github.com/barryvdh/laravel-dompdf) (reportes en PDF)
- [PhpSpreadsheet](https://github.com/PHPOffice/PhpSpreadsheet) (importación y reportes en Excel)

## Requisitos

- PHP 8.3 o superior con las extensiones `pdo_pgsql`, `gd`, `zip` y `mbstring`
- Composer
- PostgreSQL 14 o superior

## Instalación

```bash
git clone https://github.com/Jeffs4nchez/sistema-emprendimientos-ueb-backend.git backend
cd backend
composer install
cp .env.example .env      # en Windows: copy .env.example .env
php artisan key:generate
```

Cree la base de datos en PostgreSQL y ponga sus datos en `.env` (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`). Luego:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

La API queda en `http://localhost:8000/api`.

El seeder crea un usuario administrador inicial (ver `database/seeders/AdminSeeder.php`). **Cambie su contraseña antes de usar el sistema en un servidor real.**

### Variables de entorno principales

| Variable | Descripción |
|---|---|
| `APP_URL` | Dirección del backend |
| `FRONTEND_URL` | Dirección del frontend; se permiten sus peticiones (CORS). Varias separadas por coma |
| `DB_*` | Conexión a PostgreSQL |

## Endpoints principales

**Públicos**

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/emprendimientos` | Emprendimientos con ubicación, productos y fotos |
| `GET` | `/api/emprendimientos/{id}` | Ficha completa de un emprendimiento |
| `GET` | `/api/anuncios` | Anuncios recientes |
| `GET` | `/api/cantones`, `/api/parroquias` | Territorio |
| `GET` | `/api/actividades` | Tipos de negocio (CIIU) |
| `GET` | `/api/productos` | Productos |
| `POST` | `/api/login` | Inicio de sesión del panel |

**Administración** (requieren token, prefijo `/api/admin`)

| Recurso | Descripción |
|---|---|
| `emprendimientos`, `propietarios` | CRUD con fotos, ubicaciones y anuncios |
| `cantones`, `parroquias`, `actividades`, `productos`, `categorias-producto` | Catálogos |
| `reportes/indicadores` (`/pdf`, `/excel`) | Reportes |
| `importacion/*` | Plantilla, vista previa, validación e importación desde Excel |
| `respaldos` | Crear, descargar y borrar respaldos |

La lista completa está en `routes/api.php`.

## Estructura

```
app/
├── Http/Controllers/   Controladores de la API
├── Models/             Modelos (Emprendimiento, Parroquia, Producto, Anuncio…)
└── Services/           Lógica de reportes, importación y respaldos
database/
├── migrations/         Estructura de la base de datos
└── seeders/            Territorio, CIIU, categorías y administrador inicial
resources/views/reportes/   Plantillas de los reportes PDF
routes/api.php              Rutas de la API
```

## Autor

**Ing. Jefferson Sánchez** · Ingeniero de Software · [GitHub](https://github.com/Jeffs4nchez)

Desarrollado para el grupo de investigación de la Universidad Estatal de Bolívar.
