<?php

namespace App\Http\Middleware; // <-- HATA BURADAYDI, DÜZELTİLDİ

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Auth;

class SuperAdminMiddleware
{
    /**
     * Gelen isteği işle.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // 1. Kullanıcı giriş yapmış mı?
        // 2. Giriş yapmışsa, 'isSuperAdmin()' fonksiyonu true döndürüyor mu?
        if (Auth::check() && $request->user()->isSuperAdmin()) {
            return $next($request); // Evet, yola devam et
        }

        // Hayır, yetkisiz erişim
        return response()->json(['error' => 'Bu işleme sadece Süper Admin yetkisine sahip kullanıcılar erişebilir.'], 403);
    }
}