<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pedido del grupo (documento «Cambios», 2026-11-25):
     *  - RIMPE junto a RUC en el emprendimiento.
     *  - Ajustes del sitio público editables desde el panel (foto del grupo).
     *  - Contador de visitas del sitio (una por visitante y día).
     *  - Calificación de 1 a 5 estrellas de cada emprendimiento (una por visitante).
     */
    public function up(): void
    {
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->boolean('tiene_rimpe')->default(false)->after('tiene_ruc');
        });

        Schema::create('ajustes_sitio', function (Blueprint $table) {
            $table->string('clave', 60)->primary();
            $table->text('valor')->nullable();
            $table->timestamps();
        });

        Schema::create('visitas', function (Blueprint $table) {
            $table->id('id_visita');
            $table->date('fecha');
            $table->string('visitante', 64);   // hash de la IP: no se guarda la IP
            $table->unique(['fecha', 'visitante']);
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('calificaciones', function (Blueprint $table) {
            $table->id('id_calificacion');
            $table->unsignedBigInteger('id_emprendimiento');
            $table->string('visitante', 64);   // hash de la IP
            $table->unsignedTinyInteger('estrellas');
            $table->foreign('id_emprendimiento')->references('id_emprendimiento')->on('emprendimientos')->cascadeOnDelete();
            $table->unique(['id_emprendimiento', 'visitante']);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calificaciones');
        Schema::dropIfExists('visitas');
        Schema::dropIfExists('ajustes_sitio');
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->dropColumn('tiene_rimpe');
        });
    }
};
