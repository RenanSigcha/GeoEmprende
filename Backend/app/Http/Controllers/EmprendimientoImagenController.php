<?php

namespace App\Http\Controllers;

use App\Models\Emprendimiento;
use App\Models\EmprendimientoImagen;
use App\Models\ParroquiaImagen;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class EmprendimientoImagenController extends Controller
{
    /**
     * Público: galería del sitio. Emprendimientos activos que tienen fotos, cada uno con
     * sus fotos del lugar y sus productos (con las fotos de cada producto), más las fotos
     * propias de las parroquias. Los filtros (parroquia, categoría) se hacen en la página.
     */
    public function galeria()
    {
        $emprendimientos = Emprendimiento::where('estado', true)
            ->whereHas('imagenes')
            ->with(['parroquia:id_parroquia,nombre,id_canton', 'productos:id_producto,nombre,id_categoria',
                'productos.categoria:id_categoria,nombre', 'imagenes'])
            ->orderBy('id_parroquia')->orderBy('nombre_emprendimiento')
            ->get()
            ->map(function (Emprendimiento $e) {
                $fotos = $e->imagenes->groupBy(fn ($i) => $i->id_producto ?? 0);

                return [
                    'id_emprendimiento'     => $e->id_emprendimiento,
                    'nombre_emprendimiento' => $e->nombre_emprendimiento,
                    'parroquia'             => $e->parroquia,
                    'fotos'                 => ($fotos[0] ?? collect())->values(),
                    'productos'             => $e->productos->map(fn ($p) => [
                        'id_producto' => $p->id_producto,
                        'nombre'      => $p->nombre,
                        'categoria'   => $p->categoria?->nombre,
                        'fotos'       => ($fotos[$p->id_producto] ?? collect())->values(),
                    ])->values(),
                ];
            });

        return response()->json([
            'emprendimientos' => $emprendimientos,
            'parroquias'      => ParroquiaImagen::with('parroquia:id_parroquia,nombre')->orderBy('id_parroquia')->orderBy('orden')->get(),
        ]);
    }

    public function store(Request $request, Emprendimiento $emprendimiento)
    {
        $datos = $this->validar($request, $emprendimiento, true);

        $imagen = $emprendimiento->imagenes()->create([
            'ruta'        => $request->file('imagen')->store('emprendimientos', 'public'),
            'id_producto' => $datos['id_producto'] ?? null,
            'descripcion' => $datos['descripcion'] ?? null,
            'orden'       => $emprendimiento->imagenes()->count(),
        ]);

        return response()->json($imagen, 201);
    }

    /** Cambia de qué es la foto (lugar o un producto) y su descripción. */
    public function update(Request $request, Emprendimiento $emprendimiento, EmprendimientoImagen $imagen)
    {
        $imagen->update($this->validar($request, $emprendimiento, false));

        return response()->json($imagen);
    }

    public function destroy(Emprendimiento $emprendimiento, EmprendimientoImagen $imagen)
    {
        Storage::disk('public')->delete($imagen->ruta);
        $imagen->delete();

        return response()->json(['message' => 'Imagen eliminada.']);
    }

    private function validar(Request $request, Emprendimiento $emprendimiento, bool $conArchivo): array
    {
        $productos = $emprendimiento->productos()->pluck('productos.id_producto')->all();

        return $request->validate([
            'imagen'      => [$conArchivo ? 'required' : 'prohibited', 'image', 'max:5120'],
            'id_producto' => ['nullable', 'integer', Rule::in($productos)],
            'descripcion' => 'nullable|string|max:150',
        ], ['id_producto.in' => 'Ese producto no es de este emprendimiento.']);
    }
}
