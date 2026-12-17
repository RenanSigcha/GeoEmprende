<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('anuncio_imagenes', function (Blueprint $table) {
            $table->id('id_anuncio_imagen');
            $table->string('ruta', 255);
            $table->unsignedBigInteger('id_anuncio');
            $table->foreign('id_anuncio')->references('id_anuncio')->on('anuncios')->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('anuncio_imagenes');
    }
};
