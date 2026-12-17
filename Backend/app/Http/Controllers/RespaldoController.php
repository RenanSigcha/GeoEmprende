<?php

namespace App\Http\Controllers;

use App\Services\Respaldos;
use Illuminate\Http\Request;
use RuntimeException;

/** Panel → Respaldos: ver, hacer, descargar y borrar copias de seguridad. */
class RespaldoController extends Controller
{
    public function index()
    {
        return response()->json([
            'respaldos'           => Respaldos::listar(),
            'cada_dias'           => Respaldos::dias(),
            'ultimo_automatico'   => Respaldos::ultimoAutomatico(),
            'proximo_automatico'  => Respaldos::proximoAutomatico(),
        ]);
    }

    public function store()
    {
        @set_time_limit(900);
        try {
            return response()->json(Respaldos::crear('manual'), 201);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function descargar(string $nombre)
    {
        try {
            return response()->download(Respaldos::ruta($nombre), basename($nombre));
        } catch (RuntimeException $e) {
            abort(404, $e->getMessage());
        }
    }

    public function destroy(string $nombre)
    {
        try {
            Respaldos::borrar($nombre);
        } catch (RuntimeException $e) {
            abort(404, $e->getMessage());
        }

        return response()->json(['message' => 'Respaldo borrado.']);
    }
}
