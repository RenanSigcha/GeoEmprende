<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /**
     * Las pruebas vacían la base (RefreshDatabase). Si por cualquier motivo
     * apuntan a otra base que no sea SQLite en memoria (p. ej. la PostgreSQL
     * real del .env), se detienen antes de tocar nada.
     */
    public function createApplication()
    {
        $app = parent::createApplication();

        $conexion = $app['config']['database.default'];
        $base = $app['config']["database.connections.{$conexion}.database"];
        if ($conexion !== 'sqlite' || $base !== ':memory:') {
            throw new \RuntimeException(
                "Pruebas detenidas: usarían la base «{$conexion}:{$base}» en lugar de SQLite en memoria. Revise phpunit.xml."
            );
        }

        return $app;
    }
}
