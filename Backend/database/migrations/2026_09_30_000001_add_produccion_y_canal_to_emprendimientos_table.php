<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Datos que el grupo pide mostrar en el punto del geoportal.
     * Se guardan como texto (no enum) para poder cambiar las opciones
     * en Emprendimiento::TIPOS_PRODUCCION / CANALES_COMERCIALIZACION sin migrar.
     */
    public function up(): void
    {
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->string('tipo_produccion', 30)->nullable()->after('id_tipo_negocio');
            $table->string('canal_comercializacion', 40)->nullable()->after('tipo_produccion');
        });
    }

    public function down(): void
    {
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->dropColumn(['tipo_produccion', 'canal_comercializacion']);
        });
    }
};
