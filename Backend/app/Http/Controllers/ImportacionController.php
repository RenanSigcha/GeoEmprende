<?php

namespace App\Http\Controllers;

use App\Services\ImportadorEmprendimientos;
use App\Services\PlantillaImportacion;
use Illuminate\Http\Request;
use PhpOffice\PhpSpreadsheet\Reader\Exception as ErrorLectura;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/** Carga masiva de emprendimientos: plantilla → vista previa → importación. */
class ImportacionController extends Controller
{
    public function __construct(private ImportadorEmprendimientos $importador) {}

    public function plantilla(PlantillaImportacion $plantilla)
    {
        $libro = $plantilla->generar();

        return response()->streamDownload(
            function () use ($libro) {
                (new Xlsx($libro))->save('php://output');
                $libro->disconnectWorksheets();
            },
            'Matriz_carga_emprendimientos.xlsx',
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        );
    }

    /** Lee el Excel y devuelve la vista previa. No guarda nada. */
    public function previsualizar(Request $request)
    {
        $request->validate([
            'archivo' => 'required|file|max:5120|mimes:xlsx,xls',
        ], [
            'archivo.mimes' => 'El archivo debe ser un Excel (.xlsx o .xls).',
            'archivo.max'   => 'El archivo no puede pesar más de 5 MB.',
        ]);

        try {
            $leido = $this->importador->leer($request->file('archivo')->getRealPath());
        } catch (\InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (ErrorLectura) {
            return response()->json(['message' => 'No se pudo leer el archivo. ¿Está dañado o protegido con contraseña?'], 422);
        }

        return response()->json([
            'filas'                 => $this->importador->validar($leido['filas']),
            'columnas_desconocidas' => $leido['columnas_desconocidas'],
        ]);
    }

    /** Vuelve a validar filas corregidas en pantalla. No guarda nada. */
    public function validar(Request $request)
    {
        return response()->json(['filas' => $this->importador->validar($this->filas($request))]);
    }

    public function importar(Request $request)
    {
        $resultado = $this->importador->importar($this->filas($request), $request->user()->id);

        return response()->json($resultado, 201);
    }

    /** Filas enviadas desde la vista previa: [{fila, crudo: {clave: texto}}]. */
    private function filas(Request $request): array
    {
        $request->validate([
            'filas'         => 'required|array|min:1|max:' . ImportadorEmprendimientos::MAX_FILAS,
            'filas.*.fila'  => 'required|integer|min:1',
            'filas.*.crudo' => 'required|array',
            'filas.*.activo' => 'sometimes|boolean',
        ]);

        return array_map(fn ($f) => [
            'fila'   => (int) $f['fila'],
            'activo' => (bool) ($f['activo'] ?? false),
            // solo valores simples: el importador trata todo como texto
            'crudo' => array_map(fn ($v) => is_scalar($v) ? $v : null, $f['crudo']),
        ], $request->input('filas'));
    }
}
