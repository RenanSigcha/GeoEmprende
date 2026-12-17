<?php

namespace Tests\Feature;

use App\Models\Parroquia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ParroquiaImagenTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    /** PNG de 1×1 (no hace falta la extensión GD). */
    private function foto(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('foto.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
    }

    public function test_el_admin_sube_y_borra_fotos_y_el_publico_las_ve_en_el_collage(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::first());
        $salinas = Parroquia::where('nombre', 'Salinas')->sole();

        $id = $this->post("/api/admin/parroquias/{$salinas->id_parroquia}/imagenes",
            ['imagen' => $this->foto(), 'descripcion' => 'Plaza central'])
            ->assertCreated()->json('id_imagen');

        $ruta = $salinas->imagenes()->sole()->ruta;
        Storage::disk('public')->assertExists($ruta);

        $this->getJson('/api/parroquias/imagenes')->assertOk()
            ->assertJsonPath('0.descripcion', 'Plaza central')
            ->assertJsonPath('0.parroquia.nombre', 'Salinas')
            ->assertJsonPath('0.parroquia.canton.nombre', 'Guaranda');

        $this->deleteJson("/api/admin/parroquias/{$salinas->id_parroquia}/imagenes/{$id}")->assertOk();
        Storage::disk('public')->assertMissing($ruta);
        $this->getJson('/api/parroquias/imagenes')->assertJsonCount(0);
    }

    public function test_no_se_borra_una_foto_desde_otra_parroquia(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::first());
        [$a, $b] = Parroquia::take(2)->get();

        $id = $this->post("/api/admin/parroquias/{$a->id_parroquia}/imagenes", ['imagen' => $this->foto()])->json('id_imagen');

        $this->deleteJson("/api/admin/parroquias/{$b->id_parroquia}/imagenes/{$id}")->assertNotFound();
    }

    public function test_un_visitante_no_puede_subir_fotos(): void
    {
        $p = Parroquia::first();

        $this->postJson("/api/admin/parroquias/{$p->id_parroquia}/imagenes", ['imagen' => $this->foto()])->assertUnauthorized();
    }
}
