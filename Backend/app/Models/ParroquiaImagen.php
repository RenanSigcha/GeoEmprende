<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ParroquiaImagen extends Model
{
    protected $table      = 'parroquia_imagenes';
    protected $primaryKey = 'id_imagen';

    protected $fillable = ['ruta', 'descripcion', 'orden', 'id_parroquia'];

    public function parroquia()
    {
        return $this->belongsTo(Parroquia::class, 'id_parroquia', 'id_parroquia');
    }
}
