<?php

namespace Database\Seeders;

use App\Models\Canton;
use App\Models\Parroquia;
use Illuminate\Database\Seeder;

/**
 * Cantones y parroquias de la provincia Bolívar (división político-administrativa).
 * Editable luego desde el sistema.
 */
class TerritorioSeeder extends Seeder
{
    public function run(): void
    {
        $provincia = [
            'Guaranda' => [
                'urbana' => ['Ángel Polibio Cháves', 'Gabriel Ignacio Veintimilla', 'Guanujo'],
                'rural'  => ['Facundo Vela', 'Julio E. Moreno', 'Salinas', 'San Lorenzo',
                             'San Luis de Pambil', 'San Simón', 'Santa Fe', 'Simiatug'],
            ],
            'Chillanes' => [
                'urbana' => ['Chillanes'],
                'rural'  => ['San José del Tambo'],
            ],
            'Chimbo' => [
                'urbana' => ['San José de Chimbo'],
                'rural'  => ['Asunción', 'Magdalena', 'San Sebastián', 'Telimbela'],
            ],
            'Echeandía' => [
                'urbana' => ['Echeandía'],
                'rural'  => [],
            ],
            'San Miguel' => [
                'urbana' => ['San Miguel'],
                'rural'  => ['Balsapamba', 'Bilován', 'Régulo de Mora', 'San Pablo de Atenas',
                             'Santiago', 'San Vicente'],
            ],
            'Caluma' => [
                'urbana' => ['Caluma'],
                'rural'  => [],
            ],
            'Las Naves' => [
                'urbana' => ['Las Naves'],
                'rural'  => [],
            ],
        ];

        foreach ($provincia as $nombreCanton => $tipos) {
            $canton = Canton::updateOrCreate(['nombre' => $nombreCanton], ['estado' => true]);

            foreach ($tipos as $tipo => $parroquias) {
                foreach ($parroquias as $nombre) {
                    Parroquia::updateOrCreate(
                        ['id_canton' => $canton->id_canton, 'nombre' => $nombre],
                        ['tipo' => $tipo]
                    );
                }
            }
        }
    }
}
