<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Indicadores de emprendimientos manufactureros</title>
<style>
    @page { margin: 2cm 1.8cm; }
    body { font-family: DejaVu Sans, sans-serif; font-size: 9.5pt; color: #1e293b; }
    h1 { font-size: 15pt; color: #1e3a8a; margin: 0 0 2pt; }
    h2 { font-size: 12pt; color: #1e3a8a; border-bottom: 1.5pt solid #1e3a8a; padding-bottom: 3pt; margin: 18pt 0 8pt; }
    h3 { font-size: 10pt; margin: 12pt 0 5pt; }
    .sub { color: #64748b; font-size: 8.5pt; margin: 0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 6pt; }
    th { background: #1e3a8a; color: #fff; text-align: left; padding: 4pt 5pt; font-size: 8.5pt; }
    td { padding: 3pt 5pt; border-bottom: 0.5pt solid #e2e8f0; }
    tr:nth-child(even) td { background: #f8fafc; }
    .num { text-align: right; width: 60pt; }
    .barra-celda { width: 140pt; }
    .barra { height: 7pt; background: #3b82f6; }
    .resumen td { border: none; padding: 0 4pt; }
    .tarjeta { border: 0.8pt solid #cbd5e1; padding: 6pt; text-align: center; }
    .tarjeta b { display: block; font-size: 16pt; color: #1e3a8a; }
    .tarjeta span { font-size: 8pt; color: #64748b; }
    .vacio { color: #64748b; font-style: italic; }
    .pie { position: fixed; bottom: -1.2cm; left: 0; right: 0; font-size: 7.5pt; color: #94a3b8; text-align: center; }
</style>
</head>
<body>

@php
    // Tabla de distribución con barra proporcional al mayor valor.
    $tabla = function (array $filas, string $columna) {
        $max = max(array_column($filas, 'total') ?: [0]) ?: 1;
        $html = '<table><tr><th>' . e($columna) . '</th><th class="num">Empr.</th><th class="num">%</th><th class="barra-celda"></th></tr>';
        foreach ($filas as $f) {
            $ancho = round($f['total'] * 100 / $max);
            $html .= '<tr><td>' . e($f['etiqueta']) . '</td><td class="num">' . $f['total'] . '</td><td class="num">'
                . number_format($f['porcentaje'], 1) . '%</td><td class="barra-celda"><div class="barra" style="width:' . $ancho . '%"></div></td></tr>';
        }
        return $html . '</table>';
    };
@endphp

<div class="pie">Grupo de investigación — Universidad Estatal de Bolívar · Generado el {{ $d['generado'] }}</div>

<h1>Indicadores de emprendimientos manufactureros</h1>
<p class="sub">
    Provincia Bolívar{{ $d['filtros']['canton'] ? ' — Cantón ' . $d['filtros']['canton'] : '' }}{{ $d['filtros']['parroquia'] ? ' — Parroquia ' . $d['filtros']['parroquia'] : '' }}
    · {{ $d['filtros']['incluir_inactivos'] ? 'Incluye emprendimientos inactivos' : 'Solo emprendimientos activos' }}
    · Generado el {{ $d['generado'] }}
</p>

<table class="resumen" style="margin-top: 12pt">
    <tr>
        <td><div class="tarjeta"><b>{{ $d['total'] }}</b><span>Emprendimientos</span></div></td>
        <td><div class="tarjeta"><b>{{ $d['sociales']['familiares']['total'] }}</b><span>Familiares</span></div></td>
        <td><div class="tarjeta"><b>{{ $d['sociales']['comunitarios']['total'] }}</b><span>Comunitarios</span></div></td>
    </tr>
</table>

{{-- ── Territoriales ─────────────────────────────────────────────── --}}
<h2>1. Indicadores territoriales</h2>

<h3>Número de emprendimientos por parroquia</h3>
<table>
    <tr><th>Cantón</th><th>Parroquia</th><th>Tipo</th><th class="num">Empr.</th><th class="num">%</th></tr>
    @foreach ($d['territoriales']['por_parroquia'] as $f)
        <tr><td>{{ $f['canton'] }}</td><td>{{ $f['parroquia'] }}</td><td>{{ $f['tipo'] }}</td>
            <td class="num">{{ $f['total'] }}</td><td class="num">{{ number_format($f['porcentaje'], 1) }}%</td></tr>
    @endforeach
</table>

<h3>Distribución urbana / rural</h3>
{!! $tabla($d['territoriales']['urbano_rural'], 'Zona') !!}

{{-- ── Económicos ────────────────────────────────────────────────── --}}
<h2>2. Indicadores económicos</h2>

<h3>Emprendimientos por tipo de negocio (división CIIU)</h3>
{!! $tabla(array_map(fn ($f) => [...$f, 'etiqueta' => ($f['codigo'] !== '—' ? $f['codigo'] . ' · ' : '') . $f['etiqueta']], $d['economicos']['por_ciiu']), 'Tipo de negocio') !!}

<h3>Emprendimientos por forma de organización</h3>
{!! $tabla($d['economicos']['por_forma_organizacion'], 'Forma de organización') !!}

<h3>Tipo de producción</h3>
{!! $tabla($d['economicos']['por_tipo_produccion'], 'Tipo de producción') !!}

<h3>Canal de comercialización</h3>
{!! $tabla($d['economicos']['por_canal'], 'Canal') !!}

{{-- ── Sociales ──────────────────────────────────────────────────── --}}
<h2>3. Indicadores sociales</h2>

<h3>Distribución por género del propietario</h3>
{!! $tabla($d['sociales']['genero'], 'Género') !!}

@foreach (['familiares' => 'Emprendimientos familiares', 'comunitarios' => 'Emprendimientos comunitarios'] as $clave => $titulo)
    <h3>{{ $titulo }}: {{ $d['sociales'][$clave]['total'] }} ({{ number_format($d['sociales'][$clave]['porcentaje'], 1) }}%)</h3>
    @if (count($d['sociales'][$clave]['lista']))
        <table>
            <tr><th>Emprendimiento</th><th>Parroquia</th><th>Cantón</th></tr>
            @foreach ($d['sociales'][$clave]['lista'] as $f)
                <tr><td>{{ $f['nombre'] }}</td><td>{{ $f['parroquia'] }}</td><td>{{ $f['canton'] }}</td></tr>
            @endforeach
        </table>
    @else
        <p class="vacio">No hay emprendimientos registrados de este tipo.</p>
    @endif
@endforeach

</body>
</html>
