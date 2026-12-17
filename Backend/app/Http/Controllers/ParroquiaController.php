<?php

namespace App\Http\Controllers;

use App\Models\Parroquia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ParroquiaController extends Controller
{
    public function index(Request $request)
    {
        $query = Parroquia::with(['canton', 'imagenes'])->orderBy('nombre');

        if ($request->has('id_canton')) {
            $query->where('id_canton', $request->id_canton);
        }

        if ($request->has('tipo')) {
            $query->where('tipo', $request->tipo);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre'    => 'required|string|max:100',
            'tipo'      => 'required|in:urbana,rural',
            'id_canton' => 'required|exists:cantones,id_canton',
        ]);

        $parroquia = Parroquia::create($data);

        return response()->json($parroquia->load('canton'), 201);
    }

    public function show(Parroquia $parroquia)
    {
        return response()->json($parroquia->load('canton'));
    }

    public function update(Request $request, Parroquia $parroquia)
    {
        $data = $request->validate([
            'nombre'    => 'required|string|max:100',
            'tipo'      => 'required|in:urbana,rural',
            'id_canton' => 'required|exists:cantones,id_canton',
        ]);

        $parroquia->update($data);

        return response()->json($parroquia->load('canton'));
    }

    public function destroy(Parroquia $parroquia)
    {
        $rutas = $parroquia->imagenes()->pluck('ruta');
        $parroquia->delete();
        Storage::disk('public')->delete($rutas->all());

        return response()->json(['message' => 'Parroquia eliminada.']);
    }
}
