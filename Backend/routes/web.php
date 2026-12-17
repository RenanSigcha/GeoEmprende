<?php

use Illuminate\Support\Facades\Route;

// El backend solo expone la API (/api/*); la interfaz está en frontend/ (React).
Route::get('/', fn () => response()->json([
    'app' => config('app.name'),
    'api' => url('/api'),
]));
