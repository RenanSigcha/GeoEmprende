<?php

namespace App\Http\Controllers;

use App\Models\Emprendimiento;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Calificación pública de 1 a 5 estrellas (una por visitante; volver a calificar la cambia). */
class CalificacionController extends Controller
{
    public function store(Request $request, Emprendimiento $emprendimiento)
    {
        abort_unless($emprendimiento->estado, 404);
        $data = $request->validate(['estrellas' => 'required|integer|between:1,5']);

        DB::table('calificaciones')->updateOrInsert(
            ['id_emprendimiento' => $emprendimiento->id_emprendimiento, 'visitante' => SitioController::visitante($request)],
            ['estrellas' => $data['estrellas'], 'updated_at' => now(), 'created_at' => now()],
        );

        return response()->json(self::resumen($emprendimiento->id_emprendimiento, $request));
    }

    /** {promedio, total, mia} de un emprendimiento. */
    public static function resumen(int $idEmprendimiento, Request $request): array
    {
        $filas = DB::table('calificaciones')->where('id_emprendimiento', $idEmprendimiento);

        return [
            'promedio' => round((float) (clone $filas)->avg('estrellas'), 1),
            'total'    => (clone $filas)->count(),
            'mia'      => (clone $filas)->where('visitante', SitioController::visitante($request))->value('estrellas'),
        ];
    }
}
