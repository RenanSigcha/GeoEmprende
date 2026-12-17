<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('emprendimiento_imagenes', function (Blueprint $table) {
            $table->id('id_imagen');
            $table->string('ruta', 255);
            $table->integer('orden')->default(0);
            $table->unsignedBigInteger('id_emprendimiento');
            $table->foreign('id_emprendimiento')->references('id_emprendimiento')->on('emprendimientos')->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emprendimiento_imagenes');
    }
};
