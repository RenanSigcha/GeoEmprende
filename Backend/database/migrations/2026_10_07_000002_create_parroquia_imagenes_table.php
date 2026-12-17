<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Fotos de cada parroquia para el collage del sitio público. */
    public function up(): void
    {
        Schema::create('parroquia_imagenes', function (Blueprint $table) {
            $table->id('id_imagen');
            $table->unsignedBigInteger('id_parroquia');
            $table->string('ruta', 255);
            $table->string('descripcion', 150)->nullable();
            $table->integer('orden')->default(0);
            $table->foreign('id_parroquia')->references('id_parroquia')->on('parroquias')->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('parroquia_imagenes');
    }
};
