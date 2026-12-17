<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 2026-11-27: el grupo de investigación decidió no recoger más estos datos.
 *  - Emprendimiento: personería jurídica, es formal, RUC, RIMPE y nº de trabajadores.
 *  - Propietario: cédula/RUC, celular y correo (solo quedan nombres, apellidos y género).
 * El celular del emprendimiento (contacto del geoportal) se mantiene.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->dropColumn(['personeria_juridica', 'es_formal', 'tiene_ruc', 'tiene_rimpe', 'num_trabajadores']);
        });

        Schema::table('propietarios', function (Blueprint $table) {
            $table->dropUnique(['identificacion']);
            $table->dropColumn(['identificacion', 'celular', 'correo']);
        });
    }

    public function down(): void
    {
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->enum('personeria_juridica', ['natural', 'juridica'])->nullable();
            $table->boolean('es_formal')->default(false);
            $table->boolean('tiene_ruc')->default(false);
            $table->boolean('tiene_rimpe')->default(false);
            $table->unsignedSmallInteger('num_trabajadores')->nullable();
        });

        Schema::table('propietarios', function (Blueprint $table) {
            $table->string('identificacion', 13)->nullable()->unique();
            $table->string('celular', 15)->nullable();
            $table->string('correo', 150)->nullable();
        });
    }
};
