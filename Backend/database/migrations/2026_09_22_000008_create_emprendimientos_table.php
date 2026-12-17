<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Propietario, actividad y tipo de negocio son opcionales para poder
     * registrar un emprendimiento con datos de campo incompletos.
     * Las FK son restrictivas: borrar un catálogo en uso no elimina emprendimientos.
     */
    public function up(): void
    {
        Schema::create('emprendimientos', function (Blueprint $table) {
            $table->id('id_emprendimiento');
            $table->unsignedBigInteger('id_usuario')->nullable();   // administrador que lo registró
            $table->unsignedBigInteger('id_propietario')->nullable();
            $table->unsignedBigInteger('id_parroquia');
            $table->unsignedBigInteger('id_actividad')->nullable();
            $table->unsignedBigInteger('id_tipo_negocio')->nullable();
            $table->string('nombre_emprendimiento', 150);
            $table->text('descripcion')->nullable();
            $table->date('fecha_inicio')->nullable();
            $table->enum('personeria_juridica', ['natural', 'juridica'])->nullable();
            $table->boolean('es_formal')->default(false);
            $table->boolean('tiene_ruc')->default(false);
            $table->unsignedSmallInteger('num_trabajadores')->nullable();
            $table->string('celular', 15)->nullable();
            $table->string('direccion', 255)->nullable();
            $table->boolean('estado')->default(true);

            $table->foreign('id_usuario')->references('id')->on('users')->nullOnDelete();
            $table->foreign('id_propietario')->references('id_propietario')->on('propietarios')->restrictOnDelete();
            $table->foreign('id_parroquia')->references('id_parroquia')->on('parroquias')->restrictOnDelete();
            $table->foreign('id_actividad')->references('id_actividad')->on('actividades_economicas')->restrictOnDelete();
            $table->foreign('id_tipo_negocio')->references('id_tipo_negocio')->on('tipos_negocio')->restrictOnDelete();

            $table->timestamp('fecha_registro')->nullable();
            $table->timestamp('fecha_actualizacion')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emprendimientos');
    }
};
