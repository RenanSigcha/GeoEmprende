<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * 1) Cada foto del emprendimiento puede ser del lugar (id_producto vacío) o de uno de sus productos.
     * 2) Integrantes del proyecto: lista guardada como JSON en ajustes_sitio (clave «integrantes»), editable desde el panel.
     */
    public function up(): void
    {
        Schema::table('emprendimiento_imagenes', function (Blueprint $table) {
            $table->unsignedBigInteger('id_producto')->nullable()->after('id_emprendimiento');
            $table->string('descripcion', 150)->nullable()->after('ruta');
            $table->foreign('id_producto')->references('id_producto')->on('productos')->nullOnDelete();
        });

        $fcae = 'Ciencias Administrativas, Gestión Empresarial e Informática';
        $integrantes = [
            ['Directora', 'Carmita Galudth Borja Borja', $fcae, 'Emprendimiento e Innovación Social', null, true],
            ['Investigadora subrogante', 'Mónica Elizabeth Bonilla Manobanda', $fcae, 'Software', null, true],
            ['Investigador UEB', 'Rene Mesías Villacrés Borja', $fcae, 'Administración de Empresas - Presencial', null, false],
            ['Investigadora UEB', 'Gina Jaqueline Alarcón Quinatoa', $fcae, 'Administración de Empresas - En línea', null, false],
            ['Investigadora UEB', 'Gabriela de Los Ángeles Guerra Maiguashca', $fcae, 'Emprendimiento e Innovación Social', null, false],
            ['Colaborador UEB', 'Henry Vallejo', $fcae, 'Software', null, false],
            ['Pasante / Estudiante UEB', 'Sánchez Quinatoa Jefferson Santiago', $fcae, 'Software', null, false],
            ['Pasante / Estudiante UEB', 'Sigcha Punina Renan Marcial', $fcae, 'Software', null, false],
            ['Pasante / Estudiante UEB', 'Pablo Enrique Anchundia Leon', $fcae, 'Emprendimiento e Innovación Social', null, false],
            ['Pasante / Estudiante UEB', 'Nelly Marianela Chora Culqui', $fcae, 'Administración de Empresas - En línea', null, false],
            ['Investigadora externa', 'Daisy Corina Borja Borja', null, null, 'Dataliticaec', false],
            ['Investigadora externa', 'Ibarra Echeverria Elsa Aidé', null, null, 'Fundación Promoción Humana', false],
        ];

        $campos = ['rol', 'nombre', 'facultad', 'carrera', 'institucion', 'destacado'];
        DB::table('ajustes_sitio')->updateOrInsert(['clave' => 'integrantes'], [
            'valor'      => json_encode(array_map(fn ($x) => array_combine($campos, $x), $integrantes), JSON_UNESCAPED_UNICODE),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        DB::table('ajustes_sitio')->where('clave', 'integrantes')->delete();

        Schema::table('emprendimiento_imagenes', function (Blueprint $table) {
            $table->dropForeign(['id_producto']);
            $table->dropColumn(['id_producto', 'descripcion']);
        });
    }
};
