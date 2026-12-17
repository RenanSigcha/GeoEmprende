<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Producto extends Model
{
    protected $table      = 'productos';
    protected $primaryKey = 'id_producto';

    protected $fillable = ['codigo_producto', 'nombre', 'descripcion', 'id_categoria', 'estado'];

    protected function casts(): array
    {
        return ['estado' => 'boolean'];
    }

    public function categoria()
    {
        return $this->belongsTo(CategoriaProducto::class, 'id_categoria', 'id_categoria');
    }

    public function emprendimientos()
    {
        return $this->belongsToMany(Emprendimiento::class, 'emprendimiento_productos', 'id_producto', 'id_emprendimiento')
            ->withPivot('es_principal');
    }
}
