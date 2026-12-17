<?php

namespace App\Http\Controllers;

use App\Models\Emprendimiento;
use App\Models\Ubicacion;
use Illuminate\Http\Request;

class UbicacionController extends Controller
{
    public function store(Request $request, Emprendimiento $emprendimiento)
    {
        $ubicacion = $emprendimiento->ubicaciones()->create($this->validar($request));

        return response()->json($ubicacion, 201);
    }

    public function update(Request $request, Emprendimiento $emprendimiento, Ubicacion $ubicacion)
    {
        $ubicacion->update($this->validar($request));

        return response()->json($ubicacion);
    }

    public function destroy(Emprendimiento $emprendimiento, Ubicacion $ubicacion)
    {
        $ubicacion->delete();

        return response()->json(['message' => 'Ubicación eliminada.']);
    }

    private function validar(Request $request): array
    {
        return $request->validate([
            'direccion'  => 'nullable|string|max:255',
            'referencia' => 'nullable|string|max:255',
            'latitud'    => 'required|numeric|between:-90,90',
            'longitud'   => 'required|numeric|between:-180,180',
        ]);
    }
}
