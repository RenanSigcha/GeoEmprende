<?php

use App\Http\Controllers\ActividadEconomicaController;
use App\Http\Controllers\AnuncioController;
use App\Http\Controllers\AnuncioImagenController;
use App\Http\Controllers\AnuncioLikeController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\CalificacionController;
use App\Http\Controllers\CantonController;
use App\Http\Controllers\CategoriaProductoController;
use App\Http\Controllers\ComentarioController;
use App\Http\Controllers\EmprendimientoController;
use App\Http\Controllers\EmprendimientoImagenController;
use App\Http\Controllers\ImportacionController;
use App\Http\Controllers\ParroquiaController;
use App\Http\Controllers\ParroquiaImagenController;
use App\Http\Controllers\ProductoController;
use App\Http\Controllers\PropietarioController;
use App\Http\Controllers\RespaldoController;
use App\Http\Controllers\ReporteController;
use App\Http\Controllers\SitioController;
use App\Http\Controllers\UbicacionController;
use Illuminate\Support\Facades\Route;

// ── Rutas públicas ──────────────────────────────────────────────────────────

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::get('/cantones',              [CantonController::class, 'index']);
Route::get('/parroquias',            [ParroquiaController::class, 'index']);
Route::get('/parroquias/imagenes',   [ParroquiaImagenController::class, 'index']);   // collage
Route::get('/actividades',           [ActividadEconomicaController::class, 'index']);   // tipos de negocio (CIIU)
Route::get('/categorias-producto',   [CategoriaProductoController::class, 'index']);
Route::get('/productos',             [ProductoController::class, 'index']);

Route::get('/emprendimientos',                  [EmprendimientoController::class, 'index']);
Route::get('/emprendimientos/{emprendimiento}', [EmprendimientoController::class, 'show']);

Route::get('/emprendimientos/{emprendimiento}/anuncios', [AnuncioController::class, 'index']);
Route::get('/anuncios',                                  [AnuncioController::class, 'recientes']);
Route::get('/anuncios/{anuncio}/comentarios',            [ComentarioController::class, 'index']);

Route::get('/sitio', [SitioController::class, 'index']);   // foto del grupo, integrantes y visitas
Route::get('/galeria', [EmprendimientoImagenController::class, 'galeria']);   // fotos de emprendimientos y productos

Route::middleware('throttle:20,1')->group(function () {
    Route::post('/anuncios/{anuncio}/comentarios', [ComentarioController::class, 'store']);
    Route::post('/anuncios/{anuncio}/likes',       [AnuncioLikeController::class, 'toggle']);
    Route::post('/visitas',                        [SitioController::class, 'registrarVisita']);
    Route::post('/emprendimientos/{emprendimiento}/calificacion', [CalificacionController::class, 'store']);
});

// ── Rutas protegidas (solo admin) ───────────────────────────────────────────

Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me',      [AuthController::class, 'me']);
    Route::put('/me/password', [AuthController::class, 'cambiarClave'])->middleware('throttle:10,1');

    Route::prefix('admin')->group(function () {
        // Usuarios del panel (todos administradores)
        Route::apiResource('usuarios', UsuarioController::class)->except(['show'])
            ->parameters(['usuarios' => 'usuario']);


        // Catálogos
        Route::apiResource('cantones', CantonController::class)
            ->parameters(['cantones' => 'canton']);
        Route::apiResource('parroquias', ParroquiaController::class);
        Route::apiResource('actividades', ActividadEconomicaController::class)
            ->parameters(['actividades' => 'actividad']);
        Route::apiResource('categorias-producto', CategoriaProductoController::class)
            ->parameters(['categorias-producto' => 'categoria']);
        Route::apiResource('productos', ProductoController::class);

        // Reportes e indicadores (?id_canton=&incluir_inactivos=1)
        Route::get('reportes/indicadores',       [ReporteController::class, 'indicadores']);
        Route::get('reportes/indicadores/pdf',   [ReporteController::class, 'pdf']);
        Route::get('reportes/indicadores/excel', [ReporteController::class, 'excel']);

        // Sitio público: foto del grupo de investigación
        Route::post('sitio/foto-grupo',   [SitioController::class, 'subirFotoGrupo']);
        Route::delete('sitio/foto-grupo', [SitioController::class, 'quitarFotoGrupo']);
        Route::put('sitio/integrantes',  [SitioController::class, 'guardarIntegrantes']);

        // Respaldos (copias de seguridad): lista, hacer uno ya, descargar, borrar
        Route::get('respaldos',                    [RespaldoController::class, 'index']);
        Route::post('respaldos',                   [RespaldoController::class, 'store'])->middleware('throttle:5,1');
        Route::get('respaldos/{nombre}/descargar', [RespaldoController::class, 'descargar']);
        Route::delete('respaldos/{nombre}',        [RespaldoController::class, 'destroy']);

        // Carga masiva desde Excel: plantilla → vista previa → importar
        Route::get('importacion/plantilla',      [ImportacionController::class, 'plantilla']);
        Route::post('importacion/previsualizar', [ImportacionController::class, 'previsualizar']);
        Route::post('importacion/validar',       [ImportacionController::class, 'validar']);
        Route::post('importacion/importar',      [ImportacionController::class, 'importar']);

        // Propietarios (datos personales: solo admin)
        Route::apiResource('propietarios', PropietarioController::class);

        // Emprendimientos (incluye inactivos y propietario)
        Route::get('emprendimientos',                  [EmprendimientoController::class, 'adminIndex']);
        Route::get('emprendimientos/{emprendimiento}', [EmprendimientoController::class, 'adminShow']);
        Route::apiResource('emprendimientos', EmprendimientoController::class)
            ->only(['store', 'update', 'destroy']);

        Route::scopeBindings()->group(function () {

            // Fotos de la parroquia (collage del sitio público)
            Route::post('parroquias/{parroquia}/imagenes',
                [ParroquiaImagenController::class, 'store']);
            Route::delete('parroquias/{parroquia}/imagenes/{imagen}',
                [ParroquiaImagenController::class, 'destroy']);

            // Imágenes del emprendimiento
            Route::post('emprendimientos/{emprendimiento}/imagenes',
                [EmprendimientoImagenController::class, 'store']);
            Route::put('emprendimientos/{emprendimiento}/imagenes/{imagen}',
                [EmprendimientoImagenController::class, 'update']);
            Route::delete('emprendimientos/{emprendimiento}/imagenes/{imagen}',
                [EmprendimientoImagenController::class, 'destroy']);

            // Ubicaciones
            Route::post('emprendimientos/{emprendimiento}/ubicaciones',
                [UbicacionController::class, 'store']);
            Route::put('emprendimientos/{emprendimiento}/ubicaciones/{ubicacion}',
                [UbicacionController::class, 'update']);
            Route::delete('emprendimientos/{emprendimiento}/ubicaciones/{ubicacion}',
                [UbicacionController::class, 'destroy']);

            // Anuncios
            Route::post('emprendimientos/{emprendimiento}/anuncios',
                [AnuncioController::class, 'store']);
            Route::put('emprendimientos/{emprendimiento}/anuncios/{anuncio}',
                [AnuncioController::class, 'update']);
            Route::delete('emprendimientos/{emprendimiento}/anuncios/{anuncio}',
                [AnuncioController::class, 'destroy']);

            // Imágenes de anuncios
            Route::post('anuncios/{anuncio}/imagenes',
                [AnuncioImagenController::class, 'store']);
            Route::delete('anuncios/{anuncio}/imagenes/{imagen}',
                [AnuncioImagenController::class, 'destroy']);

            // Comentarios (admin puede eliminar)
            Route::delete('anuncios/{anuncio}/comentarios/{comentario}',
                [ComentarioController::class, 'destroy']);
        });
    });
});
