<?php

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    // Direcciones del frontend separadas por coma (FRONTEND_URL en .env).
    'allowed_origins' => array_map('trim', explode(',', env('FRONTEND_URL', 'http://localhost:5173'))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
