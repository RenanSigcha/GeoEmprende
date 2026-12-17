<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comentarios', function (Blueprint $table) {
            $table->id('id_comentario');
            $table->string('autor_nombre', 100);
            $table->text('contenido');
            $table->unsignedBigInteger('id_anuncio');
            $table->unsignedBigInteger('id_comentario_padre')->nullable();
            $table->foreign('id_anuncio')->references('id_anuncio')->on('anuncios')->onDelete('cascade');
            $table->foreign('id_comentario_padre')->references('id_comentario')->on('comentarios')->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comentarios');
    }
};
