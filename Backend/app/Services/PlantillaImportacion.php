<?php

namespace App\Services;

use App\Models\ActividadEconomica;
use App\Models\Canton;
use App\Models\Emprendimiento;
use App\Models\Parroquia;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\NamedRange;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/**
 * Matriz Excel para la carga masiva, con listas desplegables tomadas de los
 * catálogos actuales. Los encabezados deben coincidir con
 * ImportadorEmprendimientos::COLUMNAS.
 */
class PlantillaImportacion
{
    private const AZUL = '001D3F';
    private const ROJO = 'D6341B';
    private const FILAS = 500;

    /** [encabezado, obligatorio, ancho, tabla.campo, ayuda] */
    private const COLUMNAS = [
        ['Nº', false, 5, '—', 'Número de fila (solo referencia).'],
        ['Cantón', true, 14, 'parroquias.id_canton', 'Elegir de la lista.'],
        ['Parroquia', true, 20, 'emprendimientos.id_parroquia', 'Elegir de la lista (depende del cantón).'],
        ['Nombre del emprendimiento', true, 38, 'emprendimientos.nombre_emprendimiento', 'Texto, máx. 150 caracteres.'],
        ['Latitud', true, 12, 'ubicaciones.latitud', 'Decimal con punto y signo menos. Ej: -1.404656'],
        ['Longitud', true, 12, 'ubicaciones.longitud', 'Decimal con punto y signo menos. Ej: -79.018562'],
        ['Punto de referencia', false, 28, 'ubicaciones.referencia', 'Ej: Frente a la plaza central / Recinto La Libertad.'],
        ['Dirección', false, 24, 'emprendimientos.direccion', 'Barrio, calle, comunidad.'],
        ['Descripción', false, 30, 'emprendimientos.descripcion', 'Qué hace el emprendimiento.'],
        ['Productos', false, 34, 'productos + emprendimiento_productos', 'Separados por coma. El primero se marca como principal.'],
        ['Tipo de negocio (CIIU)', false, 34, 'emprendimientos.id_actividad', 'Elegir de la lista (CIIU Rev. 4.0, Sección C).'],
        ['Forma de organización', false, 16, 'emprendimientos.forma_organizacion', 'Familiar, individual, asociativo, comunitario… Elegir de la lista.'],
        ['Tipo de producción', false, 16, 'emprendimientos.tipo_produccion', 'Elegir de la lista.'],
        ['Canal de comercialización', false, 22, 'emprendimientos.canal_comercializacion', 'Elegir de la lista.'],
        ['Año de creación', false, 10, 'emprendimientos.fecha_inicio', 'Año con 4 dígitos. Ej: 2015'],
        ['Celular del emprendimiento', false, 14, 'emprendimientos.celular', 'Máx. 15 dígitos. Es el "Contacto" del geoportal.'],
        ['Propietario: nombres', false, 18, 'propietarios.nombres', 'Representante legal en el geoportal.'],
        ['Propietario: apellidos', false, 18, 'propietarios.apellidos', ''],
        ['Propietario: género', false, 12, 'propietarios.genero', 'Masculino / Femenino / Otro. Se usa en los reportes.'],
        ['Observaciones', false, 45, '(no se carga)', 'Notas para el equipo. El sistema ignora esta columna.'],
    ];

    public function generar(): Spreadsheet
    {
        $libro = new Spreadsheet();
        $libro->getDefaultStyle()->getFont()->setName('Calibri')->setSize(10);

        $this->instrucciones($libro->getActiveSheet()->setTitle('Instrucciones'));
        $hoja = $this->hojaDatos($libro->createSheet()->setTitle('Emprendimientos'));
        $this->listas($libro, $hoja);

        $libro->setActiveSheetIndex(1);

        return $libro;
    }

    private function instrucciones(Worksheet $h): void
    {
        $h->setCellValue('A1', 'Matriz de carga masiva de emprendimientos — GeoEmprende UEB');
        $h->getStyle('A1')->getFont()->setBold(true)->setSize(16)->getColor()->setRGB(self::AZUL);
        $pasos = [
            '1. Llenar una fila por emprendimiento en la hoja «Emprendimientos». Las columnas en ROJO son obligatorias.',
            '2. Cantón, Parroquia, CIIU, Tipo de negocio, Tipo de producción, Canal y Género se eligen de las listas desplegables.',
            '   Primero elija el Cantón: la lista de Parroquia muestra solo las de ese cantón.',
            '3. Las coordenadas van en grados decimales (como las da el GPS Garmin), con punto decimal y signo menos. Ej: -1.404656 / -79.018562',
            '4. Si un emprendimiento tiene varios productos, escríbalos separados por coma. El primero queda como producto principal.',
            '5. En el panel: Emprendimientos → Importar desde Excel. El sistema muestra una vista previa antes de guardar.',
            '6. Los emprendimientos se cargan INACTIVOS (no se ven en el geoportal) hasta que el administrador los revise y active.',
            '7. No cambie los títulos de las columnas ni el nombre de las hojas: el sistema los usa para leer el archivo.',
        ];
        foreach ($pasos as $k => $p) {
            $h->setCellValue('A' . (3 + $k), $p);
        }

        $fila = 4 + count($pasos);
        $h->setCellValue("A{$fila}", 'Diccionario de datos: dónde se guarda cada columna');
        $h->getStyle("A{$fila}")->getFont()->setBold(true)->setSize(12)->getColor()->setRGB(self::AZUL);
        $h->fromArray(['Columna', '¿Obligatoria?', 'Tabla.campo en la base de datos', 'Formato / ayuda'], null, 'A' . ++$fila);
        $this->encabezado($h, "A{$fila}:D{$fila}", self::AZUL);
        $inicio = $fila;
        foreach (self::COLUMNAS as $c) {
            $h->fromArray([$c[0], $c[1] ? 'SÍ' : 'No', $c[3], $c[4]], null, 'A' . ++$fila);
            if ($c[1]) {
                $h->getStyle("A{$fila}:B{$fila}")->getFont()->setBold(true)->getColor()->setRGB(self::ROJO);
            }
        }
        $h->getStyle("A{$inicio}:D{$fila}")->getBorders()->getAllBorders()->setBorderStyle(Border::BORDER_THIN)->getColor()->setRGB('CBD5E1');
        foreach (['A' => 28, 'B' => 13, 'C' => 42, 'D' => 60] as $col => $ancho) {
            $h->getColumnDimension($col)->setWidth($ancho);
        }
    }

    private function hojaDatos(Worksheet $h): Worksheet
    {
        foreach (self::COLUMNAS as $i => $c) {
            $col = $this->letra($i);
            $h->setCellValue("{$col}1", $c[0] . ($c[1] ? ' *' : ''));
            $h->getColumnDimension($col)->setWidth($c[2]);
            $this->encabezado($h, "{$col}1", $c[1] ? self::ROJO : self::AZUL);
        }
        $ultima = $this->letra(count(self::COLUMNAS) - 1);
        $h->getRowDimension(1)->setRowHeight(32);
        $h->freezePane('E2');
        $h->setAutoFilter("A1:{$ultima}1");
        $h->getStyle('E2:F' . self::FILAS)->getNumberFormat()->setFormatCode('0.000000');
        // Celular como texto: Excel no debe quitar el 0 inicial.
        foreach (['Celular del emprendimiento'] as $campo) {
            $col = $this->columna($campo);
            $h->getStyle("{$col}2:{$col}" . self::FILAS)->getNumberFormat()->setFormatCode('@');
        }
        $h->getStyle("A1:{$ultima}" . self::FILAS)->getAlignment()->setVertical(Alignment::VERTICAL_TOP);

        return $h;
    }

    /** Hoja oculta con los catálogos y las validaciones de la hoja de datos. */
    private function listas(Spreadsheet $libro, Worksheet $datos): void
    {
        $lis = $libro->createSheet()->setTitle('Listas');
        $cantones = Canton::orderBy('nombre')->get();
        $parroquias = Parroquia::orderBy('nombre')->get();

        $lis->fromArray(['Cantón', 'Rango'], null, 'A1');
        foreach ($cantones as $k => $c) {
            $rango = 'P_' . preg_replace('/[^A-Za-z]/', '', strtr($c->nombre, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ñ' => 'n', 'Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U']));
            $lis->setCellValue('A' . ($k + 2), $c->nombre)->setCellValue('B' . ($k + 2), $rango);
            $col = $this->letra(3 + $k);
            $lis->setCellValue("{$col}1", $c->nombre);
            $lista = $parroquias->where('id_canton', $c->id_canton)->pluck('nombre')->values();
            foreach ($lista as $j => $p) {
                $lis->setCellValue($col . ($j + 2), $p);
            }
            $libro->addNamedRange(new NamedRange($rango, $lis, "\${$col}\$2:\${$col}\$" . max(2, $lista->count() + 1)));
        }

        $fijas = [
            'CIIU'       => ActividadEconomica::whereIn('nivel', ['division', 'clase'])->where('estado', true)->orderBy('codigo_ciiu')
                ->get()->map(fn ($a) => "{$a->codigo_ciiu} · {$a->nombre}")->all(),
            'Formas'     => Emprendimiento::FORMAS_ORGANIZACION,
            'Produccion' => Emprendimiento::TIPOS_PRODUCCION,
            'Canales'    => Emprendimiento::CANALES_COMERCIALIZACION,
            'Generos'    => ['Masculino', 'Femenino', 'Otro'],
        ];
        $c = 3 + $cantones->count() + 1;
        foreach ($fijas as $nombre => $valores) {
            $col = $this->letra($c++);
            $lis->setCellValue("{$col}1", $nombre);
            foreach (array_values($valores) as $j => $v) {
                $lis->setCellValue($col . ($j + 2), $v);
            }
            $libro->addNamedRange(new NamedRange("L_{$nombre}", $lis, "\${$col}\$2:\${$col}\$" . max(2, count($valores) + 1)));
        }
        $lis->setSheetState(Worksheet::SHEETSTATE_HIDDEN);

        $n = $cantones->count() + 1;
        $this->lista($datos, 'Cantón', "=Listas!\$A\$2:\$A\${$n}", 'Elija un cantón de la lista.');
        $this->lista($datos, 'Parroquia', "=INDIRECT(VLOOKUP(\$B2,Listas!\$A\$2:\$B\${$n},2,FALSE))", 'Elija una parroquia del cantón seleccionado.');
        $this->lista($datos, 'Tipo de negocio (CIIU)', '=L_CIIU', 'Elija un tipo de negocio (actividad CIIU) de la lista.');
        $this->lista($datos, 'Forma de organización', '=L_Formas', 'Elija una forma de organización de la lista.');
        $this->lista($datos, 'Tipo de producción', '=L_Produccion', 'Elija un tipo de producción de la lista.');
        $this->lista($datos, 'Canal de comercialización', '=L_Canales', 'Elija un canal de la lista.');
        $this->lista($datos, 'Propietario: género', '=L_Generos', 'Masculino, Femenino u Otro.');

        $this->rango($datos, 'Latitud', DataValidation::TYPE_DECIMAL, -2.3, -1.0, 'La latitud debe estar entre -2.3 y -1.0 (provincia Bolívar).');
        $this->rango($datos, 'Longitud', DataValidation::TYPE_DECIMAL, -79.5, -78.7, 'La longitud debe estar entre -79.5 y -78.7 (provincia Bolívar).');
        $this->rango($datos, 'Año de creación', DataValidation::TYPE_WHOLE, 1900, (int) date('Y'), 'Año de 4 dígitos, hasta el año actual.');
    }

    private function lista(Worksheet $h, string $columna, string $formula, string $error): void
    {
        $col = $this->columna($columna);
        $v = (new DataValidation())->setType(DataValidation::TYPE_LIST)->setAllowBlank(true)->setShowDropDown(true)
            ->setShowErrorMessage(true)->setErrorStyle(DataValidation::STYLE_STOP)
            ->setErrorTitle('Valor no válido')->setError($error)->setFormula1($formula);
        $h->setDataValidation("{$col}2:{$col}" . self::FILAS, $v);
    }

    private function rango(Worksheet $h, string $columna, string $tipo, float|int $min, float|int $max, string $error): void
    {
        $col = $this->columna($columna);
        $v = (new DataValidation())->setType($tipo)->setOperator(DataValidation::OPERATOR_BETWEEN)
            ->setFormula1((string) $min)->setFormula2((string) $max)->setAllowBlank(true)
            ->setShowErrorMessage(true)->setErrorTitle('Valor no válido')->setError($error);
        $h->setDataValidation("{$col}2:{$col}" . self::FILAS, $v);
    }

    private function encabezado(Worksheet $h, string $rango, string $color): void
    {
        $e = $h->getStyle($rango);
        $e->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
        $e->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB($color);
        $e->getAlignment()->setWrapText(true)->setVertical(Alignment::VERTICAL_CENTER);
    }

    private function columna(string $encabezado): string
    {
        return $this->letra(array_search($encabezado, array_column(self::COLUMNAS, 0)));
    }

    private function letra(int $indice): string
    {
        return Coordinate::stringFromColumnIndex($indice + 1);
    }
}
