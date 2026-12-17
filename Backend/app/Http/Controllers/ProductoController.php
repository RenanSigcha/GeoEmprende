<?php

namespace App\Http\Controllers;

use App\Models\Producto;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductoController extends Controller
{
    public function index(Request $request)
    {
        $query = Producto::with('categoria')->orderBy('nombre');

        if ($request->has('id_categoria')) {
            $query->where('id_categoria', $request->id_categoria);
        }

        if ($request->filled('buscar')) {
            $query->where('nombre', 'ilike', '%' . $request->buscar . '%');
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $producto = Producto::create($this->validar($request));

        return response()->json($producto->load('categoria'), 201);
    }

    public function show(Producto $producto)
    {
        return response()->json($producto->load('categoria'));
    }

    public function update(Request $request, Producto $producto)
    {
        $producto->update($this->validar($request, $producto));

        return response()->json($producto->load('categoria'));
    }

    public function destroy(Producto $producto)
    {
        $producto->delete();

        return response()->json(['message' => 'Producto eliminado.']);
    }

    private function validar(Request $request, ?Producto $producto = null): array
    {
        return $request->validate([
            'codigo_producto' => ['nullable', 'string', 'max:30',
                Rule::unique('productos', 'codigo_producto')->ignore($producto?->id_producto, 'id_producto')],
            'nombre'          => 'required|string|max:150',
            'descripcion'     => 'nullable|string',
            'id_categoria'    => 'nullable|exists:categorias_producto,id_categoria',
            'estado'          => 'boolean',
        ]);
    }
}
