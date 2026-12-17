<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Panel → Usuarios: personas que pueden entrar al panel de administración.
 * Todos son administradores del resto del panel. En esta pantalla:
 *  - cualquiera puede CREAR usuarios;
 *  - el usuario PRINCIPAL (el primero que se creó) edita y borra a todos;
 *  - los demás solo se editan a sí mismos y no borran a nadie;
 *  - el principal no se puede borrar ni desactivar, y nadie puede desactivarse ni borrarse a sí mismo;
 *  - siempre queda al menos un usuario activo;
 *  - al desactivar o cambiar la contraseña se cierran sus sesiones abiertas.
 */
class UsuarioController extends Controller
{
    public function index()
    {
        return User::orderByRaw('id = ? desc', [User::idPrincipal()])->orderByDesc('activo')->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'activo', 'created_at', 'updated_at']);
    }

    public function store(Request $request)
    {
        $datos = $request->validate($this->reglas(), $this->mensajes());

        $usuario = User::create([
            'name'     => trim($datos['name']),
            'email'    => mb_strtolower(trim($datos['email'])),
            'password' => $datos['password'],
            'role'     => 'admin',
            'activo'   => $datos['activo'] ?? true,
        ]);

        return response()->json($usuario, 201);
    }

    public function update(Request $request, User $usuario)
    {
        $yo = $request->user();
        if (! $yo->principal && ! $usuario->is($yo)) {
            abort(403, 'Solo el administrador principal puede editar a otros usuarios. Usted solo puede editar sus propios datos.');
        }
        $datos = $request->validate($this->reglas($usuario), $this->mensajes());
        $activo = $datos['activo'] ?? $usuario->activo;

        if (! $activo && $usuario->principal) {
            throw ValidationException::withMessages(['activo' => ['El usuario principal no se puede desactivar.']]);
        }
        if (! $activo && $usuario->is($request->user())) {
            throw ValidationException::withMessages(['activo' => ['No puede desactivar su propio usuario.']]);
        }
        if (! $activo && $usuario->activo && $this->esElUltimoActivo($usuario)) {
            throw ValidationException::withMessages(['activo' => ['Debe quedar al menos un usuario activo.']]);
        }

        $usuario->name = trim($datos['name']);
        $usuario->email = mb_strtolower(trim($datos['email']));
        $usuario->activo = $activo;
        $cambioClave = ! empty($datos['password']);
        if ($cambioClave) {
            $usuario->password = $datos['password'];
        }
        $usuario->save();

        // Si lo desactivan o le cambian la contraseña, se cierran sus sesiones (menos la de quien edita).
        if (! $usuario->activo || $cambioClave) {
            $usuario->tokens()
                ->when($usuario->is($request->user()), fn ($q) => $q->whereKeyNot($request->user()->currentAccessToken()->id))
                ->delete();
        }

        return response()->json($usuario);
    }

    public function destroy(Request $request, User $usuario)
    {
        if (! $request->user()->principal) {
            abort(403, 'Solo el administrador principal puede borrar usuarios.');
        }
        if ($usuario->principal) {
            throw ValidationException::withMessages(['usuario' => ['El usuario principal no se puede borrar.']]);
        }
        if ($usuario->is($request->user())) {
            throw ValidationException::withMessages(['usuario' => ['No puede borrar su propio usuario.']]);
        }
        if ($usuario->activo && $this->esElUltimoActivo($usuario)) {
            throw ValidationException::withMessages(['usuario' => ['Debe quedar al menos un usuario activo.']]);
        }

        $usuario->tokens()->delete();
        $usuario->delete();

        return response()->noContent();
    }

    private function esElUltimoActivo(User $usuario): bool
    {
        return ! User::where('activo', true)->whereKeyNot($usuario->id)->exists();
    }

    private function reglas(?User $usuario = null): array
    {
        return [
            'name'     => 'required|string|max:120',
            'email'    => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($usuario?->id)],
            'password' => [$usuario ? 'nullable' : 'required', 'string', 'min:8', 'max:100', 'confirmed'],
            'activo'   => 'boolean',
        ];
    }

    private function mensajes(): array
    {
        return [
            'name.required'      => 'Escriba el nombre.',
            'email.required'     => 'Escriba el correo.',
            'email.email'        => 'El correo no es válido.',
            'email.unique'       => 'Ya existe un usuario con ese correo.',
            'password.required'  => 'Escriba una contraseña.',
            'password.min'       => 'La contraseña debe tener al menos 8 caracteres.',
            'password.confirmed' => 'Las dos contraseñas no coinciden.',
        ];
    }
}
