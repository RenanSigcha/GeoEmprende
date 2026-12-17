<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnuncioLike extends Model
{
    protected $table      = 'anuncio_likes';
    protected $primaryKey = 'id_like';

    protected $fillable = ['ip_address', 'id_anuncio'];

    public function anuncio()
    {
        return $this->belongsTo(Anuncio::class, 'id_anuncio', 'id_anuncio');
    }
}
