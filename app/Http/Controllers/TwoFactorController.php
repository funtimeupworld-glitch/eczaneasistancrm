<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Twilio\Rest\Client;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class TwoFactorController extends Controller
{
    protected $twilio;

    public function __construct()
    {
        // Twilio istemcisini başlat
        $this->twilio = new Client(env('TWILIO_SID'), env('TWILIO_AUTH_TOKEN'));
    }

    /**
     * 1. ADIM: Telefona Kod Gönder
     */
    public function sendCode(Request $request)
    {
        // Kullanıcı giriş yapmış olmalı veya ID gönderilmeli
        $user = $request->user(); 
        
        // Eczacının telefon numarası formatı +905xxxxxxxxx olmalı
        // Eğer veritabanında '0533...' diye kayıtlıysa başına '+9' ekleyelim.
        // Öncelik Aktarma Numarasında (Cep) olmalı. Eğer yoksa Public Phone'a bakmasın, direkt hata versin.
        $phone = $user->transfer_phone;
        
        if (!$phone) {
            return response()->json(['error' => 'Kayıtlı telefon numarası bulunamadı.'], 404);
        }

        // Numarayı temizle ve formatla (Basit bir temizlik)
        $phone = str_replace([' ', '(', ')', '-'], '', $phone);
        if (!str_starts_with($phone, '+')) {
            $phone = '+9' . $phone; 
        }

        try {
            $verification = $this->twilio->verify->v2->services(env('TWILIO_VERIFY_SID'))
                ->verifications
                ->create($phone, "sms");

            return response()->json([
                'message' => 'Doğrulama kodu gönderildi.',
                'status' => $verification->status,
                'phone_masked' => substr($phone, 0, 4) . '******' . substr($phone, -2)
            ]);

        } catch (\Exception $e) {
            Log::error("Twilio SMS Hatası: " . $e->getMessage());
            return response()->json(['error' => 'SMS gönderilemedi: ' . $e->getMessage()], 500);
        }
    }

    /**
     * 2. ADIM: Kodu Doğrula
     */
    public function verifyCode(Request $request)
    {
        $request->validate([
            'code' => 'required|string|size:6', // Genelde 6 haneli olur
        ]);

        $user = $request->user();
        $phone = $user->public_phone ?? $user->transfer_phone;
        
        // Telefon formatlama (Aynısı)
        $phone = str_replace([' ', '(', ')', '-'], '', $phone);
        if (!str_starts_with($phone, '+')) {
            $phone = '+9' . $phone;
        }

        try {
            $verification_check = $this->twilio->verify->v2->services(env('TWILIO_VERIFY_SID'))
                ->verificationChecks
                ->create([
                    "to" => $phone,
                    "code" => $request->code
                ]);

            if ($verification_check->status === "approved") {
                // BAŞARILI!
                // Burada gerekirse user tablosunda 'phone_verified_at' gibi bir alanı güncelleyebilirsin.
                return response()->json(['message' => 'Telefon başarıyla doğrulandı!', 'verified' => true]);
            } else {
                return response()->json(['error' => 'Hatalı veya süresi dolmuş kod.'], 400);
            }

        } catch (\Exception $e) {
            return response()->json(['error' => 'Doğrulama hatası: ' . $e->getMessage()], 500);
        }
    }
}