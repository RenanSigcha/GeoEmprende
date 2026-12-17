<?php

namespace App\Http\Controllers;

use App\Models\AnuncioImagen;
use App\Models\Emprendimiento;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class EmprendimientoController extends Controller
{
    /** Relaciones visibles al público: sin datos personales del propietario. */
    private const PUBLICAS = ['parroquia.canton', 'actividad', 'productos', 'imagenes', 'ubicaciones'];

    /** Del propietario, el público solo ve el nombre (representante legal en el geoportal). */
    private const REPRESENTANTE = 'propietario:id_propietario,nombres,apellidos';

    // ── Público ─────────────────────────────────────────────────────────────

    public function index(Request $request)
    {
        $query = $this->filtrar(Emprendimiento::with([...self::PUBLICAS, self::REPRESENTANTE]), $request)
            ->where('estado', true);

        return response()->json($query->orderBy('nombre_emprendimiento')->get());
    }

    public function show(Request $request, Emprendimiento $emprendimiento)
    {
        abort_unless($emprendimiento->estado, 404);

        $emprendimiento->load([
            ...self::PUBLICAS, self::REPRESENTANTE,
            'anuncios' => fn ($q) => AnuncioController::conConteos($q, $request->ip())->latest(),
        ]);

        return response()->json([
            ...$emprendimiento->toArray(),
            'calificacion' => CalificacionController::resumen($emprendimiento->id_emprendimiento, $request),
        ]);
    }

    // ── Administración ──────────────────────────────────────────────────────

    public function adminIndex(Request $request)
    {
        $query = $this->filtrar(Emprendimiento::with(['propietario', ...self::PUBLICAS]), $request);

        if ($request->has('estado')) {
            $query->where('estado', $request->boolean('estado'));
        }

        return response()->json($query->orderBy('nombre_emprendimiento')->get());
    }

    public function adminShow(Emprendimiento $emprendimiento)
    {
        return response()->json($emprendimiento->load(['propietario', 'usuario:id,name', ...self::PUBLICAS]));
    }

    public function store(Request $request)
    {
        $data = $this->validar($request);

        $emprendimiento = DB::transaction(function () use ($data, $request) {
            $emprendimiento = Emprendimiento::create([...$data, 'id_usuario' => $request->user()->id]);
            $this->sincronizarProductos($emprendimiento, $data);

            return $emprendimiento;
        });

        return response()->json($emprendimiento->load(['propietario', 'usuario:id,name', ...self::PUBLICAS]), 201);
    }

    public function update(Request $request, Emprendimiento $emprendimiento)
    {
        $data = $this->validar($request);

        DB::transaction(function () use ($emprendimiento, $data) {
            $emprendimiento->update($data);
            $this->sincronizarProductos($emprendimiento, $data);
        });

        return response()->json($emprendimiento->load(['propietario', 'usuario:id,name', ...self::PUBLICAS]));
    }

    public function destroy(Emprendimiento $emprendimiento)
    {
        // Las filas se borran en cascada; los archivos de imagen hay que quitarlos del disco.
        $rutas = $emprendimiento->imagenes()->pluck('ruta')
            ->merge(AnuncioImagen::whereIn('id_anuncio', $emprendimiento->anuncios()->select('id_anuncio'))->pluck('ruta'));

        $emprendimiento->delete();
        Storage::disk('public')->delete($rutas->all());

        return response()->json(['message' => 'Emprendimiento eliminado.']);
    }

    // ── Auxiliares ──────────────────────────────────────────────────────────

    private function filtrar(Builder $query, Request $request): Builder
    {
        foreach (['id_parroquia', 'id_actividad', 'forma_organizacion', 'tipo_produccion', 'canal_comercializacion'] as $campo) {
            if ($request->filled($campo)) {
                $query->where($campo, $request->input($campo));
            }
        }

        if ($request->filled('id_canton')) {
            $query->whereHas('parroquia', fn ($q) => $q->where('id_canton', $request->id_canton));
        }

        if ($request->filled('buscar')) {
            $query->where('nombre_emprendimiento', 'ilike', '%' . $request->buscar . '%');
        }

        return $query;
    }

    private function validar(Request $request): array
    {
        return $request->validate([
            'nombre_emprendimiento' => 'required|string|max:150',
            'descripcion'           => 'nullable|string',
            'id_parroquia'          => 'required|exists:parroquias,id_parroquia',
            'id_propietario'        => 'nullable|exists:propietarios,id_propietario',
            'id_actividad'          => 'nullable|exists:actividades_economicas,id_actividad',
            'forma_organizacion'    => ['nullable', Rule::in(Emprendimiento::FORMAS_ORGANIZACION)],
            'tipo_produccion'       => ['nullable', Rule::in(Emprendimiento::TIPOS_PRODUCCION)],
            'canal_comercializacion' => ['nullable', Rule::in(Emprendimiento::CANALES_COMERCIALIZACION)],
            'fecha_inicio'          => 'nullable|date|before_or_equal:today',
            'celular'               => 'nullable|string|max:15',
            'direccion'             => 'nullable|string|max:255',
            'estado'                => 'boolean',
            'productos'             => 'sometimes|array',
            'productos.*.id_producto'  => 'required|distinct|exists:productos,id_producto',
            'productos.*.es_principal' => 'boolean',
        ]);
    }

    /** productos: [{id_producto, es_principal}] — si no se envía, no se modifica. */
    private function sincronizarProductos(Emprendimiento $emprendimiento, array $data): void
    {
        if (! array_key_exists('productos', $data)) {
            return;
        }

        $emprendimiento->productos()->sync(
            collect($data['productos'])->mapWithKeys(fn ($p) => [
                $p['id_producto'] => ['es_principal' => (bool) ($p['es_principal'] ?? false)],
            ])->all()
        );
    }
}
