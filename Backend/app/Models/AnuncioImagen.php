<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnuncioImagen extends Model
{
    protected $table      = 'anuncio_imagenes';
    protected $primaryKey = 'id_anuncio_imagen';

    protected $fillable = ['ruta', 'id_anuncio'];

    public function anuncio()
    {
        return $this->belongsTo(Anuncio::class, 'id_anuncio', 'id_anuncio');
    }
}
