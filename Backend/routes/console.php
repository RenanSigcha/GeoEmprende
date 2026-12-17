<?php

use App\Services\Respaldos;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
 * Respaldo (base de datos + fotos). Igual que el respaldo nocturno del servidor .27:
 *   php artisan respaldo:crear              → hace uno ya (manual)
 *   php artisan respaldo:crear --automatico → solo si pasaron RESPALDO_DIAS días (15) desde el último automático
 */
Artisan::command('respaldo:crear {--automatico : Solo si ya toca (cada RESPALDO_DIAS días)}', function () {
    $automatico = (bool) $this->option('automatico');
    if ($automatico && ! Respaldos::tocaAutomatico()) {
        $this->info('Todavía no toca. Próximo respaldo automático: ' . Respaldos::proximoAutomatico());

        return 0;
    }
    try {
        $r = Respaldos::crear($automatico ? 'automatico' : 'manual');
        $this->info("Respaldo creado: {$r['nombre']} (" . round($r['bytes'] / 1048576, 1) . " MB, {$r['fotos']} archivos)");

        return 0;
    } catch (RuntimeException $e) {
        $this->error($e->getMessage());

        return 1;
    }
})->purpose('Copia de seguridad de la base de datos y las fotos');

// Se revisa cada hora; solo respalda cuando pasaron 15 días desde el último automático.
// (Si la PC/servidor estaba apagado ese día, lo hace apenas se encienda.)
Schedule::command('respaldo:crear --automatico')->hourly()->withoutOverlapping();
