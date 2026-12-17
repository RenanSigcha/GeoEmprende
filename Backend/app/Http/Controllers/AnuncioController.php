<?php

namespace App\Http\Controllers;

use App\Models\Anuncio;
use App\Models\Emprendimiento;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AnuncioController extends Controller
{
    public function index(Request $request, Emprendimiento $emprendimiento)
    {
        return response()->json(
            self::conConteos($emprendimiento->anuncios(), $request->ip())->latest()->get()
        );
    }

    /** Últimos anuncios de emprendimientos activos, para la página de inicio pública. */
    public function recientes(Request $request)
    {
        $anuncios = self::conConteos(Anuncio::query(), $request->ip())
            ->with('emprendimiento:id_emprendimiento,nombre_emprendimiento,id_parroquia', 'emprendimiento.parroquia:id_parroquia,nombre')
            ->whereHas('emprendimiento', fn ($q) => $q->where('estado', true))
            ->latest()
            ->limit(min(50, $request->integer('limite', 12)))
            ->get();

        return response()->json($anuncios);
    }

    /**
     * Imágenes, número de likes y comentarios, y si este visitante ya dio like.
     * Nunca se envía la lista de likes: guarda la IP de cada visitante.
     */
    public static function conConteos(Builder|Relation $query, ?string $ip): Builder|Relation
    {
        return $query->with('imagenes')
            ->withCount(['likes', 'todosComentarios as comentarios_count'])
            ->withExists(['likes as le_gusta' => fn ($q) => $q->where('ip_address', $ip)]);
    }

    public function store(Request $request, Emprendimiento $emprendimiento)
    {
        $data = $request->validate([
            'contenido' => 'required|string',
        ]);

        $anuncio = $emprendimiento->anuncios()->create([...$data, 'id_usuario' => $request->user()->id]);

        return response()->json($anuncio->load('imagenes'), 201);
    }

    public function update(Request $request, Emprendimiento $emprendimiento, Anuncio $anuncio)
    {
        $data = $request->validate([
            'contenido' => 'required|string',
        ]);

        $anuncio->update($data);

        return response()->json($anuncio);
    }

    public function destroy(Emprendimiento $emprendimiento, Anuncio $anuncio)
    {
        $rutas = $anuncio->imagenes()->pluck('ruta')->all();
        $anuncio->delete();
        Storage::disk('public')->delete($rutas);

        return response()->json(['message' => 'Anuncio eliminado.']);
    }
}
