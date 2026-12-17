<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Propietario extends Model
{
    protected $table      = 'propietarios';
    protected $primaryKey = 'id_propietario';

    protected $fillable = ['nombres', 'apellidos', 'genero'];

    public function emprendimientos()
    {
        return $this->hasMany(Emprendimiento::class, 'id_propietario', 'id_propietario');
    }
}
