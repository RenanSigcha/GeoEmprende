<?php

namespace App\Http\Controllers;

use App\Models\Parroquia;
use App\Models\ParroquiaImagen;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ParroquiaImagenController extends Controller
{
    /** Collage público: todas las fotos con su parroquia y cantón (?id_canton=&id_parroquia=). */
    public function index(Request $request)
    {
        $query = ParroquiaImagen::with('parroquia.canton')->orderBy('id_parroquia')->orderBy('orden');

        if ($request->filled('id_parroquia')) {
            $query->where('id_parroquia', $request->id_parroquia);
        }

        if ($request->filled('id_canton')) {
            $query->whereHas('parroquia', fn ($q) => $q->where('id_canton', $request->id_canton));
        }

        return response()->json($query->get());
    }

    public function store(Request $request, Parroquia $parroquia)
    {
        $data = $request->validate([
            'imagen'      => 'required|image|max:5120',
            'descripcion' => 'nullable|string|max:150',
        ]);

        $imagen = $parroquia->imagenes()->create([
            'ruta'        => $request->file('imagen')->store('parroquias', 'public'),
            'descripcion' => $data['descripcion'] ?? null,
            'orden'       => $parroquia->imagenes()->count(),
        ]);

        return response()->json($imagen, 201);
    }

    public function destroy(Parroquia $parroquia, ParroquiaImagen $imagen)
    {
        Storage::disk('public')->delete($imagen->ruta);
        $imagen->delete();

        return response()->json(['message' => 'Foto eliminada.']);
    }
}
