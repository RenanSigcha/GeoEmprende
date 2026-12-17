<?php

namespace App\Http\Controllers;

use App\Models\ActividadEconomica;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ActividadEconomicaController extends Controller
{
    public function index(Request $request)
    {
        $query = ActividadEconomica::orderBy('codigo_ciiu');

        if ($request->has('nivel')) {
            $query->where('nivel', $request->nivel);
        }

        if ($request->has('id_padre')) {
            $query->where('id_padre', $request->id_padre);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $actividad = ActividadEconomica::create($this->validar($request));

        return response()->json($actividad->load('padre'), 201);
    }

    public function show(ActividadEconomica $actividad)
    {
        return response()->json($actividad->load(['padre', 'hijos']));
    }

    public function update(Request $request, ActividadEconomica $actividad)
    {
        $actividad->update($this->validar($request, $actividad));

        return response()->json($actividad->load('padre'));
    }

    public function destroy(ActividadEconomica $actividad)
    {
        $actividad->delete();

        return response()->json(['message' => 'Actividad económica eliminada.']);
    }

    private function validar(Request $request, ?ActividadEconomica $actividad = null): array
    {
        return $request->validate([
            'codigo_ciiu' => ['required', 'string', 'max:10',
                Rule::unique('actividades_economicas', 'codigo_ciiu')->ignore($actividad?->id_actividad, 'id_actividad')],
            'nombre'      => 'required|string|max:255',
            'nivel'       => 'required|in:seccion,division,grupo,clase',
            'id_padre'    => 'nullable|required_unless:nivel,seccion|exists:actividades_economicas,id_actividad',
            'estado'      => 'boolean',
        ]);
    }
}
