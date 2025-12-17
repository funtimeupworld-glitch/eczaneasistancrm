<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        
        // --- 1. CSRF İSTİSNALARI (VAPI İÇİN KRİTİK AYAR) ---
        // Vapi webhook'u dışarıdan tetiklendiği için güvenlik token'ı gönderemez.
        // Bu yüzden web.php içindeki bu adresleri koruma dışı bırakıyoruz.
        $middleware->validateCsrfTokens(except: [
            'api/vapi/webhook',      // Webhook rotası (web.php'deki tam URL yolu)
            'api/vapi/*',            // Vapi ile başlayan tüm alt rotalar (Garanti olsun)
            'vapi/*',                // Eğer 'api' prefixi olmadan tanımlanırsa diye ek güvenlik
        ]);
        // ------------------------------------------------------

        // --- 2. SANCTUM API AYARLARI ---
        // SPA (Single Page Application) kimlik doğrulaması için gerekli
        $middleware->statefulApi(); 
        
        // Alternatif manuel ekleme yöntemi (Senin kodundaki gibi kalabilir):
        /*
        $middleware->api(prepend: [
            \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        ]);
        */

        // --- 3. ALIAS TANIMLARI ---
        $middleware->alias([
            'verified' => \App\Http\Middleware\EnsureEmailIsVerified::class,
        ]);

    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Exception yönetimi burada yapılabilir
    })->create();