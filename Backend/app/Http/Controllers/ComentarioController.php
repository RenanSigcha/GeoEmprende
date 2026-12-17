<?php

namespace App\Http\Controllers;

use App\Models\Anuncio;
use App\Models\Comentario;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ComentarioController extends Controller
{
    public function index(Anuncio $anuncio)
    {
        $comentarios = $anuncio->comentarios()->with('respuestas')->get();

        return response()->json($comentarios);
    }

    public function store(Request $request, Anuncio $anuncio)
    {
        $data = $request->validate([
            'autor_nombre'       => 'required|string|max:100',
            'contenido'          => 'required|string',
            'id_comentario_padre' => ['nullable', Rule::exists('comentarios', 'id_comentario')
                ->where('id_anuncio', $anuncio->id_anuncio)],
        ]);

        $data['id_anuncio'] = $anuncio->id_anuncio;

        $comentario = Comentario::create($data);

        return response()->json($comentario->load('respuestas'), 201);
    }

    public function destroy(Anuncio $anuncio, Comentario $comentario)
    {
        $comentario->delete();

        return response()->json(['message' => 'Comentario eliminado.']);
    }
}
