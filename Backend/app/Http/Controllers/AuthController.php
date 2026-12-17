<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (! $user || ! $user->activo || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Las credenciales son incorrectas.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user'  => $user,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Sesión cerrada correctamente.']);
    }

    /** Cada usuario cambia su propia contraseña (pide la actual). Cierra sus otras sesiones abiertas. */
    public function cambiarClave(Request $request)
    {
        $request->validate([
            'actual'   => 'required|current_password:sanctum',
            'password' => 'required|string|min:8|max:100|confirmed|different:actual',
        ], [
            'actual.required'          => 'Escriba su contraseña actual.',
            'actual.current_password'  => 'La contraseña actual no es correcta.',
            'password.required'        => 'Escriba la contraseña nueva.',
            'password.min'             => 'La contraseña nueva debe tener al menos 8 caracteres.',
            'password.confirmed'       => 'Las dos contraseñas nuevas no coinciden.',
            'password.different'       => 'La contraseña nueva debe ser distinta de la actual.',
        ]);

        $user = $request->user();
        $user->password = $request->password;
        $user->save();
        $user->tokens()->whereKeyNot($user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Contraseña cambiada.']);
    }

    public function me(Request $request)
    {
        return response()->json($request->user());
    }
}
