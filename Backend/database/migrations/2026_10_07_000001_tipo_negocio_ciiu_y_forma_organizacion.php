<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pedido del grupo (2026-09-30): el «tipo de negocio» es la actividad CIIU
     * (emprendimientos.id_actividad). El catálogo anterior (Familiar, Individual,
     * Comunitario…) pasa a ser el campo de texto «forma de organización», que usan
     * los indicadores de emprendimientos familiares y comunitarios.
     */
    public function up(): void
    {
        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->string('forma_organizacion', 30)->nullable();
        });

        // Conserva lo que ya estaba registrado.
        DB::table('emprendimientos')->whereNotNull('id_tipo_negocio')->update([
            'forma_organizacion' => DB::raw('(select nombre from tipos_negocio t where t.id_tipo_negocio = emprendimientos.id_tipo_negocio)'),
        ]);

        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->dropForeign(['id_tipo_negocio']);
            $table->dropColumn('id_tipo_negocio');
        });

        Schema::dropIfExists('tipos_negocio');
    }

    public function down(): void
    {
        Schema::create('tipos_negocio', function (Blueprint $table) {
            $table->id('id_tipo_negocio');
            $table->string('nombre', 100)->unique();
            $table->string('descripcion', 255)->nullable();
            $table->timestamps();
        });

        DB::table('emprendimientos')->whereNotNull('forma_organizacion')->distinct()->pluck('forma_organizacion')
            ->each(fn ($nombre) => DB::table('tipos_negocio')->insert(['nombre' => $nombre]));

        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->unsignedBigInteger('id_tipo_negocio')->nullable();
            $table->foreign('id_tipo_negocio')->references('id_tipo_negocio')->on('tipos_negocio')->restrictOnDelete();
        });

        DB::table('emprendimientos')->whereNotNull('forma_organizacion')->update([
            'id_tipo_negocio' => DB::raw('(select id_tipo_negocio from tipos_negocio t where t.nombre = emprendimientos.forma_organizacion)'),
        ]);

        Schema::table('emprendimientos', function (Blueprint $table) {
            $table->dropColumn('forma_organizacion');
        });
    }
};
