<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('parroquias', function (Blueprint $table) {
            $table->id('id_parroquia');
            $table->unsignedBigInteger('id_canton');
            $table->string('nombre', 100);
            $table->enum('tipo', ['urbana', 'rural']);
            $table->foreign('id_canton')->references('id_canton')->on('cantones')->restrictOnDelete();
            $table->unique(['id_canton', 'nombre']);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('parroquias');
    }
};
