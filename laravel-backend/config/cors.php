<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => array_values(array_unique(array_filter(array_map(
        fn (?string $origin) => $origin ? rtrim(trim($origin), '/') : null,
        [
            ...explode(',', (string) env('FRONTEND_URL', 'http://localhost:3000')),
            env('APP_URL'),
        ]
    )))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
    'exposed_headers' => [],
    'max_age' => 3600,
    'supports_credentials' => false,
];
