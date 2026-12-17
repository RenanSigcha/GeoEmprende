<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Parroquia extends Model
{
    protected $table      = 'parroquias';
    protected $primaryKey = 'id_parroquia';

    protected $fillable = ['nombre', 'tipo', 'id_canton'];

    public function canton()
    {
        return $this->belongsTo(Canton::class, 'id_canton', 'id_canton');
    }

    public function emprendimientos()
    {
        return $this->hasMany(Emprendimiento::class, 'id_parroquia', 'id_parroquia');
    }

    /** Fotos para el collage de parroquias del sitio público. */
    public function imagenes()
    {
        return $this->hasMany(ParroquiaImagen::class, 'id_parroquia', 'id_parroquia')->orderBy('orden');
    }

    /** Relación usada por la ruta anidada parroquias/{parroquia}/imagenes/{imagen}. */
    protected function childRouteBindingRelationshipName($childType)
    {
        return $childType === 'imagen' ? 'imagenes' : parent::childRouteBindingRelationshipName($childType);
    }
}
