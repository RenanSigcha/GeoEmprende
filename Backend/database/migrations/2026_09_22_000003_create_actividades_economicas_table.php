<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * CIIU Rev. 4.0 (INEC): Sección → División → Grupo → Clase.
     * id_padre enlaza cada nivel con el superior.
     */
    public function up(): void
    {
        Schema::create('actividades_economicas', function (Blueprint $table) {
            $table->id('id_actividad');
            $table->unsignedBigInteger('id_padre')->nullable();
            $table->string('codigo_ciiu', 10)->unique();
            $table->string('nombre', 255);
            $table->enum('nivel', ['seccion', 'division', 'grupo', 'clase']);
            $table->boolean('estado')->default(true);
            $table->foreign('id_padre')->references('id_actividad')->on('actividades_economicas')->restrictOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('actividades_economicas');
    }
};
