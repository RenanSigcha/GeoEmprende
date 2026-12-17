<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActividadEconomica extends Model
{
    protected $table      = 'actividades_economicas';
    protected $primaryKey = 'id_actividad';

    protected $fillable = ['id_padre', 'codigo_ciiu', 'nombre', 'nivel', 'estado'];

    protected function casts(): array
    {
        return ['estado' => 'boolean'];
    }

    public function padre()
    {
        return $this->belongsTo(ActividadEconomica::class, 'id_padre', 'id_actividad');
    }

    public function hijos()
    {
        return $this->hasMany(ActividadEconomica::class, 'id_padre', 'id_actividad');
    }

    public function emprendimientos()
    {
        return $this->hasMany(Emprendimiento::class, 'id_actividad', 'id_actividad');
    }
}
