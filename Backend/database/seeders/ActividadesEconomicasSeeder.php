<?php

namespace Database\Seeders;

use App\Models\ActividadEconomica;
use Illuminate\Database\Seeder;

/**
 * CIIU Rev. 4.0 — Sección C (Industrias manufactureras).
 * Incluye las 24 divisiones y, para las divisiones más comunes en
 * emprendimientos de Bolívar, sus grupos y clases. El resto de grupos
 * y clases se agregan desde el sistema cuando se necesiten.
 */
class ActividadesEconomicasSeeder extends Seeder
{
    public function run(): void
    {
        $seccion = $this->guardar('C', 'Industrias manufactureras', 'seccion');

        $divisiones = [
            '10' => 'Elaboración de productos alimenticios',
            '11' => 'Elaboración de bebidas',
            '12' => 'Elaboración de productos de tabaco',
            '13' => 'Fabricación de productos textiles',
            '14' => 'Fabricación de prendas de vestir',
            '15' => 'Fabricación de productos de cuero y productos conexos',
            '16' => 'Producción de madera y fabricación de productos de madera y corcho, excepto muebles; fabricación de artículos de paja y de materiales trenzables',
            '17' => 'Fabricación de papel y de productos de papel',
            '18' => 'Impresión y reproducción de grabaciones',
            '19' => 'Fabricación de coque y de productos de la refinación del petróleo',
            '20' => 'Fabricación de sustancias y productos químicos',
            '21' => 'Fabricación de productos farmacéuticos, sustancias químicas medicinales y productos botánicos de uso farmacéutico',
            '22' => 'Fabricación de productos de caucho y de plástico',
            '23' => 'Fabricación de otros productos minerales no metálicos',
            '24' => 'Fabricación de metales comunes',
            '25' => 'Fabricación de productos elaborados de metal, excepto maquinaria y equipo',
            '26' => 'Fabricación de productos de informática, de electrónica y de óptica',
            '27' => 'Fabricación de equipo eléctrico',
            '28' => 'Fabricación de maquinaria y equipo n.c.p.',
            '29' => 'Fabricación de vehículos automotores, remolques y semirremolques',
            '30' => 'Fabricación de otro equipo de transporte',
            '31' => 'Fabricación de muebles',
            '32' => 'Otras industrias manufactureras',
            '33' => 'Reparación e instalación de maquinaria y equipo',
        ];

        // división => [grupo => [nombre, [clase => nombre]]]
        $detalle = [
            '10' => [
                '101' => ['Elaboración y conservación de carne', [
                    '1010' => 'Elaboración y conservación de carne']],
                '102' => ['Elaboración y conservación de pescados, crustáceos y moluscos', [
                    '1020' => 'Elaboración y conservación de pescados, crustáceos y moluscos']],
                '103' => ['Elaboración y conservación de frutas, legumbres y hortalizas', [
                    '1030' => 'Elaboración y conservación de frutas, legumbres y hortalizas']],
                '104' => ['Elaboración de aceites y grasas de origen vegetal y animal', [
                    '1040' => 'Elaboración de aceites y grasas de origen vegetal y animal']],
                '105' => ['Elaboración de productos lácteos', [
                    '1050' => 'Elaboración de productos lácteos']],
                '106' => ['Elaboración de productos de molinería, almidones y productos derivados del almidón', [
                    '1061' => 'Elaboración de productos de molinería',
                    '1062' => 'Elaboración de almidones y productos derivados del almidón']],
                '107' => ['Elaboración de otros productos alimenticios', [
                    '1071' => 'Elaboración de productos de panadería',
                    '1072' => 'Elaboración de azúcar',
                    '1073' => 'Elaboración de cacao, chocolate y productos de confitería',
                    '1074' => 'Elaboración de macarrones, fideos, alcuzcuz y productos farináceos similares',
                    '1075' => 'Elaboración de comidas y platos preparados',
                    '1079' => 'Elaboración de otros productos alimenticios n.c.p.']],
                '108' => ['Elaboración de piensos preparados para animales', [
                    '1080' => 'Elaboración de piensos preparados para animales']],
            ],
            '11' => [
                '110' => ['Elaboración de bebidas', [
                    '1101' => 'Destilación, rectificación y mezcla de bebidas alcohólicas',
                    '1102' => 'Elaboración de vinos',
                    '1103' => 'Elaboración de bebidas malteadas y de malta',
                    '1104' => 'Elaboración de bebidas no alcohólicas; producción de aguas minerales y otras aguas embotelladas']],
            ],
            '13' => [
                '131' => ['Hilatura, tejedura y acabado de productos textiles', [
                    '1311' => 'Preparación e hilatura de fibras textiles',
                    '1312' => 'Tejedura de productos textiles',
                    '1313' => 'Acabado de productos textiles']],
                '139' => ['Fabricación de otros productos textiles', [
                    '1391' => 'Fabricación de tejidos de punto y ganchillo',
                    '1392' => 'Fabricación de artículos confeccionados de materiales textiles, excepto prendas de vestir',
                    '1393' => 'Fabricación de tapices y alfombras',
                    '1394' => 'Fabricación de cuerdas, cordeles, bramantes y redes',
                    '1399' => 'Fabricación de otros productos textiles n.c.p.']],
            ],
            '14' => [
                '141' => ['Fabricación de prendas de vestir, excepto prendas de piel', [
                    '1410' => 'Fabricación de prendas de vestir, excepto prendas de piel']],
                '142' => ['Fabricación de artículos de piel', [
                    '1420' => 'Fabricación de artículos de piel']],
                '143' => ['Fabricación de artículos de punto y ganchillo', [
                    '1430' => 'Fabricación de artículos de punto y ganchillo']],
            ],
            '15' => [
                '151' => ['Curtido y adobo de cueros; fabricación de maletas, bolsos de mano y artículos de talabartería y guarnicionería', [
                    '1511' => 'Curtido y adobo de cueros; adobo y teñido de pieles',
                    '1512' => 'Fabricación de maletas, bolsos de mano y artículos similares, y de artículos de talabartería y guarnicionería']],
                '152' => ['Fabricación de calzado', [
                    '1520' => 'Fabricación de calzado']],
            ],
            '16' => [
                '161' => ['Aserrado y acepilladura de madera', [
                    '1610' => 'Aserrado y acepilladura de madera']],
                '162' => ['Fabricación de productos de madera, corcho, paja y materiales trenzables', [
                    '1621' => 'Fabricación de hojas de madera para enchapado y tableros a base de madera',
                    '1622' => 'Fabricación de partes y piezas de carpintería para edificios y construcciones',
                    '1623' => 'Fabricación de recipientes de madera',
                    '1629' => 'Fabricación de otros productos de madera; fabricación de artículos de corcho, paja y materiales trenzables']],
            ],
            '20' => [
                '202' => ['Fabricación de otros productos químicos', [
                    '2023' => 'Fabricación de jabones y detergentes, preparados para limpiar y pulir, perfumes y preparados de tocador']],
            ],
            '31' => [
                '310' => ['Fabricación de muebles', [
                    '3100' => 'Fabricación de muebles']],
            ],
            '32' => [
                '321' => ['Fabricación de joyas, bisutería y artículos conexos', [
                    '3211' => 'Fabricación de joyas y artículos conexos',
                    '3212' => 'Fabricación de bisutería y artículos conexos']],
                '322' => ['Fabricación de instrumentos musicales', [
                    '3220' => 'Fabricación de instrumentos musicales']],
                '324' => ['Fabricación de juegos y juguetes', [
                    '3240' => 'Fabricación de juegos y juguetes']],
                '329' => ['Otras industrias manufactureras n.c.p.', [
                    '3290' => 'Otras industrias manufactureras n.c.p.']],
            ],
        ];

        foreach ($divisiones as $codDiv => $nomDiv) {
            $division = $this->guardar($codDiv, $nomDiv, 'division', $seccion);

            foreach ($detalle[$codDiv] ?? [] as $codGrupo => [$nomGrupo, $clases]) {
                $grupo = $this->guardar((string) $codGrupo, $nomGrupo, 'grupo', $division);

                foreach ($clases as $codClase => $nomClase) {
                    $this->guardar((string) $codClase, $nomClase, 'clase', $grupo);
                }
            }
        }
    }

    private function guardar(string $codigo, string $nombre, string $nivel, ?ActividadEconomica $padre = null): ActividadEconomica
    {
        // Las secciones usan letra (C); los demás niveles, C + dígitos (C1050), como en el INEC.
        $codigoCiiu = $nivel === 'seccion' ? $codigo : 'C' . $codigo;

        return ActividadEconomica::updateOrCreate(
            ['codigo_ciiu' => $codigoCiiu],
            ['nombre' => $nombre, 'nivel' => $nivel, 'id_padre' => $padre?->id_actividad, 'estado' => true]
        );
    }
}
