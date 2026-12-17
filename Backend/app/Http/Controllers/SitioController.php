<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Datos del sitio público que se editan desde el panel (foto del grupo)
 * y contador de visitas.
 */
class SitioController extends Controller
{
    /** Público: ajustes del sitio + total de visitas. */
    public function index()
    {
        return response()->json([
            'foto_grupo'  => $this->ajuste('foto_grupo'),
            'integrantes' => json_decode($this->ajuste('integrantes') ?? '[]', true) ?: [],
            'visitas'    => DB::table('visitas')->count(),
        ]);
    }

    /** Público: cuenta una visita por visitante y día. Devuelve el total. */
    public function registrarVisita(Request $request)
    {
        DB::table('visitas')->insertOrIgnore([
            'fecha'      => now('America/Guayaquil')->toDateString(),
            'visitante'  => self::visitante($request),
            'created_at' => now(),
        ]);

        return response()->json(['visitas' => DB::table('visitas')->count()]);
    }

    /** Admin: sube (o reemplaza) la foto del grupo de investigación. */
    public function subirFotoGrupo(Request $request)
    {
        $request->validate(['imagen' => 'required|image|max:8192']);

        $anterior = $this->ajuste('foto_grupo');
        $ruta     = $request->file('imagen')->store('sitio', 'public');
        $this->guardar('foto_grupo', $ruta);

        if ($anterior) {
            Storage::disk('public')->delete($anterior);
        }

        return response()->json(['foto_grupo' => $ruta]);
    }

    public function quitarFotoGrupo()
    {
        if ($ruta = $this->ajuste('foto_grupo')) {
            Storage::disk('public')->delete($ruta);
        }
        $this->guardar('foto_grupo', null);

        return response()->json(['foto_grupo' => null]);
    }

    /**
     * Admin: guarda la lista completa de integrantes (en el orden recibido).
     * Se guarda como JSON en ajustes_sitio (clave «integrantes»), sin tabla aparte.
     */
    public function guardarIntegrantes(Request $request)
    {
        $datos = $request->validate([
            'integrantes'               => 'present|array|max:60',
            'integrantes.*.rol'         => 'required|string|max:80',
            'integrantes.*.nombre'      => 'required|string|max:150',
            'integrantes.*.profesion'   => 'nullable|string|max:200',
            'integrantes.*.facultad'    => 'nullable|string|max:200',
            'integrantes.*.carrera'     => 'nullable|string|max:200',
            'integrantes.*.institucion' => 'nullable|string|max:200',
            'integrantes.*.destacado'   => 'boolean',
        ], [
            'integrantes.*.rol.required'    => 'Falta el rol de un integrante.',
            'integrantes.*.nombre.required' => 'Falta el nombre de un integrante.',
        ]);

        $lista = array_map(fn ($p) => [
            'rol'         => trim($p['rol']),
            'nombre'      => trim($p['nombre']),
            'profesion'   => self::texto($p['profesion'] ?? null),
            'facultad'    => self::texto($p['facultad'] ?? null),
            'carrera'     => self::texto($p['carrera'] ?? null),
            'institucion' => self::texto($p['institucion'] ?? null),
            'destacado'   => (bool) ($p['destacado'] ?? false),
        ], array_values($datos['integrantes']));

        $this->guardar('integrantes', json_encode($lista, JSON_UNESCAPED_UNICODE));

        return response()->json(['integrantes' => $lista]);
    }

    private static function texto(?string $v): ?string
    {
        $v = trim((string) $v);

        return $v === '' ? null : $v;
    }

    /** Identifica al visitante sin guardar su IP. */
    public static function visitante(Request $request): string
    {
        return hash('sha256', $request->ip() . '|' . config('app.key'));
    }

    private function ajuste(string $clave): ?string
    {
        return DB::table('ajustes_sitio')->where('clave', $clave)->value('valor');
    }

    private function guardar(string $clave, ?string $valor): void
    {
        DB::table('ajustes_sitio')->updateOrInsert(['clave' => $clave], ['valor' => $valor, 'updated_at' => now()]);
    }
}
