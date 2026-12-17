<?php

namespace App\Http\Controllers;

use App\Models\Anuncio;
use App\Models\AnuncioLike;
use Illuminate\Http\Request;

class AnuncioLikeController extends Controller
{
    public function toggle(Request $request, Anuncio $anuncio)
    {
        $ip = $request->ip();

        $like = AnuncioLike::where('id_anuncio', $anuncio->id_anuncio)
            ->where('ip_address', $ip)
            ->first();

        if ($like) {
            $like->delete();
            $accion = 'quitado';
        } else {
            AnuncioLike::create(['id_anuncio' => $anuncio->id_anuncio, 'ip_address' => $ip]);
            $accion = 'agregado';
        }

        return response()->json([
            'accion' => $accion,
            'total'  => $anuncio->likes()->count(),
        ]);
    }
}
