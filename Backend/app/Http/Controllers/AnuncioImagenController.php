<?php

namespace App\Http\Controllers;

use App\Models\Anuncio;
use App\Models\AnuncioImagen;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AnuncioImagenController extends Controller
{
    public function store(Request $request, Anuncio $anuncio)
    {
        $request->validate([
            'imagen' => 'required|image|max:5120',
        ]);

        $ruta = $request->file('imagen')->store('anuncios', 'public');

        $imagen = $anuncio->imagenes()->create(['ruta' => $ruta]);

        return response()->json($imagen, 201);
    }

    public function destroy(Anuncio $anuncio, AnuncioImagen $imagen)
    {
        Storage::disk('public')->delete($imagen->ruta);
        $imagen->delete();

        return response()->json(['message' => 'Imagen eliminada.']);
    }
}
