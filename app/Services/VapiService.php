<?php

namespace App\Services;

use App\Models\User; // Eczacı (User) modelini kullanmak için
use Illuminate\Support\Facades\Http; // Vapi API'ye bağlanmak için
use Illuminate\Support\Facades\Log;  // Hata takibi için

class VapiService
{
    protected $apiKey;
    protected $baseUrl = 'https://api.vapi.ai';

    /**
     * Servis başladığında .env dosyasından API anahtarını okur.
     */
    public function __construct()
    {
        $this->apiKey = config('services.vapi.key'); // .env'den alacağız (bir sonraki adım)
        
        if (empty($this->apiKey)) {
            Log::error('Vapi API Anahtarı (services.vapi.key) bulunamadı!');
            throw new \Exception('Vapi API Anahtarı eksik.');
        }
    }

    /**
     * Vapi üzerinde bu eczacı için yeni bir asistan oluşturur.
     * @param User $user Eczacı modeli
     * @return string Yeni asistanın ID'si
     */
    public function createAssistantForEczaci(User $user): string
    {
        // Vapi API çağrısı yerine, hızlı test için Dummy ID döndürülür.
        // Gerçek ID, Super Admin tarafından kopyalanıp Admin panelinde kaydedilecektir.
        $dummyId = 'asst_' . substr(md5(time() . $user->id), 0, 16);
        Log::info("Vapi Otomasyon Devre Dışı: Dummy ID oluşturuldu ({$dummyId})");
        return $dummyId; 
    }

    /**
     * Eczacının Netgsm (SIP) bilgilerini Vapi'ye kaydeder ve
     * daha önce oluşturulan asistana bağlar.
     *
     * @param User $user Eczacı modeli (sip bilgileri dolu olmalı)
     * @param string $assistantId Vapi'de oluşturulan asistan ID'si
     * @return string Vapi'nin bu telefon numarası için verdiği ID
     */
    public function registerAndLinkSipTrunk(User $user, string $assistantId): string
    {
        // User modelindeki şifreleme (mutator) sayesinde
        // bu değişkenler şifresi çözülmüş (düz metin) halde gelir.
        $sipHost = $user->sip_trunk_host;
        $sipUsername = $user->sip_trunk_username;
        $sipPassword = $user->sip_trunk_password;

        if (empty($sipHost) || empty($sipUsername) || empty($sipPassword)) {
            throw new \Exception('Netgsm SIP bilgileri (Host, Kullanıcı, Şifre) eksik.');
        }

        $response = Http::withToken($this->apiKey)->post("{$this->baseUrl}/phone-number/sip-trunk", [
            'sip' => [
                'host' => $sipHost,
                'username' => $sipUsername,
                'password' => $sipPassword,
            ],
            'assistantId' => $assistantId, // Entegrasyonu tek adımda yap
            'name' => "Netgsm - {$user->name} (ID: {$user->id})",
        ]);

        if (!$response->successful()) {
            Log::error('Vapi SIP Kayıt Hatası: ', $response->json());
            throw new \Exception('Vapi SIP Trunk kaydı başarısız: ' . $response->json('message', 'Bilinmeyen Hata'));
        }

        return $response->json('id'); // Vapi'nin bu numaraya verdiği ID (örn: pn_...)
    }
}