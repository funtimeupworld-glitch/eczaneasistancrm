<?php

namespace App\Http\Controllers\Auth;

    use App\Http\Controllers\Controller;
    use App\Http\Requests\Auth\LoginRequest;
    use Illuminate\Http\Request;
    use Illuminate\Http\Response;
    use Illuminate\Support\Facades\Auth;
    use Laravel\Sanctum\PersonalAccessToken; 
    use Illuminate\Validation\ValidationException; // Yeni import

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request)
    {
        // 1. Şifre kontrolü LoginRequest içinde yapılır.
        $request->authenticate(); 
        
        $user = Auth::user();

        // 2. Token Temizleme (Eski token'ı siler)
        if ($user) {
            $user->tokens()->delete(); 
        }

        // KRİTİK: Session işlemlerini siliyoruz/kaldırıyoruz.
        // $request->session()->regenerate(); // Bu satır kaldırılmalı/yoruma alınmalı.

        // 3. Yeni token'ı oluştur ve YALNIZCA JSON yanıtı döndür.
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user_name' => $user->name,
            'message' => 'Giriş başarılı!',
        ], 200);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request)
    {
        if ($request->user()) {
            // Sadece kullanılan token'ı siliyoruz
            $request->user()->currentAccessToken()->delete(); 
        }
        
        // Session işlemlerini siliyoruz (Çünkü artık token tabanlıyız)
        return response()->json(['message' => 'Çıkış başarılı, token silindi.'], 200);
    }
}
