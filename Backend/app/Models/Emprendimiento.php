<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Emprendimiento extends Model
{
    const CREATED_AT = 'fecha_registro';
    const UPDATED_AT = 'fecha_actualizacion';

    protected $table      = 'emprendimientos';
    protected $primaryKey = 'id_emprendimiento';

    /** Opciones válidas; el frontend usa la misma lista (FormDatos.jsx). */
    const TIPOS_PRODUCCION = ['Artesanal', 'Semi-industrial', 'Industrial'];

    const CANALES_COMERCIALIZACION = ['Venta directa', 'Tienda propia', 'Ferias', 'Intermediarios', 'Redes sociales / internet'];

    /** Antes era el catálogo «tipos de negocio»; el tipo de negocio ahora es la actividad CIIU. */
    const FORMAS_ORGANIZACION = ['Familiar', 'Individual', 'Asociativo', 'Cooperativo', 'Microempresa', 'Pequeña empresa', 'Comunitario'];

    protected $fillable = [
        'id_usuario', 'id_propietario', 'id_parroquia', 'id_actividad',
        'forma_organizacion', 'tipo_produccion', 'canal_comercializacion',
        'nombre_emprendimiento', 'descripcion', 'fecha_inicio',
        'celular', 'direccion', 'estado',
    ];

    protected function casts(): array
    {
        return [
            'fecha_inicio' => 'date:Y-m-d',
            'estado'       => 'boolean',
        ];
    }

    /** Administrador que registró el emprendimiento. */
    public function usuario()
    {
        return $this->belongsTo(User::class, 'id_usuario', 'id');
    }

    public function propietario()
    {
        return $this->belongsTo(Propietario::class, 'id_propietario', 'id_propietario');
    }

    public function parroquia()
    {
        return $this->belongsTo(Parroquia::class, 'id_parroquia', 'id_parroquia');
    }

    /** Tipo de negocio = actividad económica CIIU. */
    public function actividad()
    {
        return $this->belongsTo(ActividadEconomica::class, 'id_actividad', 'id_actividad');
    }

    public function productos()
    {
        return $this->belongsToMany(Producto::class, 'emprendimiento_productos', 'id_emprendimiento', 'id_producto')
            ->withPivot('es_principal');
    }

    public function imagenes()
    {
        return $this->hasMany(EmprendimientoImagen::class, 'id_emprendimiento', 'id_emprendimiento')->orderBy('orden');
    }

    public function ubicaciones()
    {
        return $this->hasMany(Ubicacion::class, 'id_emprendimiento', 'id_emprendimiento');
    }

    public function anuncios()
    {
        return $this->hasMany(Anuncio::class, 'id_emprendimiento', 'id_emprendimiento');
    }

    /** Relaciones usadas por las rutas anidadas con scopeBindings(). */
    protected function childRouteBindingRelationshipName($childType)
    {
        return ['imagen' => 'imagenes', 'ubicacion' => 'ubicaciones'][$childType]
            ?? parent::childRouteBindingRelationshipName($childType);
    }
}
