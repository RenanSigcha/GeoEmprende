<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Datos personales (LOPDP): solo se exponen en rutas de administración.
     */
    public function up(): void
    {
        Schema::create('propietarios', function (Blueprint $table) {
            $table->id('id_propietario');
            $table->string('nombres', 100);
            $table->string('apellidos', 100);
            $table->enum('genero', ['masculino', 'femenino', 'otro'])->nullable();
            $table->string('identificacion', 13)->nullable()->unique();
            $table->string('celular', 15)->nullable();
            $table->string('correo', 150)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('propietarios');
    }
};
