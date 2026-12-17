<?php

namespace Tests\Feature;

use App\Models\Emprendimiento;
use App\Models\Propietario;
use App\Models\User;
use App\Services\PlantillaImportacion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class ImportacionTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    private const VALIDA = [
        'B' => 'Guaranda', 'C' => 'Salinas', 'D' => 'Quesera de prueba', 'E' => -1.404210, 'F' => -79.018330,
        'G' => 'Frente a la plaza', 'J' => 'Queso andino, Yogur', 'K' => 'C1050 · Elaboración de productos lácteos',
        'L' => 'Comunitario', 'M' => 'Semi-industrial', 'N' => 'Tienda propia', 'O' => 2008, 'P' => '990000001',
        'Q' => 'María Elena', 'R' => 'Prueba Uno', 'S' => 'Femenino',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::first());
    }

    /** Llena la plantilla que genera el propio sistema (así se prueba que ambas coinciden). */
    private function archivo(array $filas): UploadedFile
    {
        $libro = app(PlantillaImportacion::class)->generar();
        $hoja = $libro->getSheetByName('Emprendimientos');
        foreach ($filas as $i => $fila) {
            foreach ($fila as $col => $valor) {
                $hoja->setCellValue($col . ($i + 2), $valor);
            }
        }
        $ruta = tempnam(sys_get_temp_dir(), 'imp') . '.xlsx';
        (new Xlsx($libro))->save($ruta);
        $libro->disconnectWorksheets();

        return new UploadedFile($ruta, 'matriz.xlsx', null, null, true);
    }

    private function previsualizar(array $filas)
    {
        return $this->post('/api/admin/importacion/previsualizar', ['archivo' => $this->archivo($filas)], ['Accept' => 'application/json']);
    }

    public function test_la_plantilla_se_descarga(): void
    {
        $this->get('/api/admin/importacion/plantilla')->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }

    public function test_la_vista_previa_valida_sin_guardar_nada(): void
    {
        $r = $this->previsualizar([
            self::VALIDA,
            ['B' => 'Guaranda', 'C' => 'San Miguel', 'D' => 'Parroquia de otro cantón', 'E' => -1.5, 'F' => -79.0],
            ['B' => 'Guaranda', 'C' => 'Salinas', 'D' => 'Fuera de Bolívar', 'E' => -0.2, 'F' => -78.5],
            ['B' => 'Guaranda', 'C' => 'Salinas', 'D' => 'Sin coordenadas'],
            ['B' => 'Guaranda', 'C' => 'Salinas', 'D' => 'quesera DE prueba', 'E' => -1.3, 'F' => -79.1],
        ])->assertOk();

        $filas = $r->json('filas');
        $this->assertCount(5, $filas);
        $this->assertSame('aviso', $filas[0]['estado']);   // se agregó el 0 al celular
        $this->assertSame('0990000001', $filas[0]['datos']['celular']);
        $this->assertSame(['Queso andino', 'Yogur'], $filas[0]['datos']['productos']);
        $this->assertStringContainsString('no pertenece al cantón', $filas[1]['errores'][0]);
        $this->assertStringContainsString('fuera de la provincia', implode(' ', $filas[2]['errores']));
        $this->assertStringContainsString('Falta la latitud', implode(' ', $filas[3]['errores']));
        $this->assertStringContainsString('repetido en el archivo', implode(' ', $filas[4]['errores']));

        $this->assertSame(0, Emprendimiento::count());
    }

    public function test_rechaza_un_excel_que_no_es_la_matriz(): void
    {
        $libro = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $libro->getActiveSheet()->fromArray([['Nombre', 'Latitud'], ['X', -1.4]]);
        $ruta = tempnam(sys_get_temp_dir(), 'imp') . '.xlsx';
        (new Xlsx($libro))->save($ruta);

        $this->post('/api/admin/importacion/previsualizar',
            ['archivo' => new UploadedFile($ruta, 'otro.xlsx', null, null, true)], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonFragment(['message' => 'El archivo no tiene el formato de la matriz: faltan las columnas obligatorias. Descargue la plantilla desde el sistema y copie los datos en ella.']);
    }

    public function test_importa_solo_las_filas_validas_e_inactivas(): void
    {
        $filas = $this->previsualizar([
            self::VALIDA,
            ['B' => 'Guaranda', 'C' => 'Salinas', 'D' => 'Sin coordenadas'],
        ])->json('filas');

        $r = $this->postJson('/api/admin/importacion/importar', [
            'filas' => array_map(fn ($f) => ['fila' => $f['fila'], 'crudo' => $f['crudo']], $filas),
        ])->assertCreated();

        $this->assertCount(1, $r->json('creados'));
        $this->assertSame(3, $r->json('omitidas.0.fila'));

        $e = Emprendimiento::with(['ubicaciones', 'productos', 'propietario', 'actividad'])->sole();
        $this->assertFalse($e->estado);
        $this->assertSame('Quesera de prueba', $e->nombre_emprendimiento);
        $this->assertSame('C1050', $e->actividad->codigo_ciiu);
        $this->assertSame('Comunitario', $e->forma_organizacion);
        $this->assertSame('2008-01-01', $e->fecha_inicio->format('Y-m-d'));
        $this->assertSame(-1.40421, (float) $e->ubicaciones->sole()->latitud);
        $this->assertSame('Frente a la plaza', $e->ubicaciones->sole()->referencia);
        $this->assertSame(['Queso andino' => true, 'Yogur' => false],
            $e->productos->mapWithKeys(fn ($p) => [$p->nombre => (bool) $p->pivot->es_principal])->all());
        $this->assertSame('femenino', $e->propietario->genero);
        $this->assertSame('Prueba Uno', $e->propietario->apellidos);

        // Subir el mismo archivo otra vez: ya no se duplica
        $otra = $this->previsualizar([self::VALIDA])->json('filas.0');
        $this->assertSame('error', $otra['estado']);
        $this->assertStringContainsString('Ya existe un emprendimiento', implode(' ', $otra['errores']));
    }

    public function test_reutiliza_el_propietario_por_nombre(): void
    {
        $segunda = [...self::VALIDA, 'D' => 'Otra quesera', 'E' => -1.30, 'F' => -79.10];
        $filas = $this->previsualizar([self::VALIDA, $segunda])->json('filas');

        $this->postJson('/api/admin/importacion/importar', [
            'filas' => array_map(fn ($f) => ['fila' => $f['fila'], 'crudo' => $f['crudo']], $filas),
        ])->assertCreated()->assertJsonCount(2, 'creados');

        $this->assertSame(1, Propietario::count());
        $this->assertSame(2, Emprendimiento::where('id_propietario', Propietario::first()->id_propietario)->count());
    }

    public function test_las_filas_marcadas_como_activo_se_publican(): void
    {
        $segunda = [...self::VALIDA, 'D' => 'Otra quesera', 'E' => -1.30, 'F' => -79.10];
        $filas = $this->previsualizar([self::VALIDA, $segunda])->json('filas');

        $r = $this->postJson('/api/admin/importacion/importar', ['filas' => [
            ['fila' => $filas[0]['fila'], 'crudo' => $filas[0]['crudo'], 'activo' => true],
            ['fila' => $filas[1]['fila'], 'crudo' => $filas[1]['crudo']],
        ]])->assertCreated();

        $this->assertSame([true, false], array_column($r->json('creados'), 'activo'));
        $this->assertTrue(Emprendimiento::where('nombre_emprendimiento', 'Quesera de prueba')->sole()->estado);
        $this->assertFalse(Emprendimiento::where('nombre_emprendimiento', 'Otra quesera')->sole()->estado);
    }

    public function test_sin_sesion_no_se_puede_importar(): void
    {
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/admin/importacion/importar', ['filas' => []])->assertUnauthorized();
    }
}
