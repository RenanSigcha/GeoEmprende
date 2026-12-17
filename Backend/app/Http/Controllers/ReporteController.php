<?php

namespace App\Http\Controllers;

use App\Services\Indicadores;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class ReporteController extends Controller
{
    public function __construct(private Indicadores $indicadores) {}

    public function indicadores(Request $request)
    {
        return response()->json($this->datos($request));
    }

    public function pdf(Request $request)
    {
        return Pdf::loadView('reportes.indicadores', ['d' => $this->datos($request)])
            ->setPaper('a4')
            ->setOption('isFontSubsettingEnabled', true)   // incrusta solo las letras usadas (~1 MB menos)
            ->download($this->nombreArchivo('pdf'));
    }

    public function excel(Request $request)
    {
        $d     = $this->datos($request);
        $libro = new Spreadsheet();
        $libro->removeSheetByIndex(0);

        $this->hoja($libro, 'Resumen', ['Indicador', 'Valor'], [
            ['Fecha de generación', $d['generado']],
            ['Cantón', $d['filtros']['canton'] ?? 'Todos (provincia Bolívar)'],
            ['Parroquia', $d['filtros']['parroquia'] ?? 'Todas'],
            ['Incluye inactivos', $d['filtros']['incluir_inactivos'] ? 'Sí' : 'No'],
            ['Total de emprendimientos', $d['total']],
            ['Emprendimientos familiares', $d['sociales']['familiares']['total']],
            ['Emprendimientos comunitarios', $d['sociales']['comunitarios']['total']],
        ]);

        $this->hoja($libro, 'Por parroquia', ['Cantón', 'Parroquia', 'Tipo', 'Emprendimientos', '%'],
            array_map(fn ($f) => [$f['canton'], $f['parroquia'], $f['tipo'], $f['total'], $f['porcentaje']],
                $d['territoriales']['por_parroquia']));

        $this->hoja($libro, 'Urbano-Rural', ['Zona', 'Emprendimientos', '%'],
            $this->filas($d['territoriales']['urbano_rural']));

        $this->hoja($libro, 'Tipo de negocio (CIIU)', ['Código', 'Tipo de negocio (división CIIU)', 'Emprendimientos', '%'],
            array_map(fn ($f) => [$f['codigo'], $f['etiqueta'], $f['total'], $f['porcentaje']],
                $d['economicos']['por_ciiu']));

        $this->hoja($libro, 'Forma de organización', ['Forma de organización', 'Emprendimientos', '%'],
            $this->filas($d['economicos']['por_forma_organizacion']));

        $this->hoja($libro, 'Producción y canal', ['Tipo de producción', 'Emprendimientos', '%'],
            [...$this->filas($d['economicos']['por_tipo_produccion']), [], ['Canal de comercialización', 'Emprendimientos', '%'],
             ...$this->filas($d['economicos']['por_canal'])]);

        $this->hoja($libro, 'Género', ['Género del propietario', 'Emprendimientos', '%'],
            $this->filas($d['sociales']['genero']));

        $familiares = fn ($clave, $tipo) => array_map(fn ($f) => [$tipo, $f['nombre'], $f['parroquia'], $f['canton']],
            $d['sociales'][$clave]['lista']);
        $this->hoja($libro, 'Familiares y comunitarios', ['Tipo', 'Emprendimiento', 'Parroquia', 'Cantón'],
            [...$familiares('familiares', 'Familiar'), ...$familiares('comunitarios', 'Comunitario')]);

        $libro->setActiveSheetIndex(0);

        return response()->streamDownload(
            fn () => (new Xlsx($libro))->save('php://output'),
            $this->nombreArchivo('xlsx'),
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        );
    }

    // ── Auxiliares ──────────────────────────────────────────────────────────

    private function datos(Request $request): array
    {
        $request->validate([
            'id_canton'         => 'nullable|exists:cantones,id_canton',
            'id_parroquia'      => 'nullable|exists:parroquias,id_parroquia',
            'incluir_inactivos' => 'nullable|boolean',
        ]);

        return $this->indicadores->calcular(
            $request->filled('id_canton') ? (int) $request->id_canton : null,
            $request->boolean('incluir_inactivos'),
            $request->filled('id_parroquia') ? (int) $request->id_parroquia : null,
        );
    }

    private function filas(array $distribucion): array
    {
        return array_map(fn ($f) => [$f['etiqueta'], $f['total'], $f['porcentaje']], $distribucion);
    }

    private function hoja(Spreadsheet $libro, string $titulo, array $encabezado, array $filas): Worksheet
    {
        $hoja = $libro->createSheet()->setTitle($titulo);
        $hoja->fromArray([$encabezado, ...$filas], null, 'A1', true);

        $ultima = chr(ord('A') + count($encabezado) - 1);
        $hoja->getStyle("A1:{$ultima}1")->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
        $hoja->getStyle("A1:{$ultima}1")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('1E3A8A');
        foreach (range('A', $ultima) as $col) {
            $hoja->getColumnDimension($col)->setAutoSize(true);
        }
        $hoja->freezePane('A2');

        return $hoja;
    }

    private function nombreArchivo(string $extension): string
    {
        return 'indicadores_emprendimientos_' . now()->format('Y-m-d') . '.' . $extension;
    }
}
