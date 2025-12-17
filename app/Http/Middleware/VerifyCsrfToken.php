<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken as Middleware;

class VerifyCsrfToken extends Middleware
{
    /**
     * The URIs that should be excluded from CSRF verification.
     *
     * @var array<int, string>
     */
    protected $except = [
        // ...
        'api/*', // Tüm API rotalarını muaf tutar
        '/login', // Veya Front-end'in POST yaptığı adres
        // Ek olarak, web.php'deki /api/login-user'ı da muaf tutmak gerekir.
        '/api/login-user', 
    ];
}
