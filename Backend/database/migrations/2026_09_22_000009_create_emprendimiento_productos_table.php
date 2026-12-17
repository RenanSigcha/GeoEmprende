<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('emprendimiento_productos', function (Blueprint $table) {
            $table->unsignedBigInteger('id_emprendimiento');
            $table->unsignedBigInteger('id_producto');
            $table->boolean('es_principal')->default(false);
            $table->primary(['id_emprendimiento', 'id_producto']);
            $table->foreign('id_emprendimiento')->references('id_emprendimiento')->on('emprendimientos')->cascadeOnDelete();
            $table->foreign('id_producto')->references('id_producto')->on('productos')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emprendimiento_productos');
    }
};
