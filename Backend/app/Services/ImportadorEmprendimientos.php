<?php

namespace App\Services;

use App\Models\ActividadEconomica;
use App\Models\Canton;
use App\Models\Emprendimiento;
use App\Models\Parroquia;
use App\Models\Producto;
use App\Models\Propietario;
use App\Models\Ubicacion;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\IOFactory;

/**
 * Carga masiva de emprendimientos desde la matriz Excel.
 *
 * Flujo: leer() convierte el archivo en filas "crudas" (texto tal cual),
 * validar() las revisa contra los catálogos sin escribir nada, e importar()
 * vuelve a validar y crea solo las filas sin errores, en una transacción.
 * Los emprendimientos se crean INACTIVOS para revisarlos antes de publicarlos.
 */
class ImportadorEmprendimientos
{
    public const MAX_FILAS = 1000;

    /** Límites de la provincia Bolívar para detectar coordenadas mal escritas. */
    private const LAT = [-2.3, -1.0];
    private const LON = [-79.5, -78.7];

    /** Distancia (en grados, ~20 m) para avisar de un punto ya registrado. */
    private const CERCANIA = 0.0002;

    /** Encabezado normalizado de la matriz → clave interna. */
    private const COLUMNAS = [
        'canton'                     => 'canton',
        'parroquia'                  => 'parroquia',
        'nombre del emprendimiento'  => 'nombre',
        'latitud'                    => 'latitud',
        'longitud'                   => 'longitud',
        'punto de referencia'        => 'referencia',
        'direccion'                  => 'direccion',
        'descripcion'                => 'descripcion',
        'productos'                  => 'productos',
        'tipo de negocio (ciiu)'     => 'ciiu',
        'forma de organizacion'      => 'forma_organizacion',
        // Matrices anteriores al 2026-10-07: «Tipo de negocio» era la forma de organización.
        'actividad ciiu'             => 'ciiu',
        'tipo de negocio'            => 'forma_organizacion',
        'tipo de produccion'         => 'tipo_produccion',
        'canal de comercializacion'  => 'canal',
        'ano de creacion'            => 'anio',
        'celular del emprendimiento' => 'celular',
        'propietario: nombres'       => 'prop_nombres',
        'propietario: apellidos'     => 'prop_apellidos',
        'propietario: genero'        => 'prop_genero',
    ];

    /** Columnas de matrices viejas que el sistema ya no guarda (desde 2026-11-27): se ignoran sin aviso. */
    private const COLUMNAS_RETIRADAS = [
        'personeria juridica', 'es formal', 'tiene ruc', 'tiene rimpe', 'no trabajadores',
        'propietario: cedula o ruc', 'propietario: celular', 'propietario: correo',
    ];

    public const OBLIGATORIAS = ['canton', 'parroquia', 'nombre', 'latitud', 'longitud'];

    private ?array $catalogos = null;

    // ── Lectura ─────────────────────────────────────────────────────────────

    /**
     * @return array{filas: array, columnas_desconocidas: string[]}
     * @throws \InvalidArgumentException si el archivo no tiene el formato de la matriz
     */
    public function leer(string $ruta): array
    {
        $libro = IOFactory::load($ruta);
        $hoja  = $libro->getSheetByName('Emprendimientos') ?? $libro->getSheet(0);
        $datos = $hoja->toArray(null, true, false, false);
        $libro->disconnectWorksheets();   // libera la memoria del libro

        $encabezado = array_shift($datos) ?? [];
        $mapa = [];
        $desconocidas = [];
        foreach ($encabezado as $i => $titulo) {
            $clave = self::COLUMNAS[$this->normalizar(str_replace('*', '', (string) $titulo))] ?? null;
            if ($clave) {
                $mapa[$i] = $clave;
            } elseif (trim((string) $titulo) !== '' && ! in_array($this->normalizar(str_replace('*', '', (string) $titulo)), ['no', 'n', 'observaciones', ...self::COLUMNAS_RETIRADAS])) {
                $desconocidas[] = trim((string) $titulo);
            }
        }

        $faltan = array_diff(self::OBLIGATORIAS, $mapa);
        if ($faltan) {
            throw new \InvalidArgumentException(
                'El archivo no tiene el formato de la matriz: faltan las columnas obligatorias. '
                . 'Descargue la plantilla desde el sistema y copie los datos en ella.'
            );
        }

        $filas = [];
        foreach ($datos as $i => $fila) {
            $crudo = [];
            foreach ($mapa as $col => $clave) {
                $valor = $fila[$col] ?? null;
                $crudo[$clave] = is_string($valor) ? trim($valor) : $valor;
            }
            if (collect($crudo)->filter(fn ($v) => $v !== null && $v !== '')->isEmpty()) {
                continue;   // fila vacía
            }
            $filas[] = ['fila' => $i + 2, 'crudo' => $crudo];
        }

        if (count($filas) > self::MAX_FILAS) {
            throw new \InvalidArgumentException('El archivo tiene más de ' . self::MAX_FILAS . ' filas. Divídalo en varios archivos.');
        }

        return ['filas' => $filas, 'columnas_desconocidas' => $desconocidas];
    }

    // ── Validación ──────────────────────────────────────────────────────────

    /**
     * Revisa cada fila contra los catálogos. No escribe nada en la base.
     *
     * @param  array  $filas  [{fila, crudo}]
     * @return array [{fila, crudo, datos, errores[], avisos[], estado}]
     */
    public function validar(array $filas): array
    {
        $vistas = [];   // nombre+parroquia dentro del mismo archivo

        return array_map(function ($f) use (&$vistas) {
            $r = $this->validarFila($f['crudo']);

            if (! $r['errores'] && isset($r['datos']['id_parroquia'])) {
                $clave = $r['datos']['id_parroquia'] . '|' . $this->normalizar($r['datos']['nombre_emprendimiento']);
                if (isset($vistas[$clave])) {
                    $r['errores'][] = "Está repetido en el archivo (igual que el Nº " . ($vistas[$clave] - 1) . ").";
                } else {
                    $vistas[$clave] = $f['fila'];
                }
            }

            return [
                'fila'    => $f['fila'],
                'crudo'   => $f['crudo'],
                'datos'   => $r['datos'],
                'errores' => $r['errores'],
                'avisos'  => $r['avisos'],
                'estado'  => $r['errores'] ? 'error' : ($r['avisos'] ? 'aviso' : 'ok'),
            ];
        }, $filas);
    }

    private function validarFila(array $c): array
    {
        $cat = $this->catalogos();
        $errores = [];
        $avisos = [];
        $d = [];

        // Ubicación administrativa
        $canton = null;
        if ($this->vacio($c['canton'] ?? null)) {
            $errores[] = 'Falta el cantón.';
        } elseif (! $canton = $cat['cantones'][$this->normalizar($c['canton'])] ?? null) {
            $errores[] = "El cantón «{$c['canton']}» no existe.";
        }

        if ($this->vacio($c['parroquia'] ?? null)) {
            $errores[] = 'Falta la parroquia.';
        } elseif ($canton) {
            $parroquia = $cat['parroquias']->first(fn ($p) => $p->id_canton === $canton->id_canton
                && $this->normalizar($p->nombre) === $this->normalizar($c['parroquia']));
            $parroquia
                ? $d['id_parroquia'] = $parroquia->id_parroquia
                : $errores[] = "La parroquia «{$c['parroquia']}» no pertenece al cantón {$canton->nombre}.";
        }

        // Nombre
        $nombre = trim((string) ($c['nombre'] ?? ''));
        if ($nombre === '') {
            $errores[] = 'Falta el nombre del emprendimiento.';
        } elseif (mb_strlen($nombre) > 150) {
            $errores[] = 'El nombre tiene más de 150 caracteres.';
        }
        $d['nombre_emprendimiento'] = $nombre;

        // Coordenadas
        foreach (['latitud' => self::LAT, 'longitud' => self::LON] as $campo => [$min, $max]) {
            $valor = $this->numero($c[$campo] ?? null);
            if ($valor === null) {
                $errores[] = $this->vacio($c[$campo] ?? null) ? "Falta la {$campo}." : "La {$campo} «{$c[$campo]}» no es un número.";
            } elseif ($valor < $min || $valor > $max) {
                $errores[] = "La {$campo} {$valor} está fuera de la provincia Bolívar (entre {$min} y {$max}).";
            } else {
                $d[$campo] = $valor;
            }
        }

        // Duplicados en la base
        if (isset($d['id_parroquia']) && $nombre !== '') {
            $existe = Emprendimiento::where('id_parroquia', $d['id_parroquia'])
                ->get(['id_emprendimiento', 'nombre_emprendimiento'])
                ->first(fn ($e) => $this->normalizar($e->nombre_emprendimiento) === $this->normalizar($nombre));
            if ($existe) {
                $errores[] = "Ya existe un emprendimiento con este nombre en la parroquia (ID {$existe->id_emprendimiento}).";
            }
        }
        if (isset($d['latitud'], $d['longitud'])) {
            $cerca = Ubicacion::with('emprendimiento:id_emprendimiento,nombre_emprendimiento')
                ->whereBetween('latitud', [$d['latitud'] - self::CERCANIA, $d['latitud'] + self::CERCANIA])
                ->whereBetween('longitud', [$d['longitud'] - self::CERCANIA, $d['longitud'] + self::CERCANIA])
                ->first();
            if ($cerca) {
                $avisos[] = "Hay un punto registrado a menos de 20 m: «{$cerca->emprendimiento?->nombre_emprendimiento}». Verifique que no sea el mismo.";
            }
        }

        // Textos opcionales
        foreach (['referencia' => 255, 'direccion' => 255] as $campo => $max) {
            $valor = trim((string) ($c[$campo] ?? ''));
            if (mb_strlen($valor) > $max) {
                $avisos[] = ucfirst($campo) . " recortada a {$max} caracteres.";
                $valor = mb_substr($valor, 0, $max);
            }
            $d[$campo] = $valor ?: null;
        }
        $d['descripcion'] = trim((string) ($c['descripcion'] ?? '')) ?: null;
        $d['productos'] = collect(preg_split('/[,;]/', (string) ($c['productos'] ?? '')))
            ->map(fn ($p) => mb_substr(trim($p, " .\t\n"), 0, 150))->filter()->unique(fn ($p) => $this->normalizar($p))->values()->all();

        // Clasificación
        if (! $this->vacio($c['ciiu'] ?? null)) {
            preg_match('/^\s*C?\s*(\d{2,4})/i', (string) $c['ciiu'], $m);
            $act = $m ? $cat['ciiu'][('C' . $m[1])] ?? null : null;
            $act ? $d['id_actividad'] = $act->id_actividad : $avisos[] = "El tipo de negocio (CIIU) «{$c['ciiu']}» no está en el catálogo: quedará sin clasificar.";
        }
        $d += $this->deLista($c, 'forma_organizacion', Emprendimiento::FORMAS_ORGANIZACION, 'forma_organizacion', 'La forma de organización', $avisos);
        $d += $this->deLista($c, 'tipo_produccion', Emprendimiento::TIPOS_PRODUCCION, 'tipo_produccion', 'El tipo de producción', $avisos);
        $d += $this->deLista($c, 'canal', Emprendimiento::CANALES_COMERCIALIZACION, 'canal_comercializacion', 'El canal', $avisos);

        // Datos generales
        if (! $this->vacio($c['anio'] ?? null)) {
            $anio = (int) $this->numero($c['anio']);
            ($anio >= 1900 && $anio <= (int) date('Y'))
                ? $d['fecha_inicio'] = "{$anio}-01-01"
                : $avisos[] = "El año de creación «{$c['anio']}» no es válido: se deja vacío.";
        }
        $d['celular'] = $this->celular($c['celular'] ?? null, 'Celular del emprendimiento', $avisos);

        // Propietario
        $d['propietario'] = $this->propietario($c, $avisos);

        return ['datos' => $d, 'errores' => $errores, 'avisos' => $avisos];
    }

    private function propietario(array $c, array &$avisos): ?array
    {
        $nombres = trim((string) ($c['prop_nombres'] ?? ''));
        $apellidos = trim((string) ($c['prop_apellidos'] ?? ''));

        if ($nombres === '' && $apellidos === '') {
            return null;
        }
        if ($nombres === '' || $apellidos === '') {
            $avisos[] = 'El propietario necesita nombres y apellidos: no se registra.';

            return null;
        }

        $genero = $this->normalizar($c['prop_genero'] ?? '');
        $genero = ['masculino' => 'masculino', 'hombre' => 'masculino', 'm' => 'masculino',
            'femenino' => 'femenino', 'mujer' => 'femenino', 'f' => 'femenino', 'otro' => 'otro'][$genero] ?? null;
        if (! $genero && ! $this->vacio($c['prop_genero'] ?? null)) {
            $avisos[] = "El género «{$c['prop_genero']}» no es válido: se deja vacío.";
        }

        // Sin cédula, el mismo propietario se reconoce por nombres + apellidos.
        $clave = $this->clavePersona($nombres, $apellidos);
        $existente = Propietario::all(['id_propietario', 'nombres', 'apellidos'])
            ->first(fn ($p) => $this->clavePersona($p->nombres, $p->apellidos) === $clave);
        if ($existente) {
            $avisos[] = "El propietario {$existente->nombres} {$existente->apellidos} ya existe: se usará ese registro.";
        }

        return [
            'id_propietario' => $existente?->id_propietario,
            'clave'          => $clave,
            'nombres'        => mb_substr($nombres, 0, 100),
            'apellidos'      => mb_substr($apellidos, 0, 100),
            'genero'         => $genero,
        ];
    }

    private function clavePersona(?string $nombres, ?string $apellidos): string
    {
        return preg_replace('/\s+/', ' ', trim($this->normalizar($nombres . ' ' . $apellidos)));
    }

    // ── Importación ─────────────────────────────────────────────────────────

    /**
     * Valida de nuevo y crea las filas sin errores (todo o nada).
     *
     * @return array{creados: array, omitidas: array}
     */
    public function importar(array $filas, int $idUsuario): array
    {
        $validadas = $this->validar($filas);
        $validas = array_filter($validadas, fn ($f) => ! $f['errores']);
        // Filas que el usuario marcó como «Activo» en la vista previa: se publican de una vez.
        $activas = array_flip(array_column(array_filter($filas, fn ($f) => ! empty($f['activo'])), 'fila'));

        $creados = DB::transaction(function () use ($validas, $idUsuario, $activas) {
            $productos = Producto::all()->keyBy(fn ($p) => $this->normalizar($p->nombre));
            $nuevosPropietarios = [];   // nombres+apellidos → id, por si se repite en el mismo archivo
            $creados = [];

            foreach ($validas as $f) {
                $d = $f['datos'];

                $idPropietario = null;
                if ($p = $d['propietario']) {
                    $idPropietario = $p['id_propietario'] ?? $nuevosPropietarios[$p['clave']] ?? null;
                    if (! $idPropietario) {
                        $idPropietario = Propietario::create(collect($p)->only(['nombres', 'apellidos', 'genero'])->all())->id_propietario;
                        $nuevosPropietarios[$p['clave']] = $idPropietario;
                    }
                }

                $emp = Emprendimiento::create([
                    ...collect($d)->only([
                        'id_parroquia', 'nombre_emprendimiento', 'descripcion', 'direccion', 'id_actividad',
                        'forma_organizacion', 'tipo_produccion', 'canal_comercializacion', 'fecha_inicio', 'celular',
                    ])->all(),
                    'id_propietario' => $idPropietario,
                    'id_usuario'     => $idUsuario,
                    'estado'         => isset($activas[$f['fila']]),   // inactivo salvo que se marque «Activo»
                ]);

                $emp->ubicaciones()->create([
                    'latitud' => $d['latitud'], 'longitud' => $d['longitud'],
                    'referencia' => $d['referencia'], 'direccion' => $d['direccion'],
                ]);

                foreach ($d['productos'] as $i => $nombre) {
                    $clave = $this->normalizar($nombre);
                    $productos[$clave] ??= Producto::create(['nombre' => $nombre, 'estado' => true]);
                    $emp->productos()->attach($productos[$clave]->id_producto, ['es_principal' => $i === 0]);
                }

                $creados[] = ['fila' => $f['fila'], 'id_emprendimiento' => $emp->id_emprendimiento,
                    'nombre' => $emp->nombre_emprendimiento, 'activo' => $emp->estado];
            }

            return $creados;
        });

        $omitidas = array_values(array_map(fn ($f) => ['fila' => $f['fila'], 'errores' => $f['errores']],
            array_filter($validadas, fn ($f) => $f['errores'])));

        return ['creados' => $creados, 'omitidas' => $omitidas];
    }

    // ── Auxiliares ──────────────────────────────────────────────────────────

    private function catalogos(): array
    {
        return $this->catalogos ??= [
            'cantones'   => Canton::all()->keyBy(fn ($c) => $this->normalizar($c->nombre)),
            'parroquias' => Parroquia::all(),
            'ciiu'       => ActividadEconomica::all()->keyBy('codigo_ciiu'),
        ];
    }

    /** Busca el valor en una lista cerrada; devuelve el valor oficial (o la clave si la lista es asociativa). */
    private function deLista(array $c, string $clave, array $lista, string $campo, string $etiqueta, array &$avisos): array
    {
        if ($this->vacio($c[$clave] ?? null)) {
            return [];
        }
        foreach ($lista as $k => $v) {
            if ($this->normalizar($v) === $this->normalizar($c[$clave])) {
                return [$campo => is_string($k) ? $k : $v];
            }
        }
        $avisos[] = "{$etiqueta} «{$c[$clave]}» no es una opción válida: se deja vacío.";

        return [];
    }

    private function celular(mixed $valor, string $etiqueta, array &$avisos): ?string
    {
        $digitos = preg_replace('/\D/', '', (string) $valor);
        if ($digitos === '') {
            return null;
        }
        if (strlen($digitos) === 9 && $digitos[0] === '9') {
            $digitos = '0' . $digitos;   // Excel quitó el 0 inicial
            $avisos[] = "{$etiqueta}: se agregó el 0 inicial.";
        }
        if (strlen($digitos) > 15) {
            $avisos[] = "{$etiqueta} «{$valor}» es demasiado largo: no se guarda.";

            return null;
        }

        return $digitos;
    }

    /** Número desde texto o celda (acepta coma decimal: -1,4046). */
    private function numero(mixed $valor): ?float
    {
        if (is_int($valor) || is_float($valor)) {
            return (float) $valor;
        }
        $texto = str_replace([' ', ','], ['', '.'], trim((string) $valor));

        return is_numeric($texto) ? (float) $texto : null;
    }

    private function vacio(mixed $valor): bool
    {
        return $valor === null || trim((string) $valor) === '';
    }

    /** Minúsculas, sin tildes ni espacios extra: «San Simón » = «san simon». */
    public function normalizar(mixed $texto): string
    {
        $texto = mb_strtolower(trim(preg_replace('/\s+/u', ' ', (string) $texto)));

        return strtr($texto, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n', 'º' => 'o', '°' => 'o']);
    }
}
