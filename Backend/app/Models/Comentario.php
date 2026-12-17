<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Comentario extends Model
{
    protected $table      = 'comentarios';
    protected $primaryKey = 'id_comentario';

    protected $fillable = ['autor_nombre', 'contenido', 'id_anuncio', 'id_comentario_padre'];

    public function anuncio()
    {
        return $this->belongsTo(Anuncio::class, 'id_anuncio', 'id_anuncio');
    }

    public function padre()
    {
        return $this->belongsTo(Comentario::class, 'id_comentario_padre', 'id_comentario');
    }

    public function respuestas()
    {
        return $this->hasMany(Comentario::class, 'id_comentario_padre', 'id_comentario')->with('respuestas');
    }
}
