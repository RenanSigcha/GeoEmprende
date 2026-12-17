<?php

namespace App\Http\Controllers;

use App\Models\CategoriaProducto;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoriaProductoController extends Controller
{
    public function index()
    {
        return response()->json(CategoriaProducto::orderBy('nombre')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre'      => 'required|string|max:100|unique:categorias_producto,nombre',
            'descripcion' => 'nullable|string|max:255',
        ]);

        $categoria = CategoriaProducto::create($data);

        return response()->json($categoria, 201);
    }

    public function show(CategoriaProducto $categoria)
    {
        return response()->json($categoria->load('productos'));
    }

    public function update(Request $request, CategoriaProducto $categoria)
    {
        $data = $request->validate([
            'nombre'      => ['required', 'string', 'max:100',
                Rule::unique('categorias_producto', 'nombre')->ignore($categoria->id_categoria, 'id_categoria')],
            'descripcion' => 'nullable|string|max:255',
        ]);

        $categoria->update($data);

        return response()->json($categoria);
    }

    public function destroy(CategoriaProducto $categoria)
    {
        $categoria->delete();

        return response()->json(['message' => 'Categoría eliminada.']);
    }
}
