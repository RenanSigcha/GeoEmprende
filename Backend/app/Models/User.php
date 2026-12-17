<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'role', 'activo'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /** Se envía al panel como «principal»: true para el usuario protegido. */
    protected $appends = ['principal'];

    /** Id del usuario principal: el primero que se creó (admin@ueb.edu.ec). No se puede borrar ni desactivar. */
    public static function idPrincipal(): ?int
    {
        static $id = null;

        return $id ??= static::min('id');
    }

    public function getPrincipalAttribute(): bool
    {
        return $this->id === static::idPrincipal();
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'activo' => 'boolean',
        ];
    }
}
