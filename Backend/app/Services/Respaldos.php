<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;
use RuntimeException;
use ZipArchive;

/**
 * Copias de seguridad del sistema (misma idea que el respaldo nocturno del servidor .27):
 * un .zip con la base de datos (pg_dump) + las fotos subidas (storage/app/public) + instrucciones.
 *  - Se guardan en storage/app/respaldos (carpeta privada, no se ve desde la web).
 *  - Automático: cada RESPALDO_DIAS días (15 por defecto); se guardan los últimos RESPALDO_MANTENER.
 *  - Manual: botón en Panel → Respaldos; se guardan los últimos RESPALDO_MANTENER_MANUALES.
 *  - Nunca corren dos a la vez; cada intento queda en storage/logs/respaldos.log.
 */
class Respaldos
{
    /** Hora de Ecuador (la app guarda en UTC). */
    private static function ahora(): \Illuminate\Support\Carbon
    {
        return now('America/Guayaquil');
    }

    public static function carpeta(): string
    {
        return storage_path('app/respaldos');
    }

    /** Lista de respaldos, el más reciente primero. */
    public static function listar(): array
    {
        File::ensureDirectoryExists(self::carpeta());

        return collect(File::files(self::carpeta()))
            ->filter(fn ($f) => preg_match('/^respaldo_\d{4}-\d{2}-\d{2}_\d{6}_(automatico|manual)\.zip$/', $f->getFilename()))
            ->map(fn ($f) => [
                'nombre' => $f->getFilename(),
                'tipo'   => str_contains($f->getFilename(), '_automatico') ? 'automatico' : 'manual',
                'fecha'  => self::fechaDe($f->getFilename()),
                'bytes'  => $f->getSize(),
            ])
            ->sortByDesc('nombre')->values()->all();
    }

    /** Fecha del último respaldo automático (o null). */
    public static function ultimoAutomatico(): ?string
    {
        return collect(self::listar())->firstWhere('tipo', 'automatico')['fecha'] ?? null;
    }

    /** ¿Ya toca el automático? (han pasado RESPALDO_DIAS días o no hay ninguno). */
    public static function tocaAutomatico(): bool
    {
        $ultimo = self::ultimoAutomatico();

        return ! $ultimo || self::ahora()->diffInDays(\Illuminate\Support\Carbon::parse($ultimo, 'America/Guayaquil'), true) >= self::dias();
    }

    public static function proximoAutomatico(): string
    {
        $ultimo = self::ultimoAutomatico();

        return $ultimo
            ? \Illuminate\Support\Carbon::parse($ultimo, 'America/Guayaquil')->addDays(self::dias())->toDateTimeString()
            : self::ahora()->addHour()->startOfHour()->toDateTimeString();
    }

    public static function dias(): int
    {
        return max(1, (int) env('RESPALDO_DIAS', 15));
    }

    /** Ruta segura de un respaldo por su nombre (evita salir de la carpeta). */
    public static function ruta(string $nombre): string
    {
        $nombre = basename($nombre);
        $ruta   = self::carpeta() . DIRECTORY_SEPARATOR . $nombre;
        if (! preg_match('/^respaldo_[\d_-]+_(automatico|manual)\.zip$/', $nombre) || ! is_file($ruta)) {
            throw new RuntimeException('Ese respaldo no existe.');
        }

        return $ruta;
    }

    /**
     * Crea un respaldo. $tipo = 'automatico' | 'manual'. Devuelve sus datos.
     * Lanza RuntimeException con un mensaje claro si algo falla (y no deja archivos a medias).
     */
    public static function crear(string $tipo = 'manual'): array
    {
        $candado = Cache::lock('respaldo-en-curso', 900);
        if (! $candado->get()) {
            throw new RuntimeException('Ya hay un respaldo haciéndose. Espere a que termine.');
        }

        $temporal = storage_path('app/respaldo-tmp-' . uniqid());
        File::ensureDirectoryExists(self::carpeta());
        File::ensureDirectoryExists($temporal);
        $nombre  = 'respaldo_' . self::ahora()->format('Y-m-d_His') . "_{$tipo}.zip";
        $destino = self::carpeta() . DIRECTORY_SEPARATOR . $nombre;
        $parcial = $destino . '.parcial';

        try {
            // 1) Base de datos
            $dump = $temporal . DIRECTORY_SEPARATOR . 'base_de_datos.dump';
            self::volcarBase($dump);

            // 2) Zip: base + fotos + instrucciones
            $zip = new ZipArchive();
            if ($zip->open($parcial, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
                throw new RuntimeException('No se pudo crear el archivo del respaldo.');
            }
            $zip->addFile($dump, 'base_de_datos.dump');
            $fotos = 0;
            $publico = storage_path('app/public');
            if (is_dir($publico)) {
                foreach (File::allFiles($publico) as $archivo) {
                    if ($archivo->getFilename() === '.gitignore') {
                        continue;
                    }
                    $zip->addFile($archivo->getPathname(), 'archivos/' . str_replace('\\', '/', $archivo->getRelativePathname()));
                    $zip->setCompressionName('archivos/' . str_replace('\\', '/', $archivo->getRelativePathname()), ZipArchive::CM_STORE);
                    $fotos++;
                }
            }
            $zip->addFromString('LEEME.txt', self::leeme($tipo, $fotos));
            if (! $zip->close()) {
                throw new RuntimeException('No se pudo terminar el archivo del respaldo.');
            }

            rename($parcial, $destino);
            self::limpiarViejos();

            $datos = ['nombre' => $nombre, 'tipo' => $tipo, 'fecha' => self::fechaDe($nombre), 'bytes' => filesize($destino), 'fotos' => $fotos];
            self::registrar("OK    {$nombre} (" . round($datos['bytes'] / 1048576, 1) . " MB, {$fotos} archivos)");

            return $datos;
        } catch (\Throwable $e) {
            @unlink($parcial);
            self::registrar("ERROR {$tipo}: " . $e->getMessage());
            throw $e instanceof RuntimeException ? $e : new RuntimeException('El respaldo falló: ' . $e->getMessage());
        } finally {
            File::deleteDirectory($temporal);
            $candado->release();
        }
    }

    public static function borrar(string $nombre): void
    {
        unlink(self::ruta($nombre));
        self::registrar("BORRADO {$nombre}");
    }

    /** pg_dump en formato comprimido (-Fc), igual que en el servidor .27. */
    private static function volcarBase(string $destino): void
    {
        $db = config('database.connections.' . config('database.default'));
        if (($db['driver'] ?? '') !== 'pgsql') {
            throw new RuntimeException('Los respaldos solo funcionan con PostgreSQL.');
        }

        $resultado = Process::timeout(600)
            ->env(['PGPASSWORD' => (string) $db['password']])
            ->run([
                self::pgDump(), '-h', $db['host'], '-p', (string) $db['port'], '-U', $db['username'],
                '-Fc', '--no-owner', '-f', $destino, $db['database'],
            ]);

        if (! $resultado->successful() || ! is_file($destino) || filesize($destino) === 0) {
            throw new RuntimeException('No se pudo copiar la base de datos: ' . trim($resultado->errorOutput() ?: 'pg_dump no respondió.'));
        }
    }

    /** Ubica pg_dump: PG_DUMP_PATH del .env, el PATH, o las carpetas comunes de Windows. */
    private static function pgDump(): string
    {
        if ($ruta = env('PG_DUMP_PATH')) {
            return $ruta;
        }
        if (PHP_OS_FAMILY === 'Windows') {
            $candidatos = glob('C:/Program Files/PostgreSQL/*/bin/pg_dump.exe') ?: [];
            rsort($candidatos, SORT_NATURAL);
            if ($candidatos) {
                return $candidatos[0];
            }
        }

        return 'pg_dump';
    }

    /** Deja solo los últimos N automáticos y los últimos N manuales. */
    private static function limpiarViejos(): void
    {
        $limites = [
            'automatico' => max(1, (int) env('RESPALDO_MANTENER', 6)),
            'manual'     => max(1, (int) env('RESPALDO_MANTENER_MANUALES', 10)),
        ];
        foreach (collect(self::listar())->groupBy('tipo') as $tipo => $lista) {
            foreach ($lista->slice($limites[$tipo] ?? 10) as $viejo) {
                @unlink(self::carpeta() . DIRECTORY_SEPARATOR . $viejo['nombre']);
                self::registrar("BORRADO por antiguo {$viejo['nombre']}");
            }
        }
    }

    private static function fechaDe(string $nombre): string
    {
        preg_match('/(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})(\d{2})/', $nombre, $m);

        return "{$m[1]} {$m[2]}:{$m[3]}:{$m[4]}";
    }

    private static function registrar(string $texto): void
    {
        File::ensureDirectoryExists(storage_path('logs'));
        File::append(storage_path('logs/respaldos.log'), self::ahora()->format('Y-m-d H:i:s') . " {$texto}\n");
        Log::info("[respaldos] {$texto}");
    }

    private static function leeme(string $tipo, int $fotos): string
    {
        $db = config('database.connections.' . config('database.default') . '.database');

        return "Respaldo del Sistema de Emprendimientos UEB (GeoEmprende Bolívar)\n"
            . 'Fecha: ' . self::ahora()->format('Y-m-d H:i:s') . " · tipo: {$tipo}\n\n"
            . "Contenido:\n"
            . "  base_de_datos.dump  copia de la base «{$db}» (pg_dump, formato comprimido)\n"
            . "  archivos/           {$fotos} archivos subidos (fotos de emprendimientos, parroquias, anuncios, sitio)\n\n"
            . "Cómo restaurar:\n"
            . "  1) Crear una base vacía:   createdb -U postgres {$db}_restaurada\n"
            . "  2) Cargar la copia:        pg_restore -U postgres --no-owner -d {$db}_restaurada base_de_datos.dump\n"
            . "  3) Copiar la carpeta «archivos» dentro de backend/storage/app/public/\n"
            . "  4) Cambiar DB_DATABASE en backend/.env si se usó otro nombre.\n";
    }
}
