<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prepend(\Illuminate\Http\Middleware\HandleCors::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Borrar un registro que otros usan (FK restrictiva) → 409 con mensaje claro.
        $exceptions->render(function (QueryException $e, Request $request) {
            // 23001 = restrict_violation, 23503 = foreign_key_violation (PostgreSQL)
            if (in_array($e->getCode(), ['23001', '23503'], true) && $request->isMethod('delete')) {
                return response()->json([
                    'message' => 'No se puede eliminar: hay otros registros que lo utilizan.',
                ], 409);
            }
        });
    })->create();
