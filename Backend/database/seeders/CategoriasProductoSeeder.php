<?php

namespace Database\Seeders;

use App\Models\CategoriaProducto;
use Illuminate\Database\Seeder;

/**
 * Categorías iniciales de producto. Los productos se registran desde el sistema.
 */
class CategoriasProductoSeeder extends Seeder
{
    public function run(): void
    {
        $categorias = [
            'Lácteos'                     => 'Quesos, yogur, manjar y otros derivados de la leche',
            'Cárnicos'                    => 'Embutidos y carnes procesadas',
            'Panadería y confitería'      => 'Pan, chocolates, turrones, confites',
            'Frutas y hortalizas procesadas' => 'Mermeladas, chifles, deshidratados, conservas',
            'Harinas y granos'            => 'Harinas, máchica, granos procesados',
            'Bebidas'                     => 'Bebidas alcohólicas y no alcohólicas, infusiones',
            'Textiles y prendas'          => 'Tejidos, ponchos, chalinas, uniformes',
            'Artesanías'                  => 'Productos artesanales no textiles',
            'Cosmética natural'           => 'Esencias, shampoo, jabones artesanales',
            'Madera y muebles'            => 'Carpintería y muebles',
            'Otros'                       => 'Productos que no encajan en otra categoría',
        ];

        foreach ($categorias as $nombre => $descripcion) {
            CategoriaProducto::updateOrCreate(['nombre' => $nombre], ['descripcion' => $descripcion]);
        }
    }
}
