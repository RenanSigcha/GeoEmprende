<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('anuncio_likes', function (Blueprint $table) {
            $table->id('id_like');
            $table->string('ip_address', 45);
            $table->unsignedBigInteger('id_anuncio');
            $table->foreign('id_anuncio')->references('id_anuncio')->on('anuncios')->onDelete('cascade');
            $table->unique(['id_anuncio', 'ip_address']);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('anuncio_likes');
    }
};
