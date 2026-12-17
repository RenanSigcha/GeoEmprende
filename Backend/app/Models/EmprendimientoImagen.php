<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Foto de un emprendimiento: del lugar (id_producto vacío) o de uno de sus productos. */
class EmprendimientoImagen extends Model
{
    protected $table      = 'emprendimiento_imagenes';
    protected $primaryKey = 'id_imagen';

    protected $fillable = ['ruta', 'descripcion', 'orden', 'id_emprendimiento', 'id_producto'];

    public function emprendimiento()
    {
        return $this->belongsTo(Emprendimiento::class, 'id_emprendimiento', 'id_emprendimiento');
    }

    public function producto()
    {
        return $this->belongsTo(Producto::class, 'id_producto', 'id_producto');
    }
}
