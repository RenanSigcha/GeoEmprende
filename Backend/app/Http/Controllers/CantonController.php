<?php

namespace App\Http\Controllers;

use App\Models\Canton;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CantonController extends Controller
{
    public function index()
    {
        return response()->json(Canton::orderBy('nombre')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre' => 'required|string|max:100|unique:cantones,nombre',
            'estado' => 'boolean',
        ]);

        $canton = Canton::create($data);

        return response()->json($canton, 201);
    }

    public function show(Canton $canton)
    {
        return response()->json($canton->load('parroquias'));
    }

    public function update(Request $request, Canton $canton)
    {
        $data = $request->validate([
            'nombre' => ['required', 'string', 'max:100', Rule::unique('cantones', 'nombre')->ignore($canton->id_canton, 'id_canton')],
            'estado' => 'boolean',
        ]);

        $canton->update($data);

        return response()->json($canton);
    }

    public function destroy(Canton $canton)
    {
        $canton->delete();

        return response()->json(['message' => 'Cantón eliminado.']);
    }
}
