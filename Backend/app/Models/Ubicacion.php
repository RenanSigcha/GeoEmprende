<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Ubicacion extends Model
{
    protected $table      = 'ubicaciones';
    protected $primaryKey = 'id_ubicacion';

    protected $fillable = ['direccion', 'referencia', 'latitud', 'longitud', 'id_emprendimiento'];

    public function emprendimiento()
    {
        return $this->belongsTo(Emprendimiento::class, 'id_emprendimiento', 'id_emprendimiento');
    }
}
