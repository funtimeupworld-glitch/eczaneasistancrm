<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Models\Campaign;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class ProcessCampaignJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $campaign;
    protected $user;

    /**
     * Create a new job instance.
     */
    public function __construct(Campaign $campaign)
    {
        $this->campaign = $campaign;
        $this->user = $campaign->user;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // 1. API Anahtarı (Master Key)
        $apiKey = config('services.vapi.key'); // .env'den config aracılığıyla oku
        
        if (empty($apiKey)) {
            // Yedek: Config boşsa direkt env dene
            $apiKey = env('VAPI_MASTER_API_KEY');
        }

        if (empty($apiKey)) {
            Log::error("Kampanya hatası: VAPI_MASTER_API_KEY bulunamadı.");
            return; 
        }

        // 2. Asistan ve Telefon Ayarları
        $assistantId = $this->campaign->vapi_assistant_id 
                        ?? $this->user->vapi_campaign_assistant_id 
                        ?? env('VAPI_MARKETER_ASSISTANT_ID');

        $phoneNumberId = $this->user->vapi_phone_number_id 
                        ?? env('VAPI_PHONE_NUMBER_ID');

        if (empty($assistantId) || empty($phoneNumberId)) {
            Log::error("Kampanya hatası: Asistan veya Telefon ID eksik. User: {$this->user->id}");
            return;
        }

        // 3. Bekleyen Müşterileri Çek
        $leadsToCall = $this->campaign->leads()
                                    ->wherePivot('status', 'pending')
                                    ->get();

        if ($leadsToCall->isEmpty()) {
            Log::info("Kampanya {$this->campaign->id} için aranacak müşteri yok.");
            return;
        }

        // 4. Aramaları Başlat
        foreach ($leadsToCall as $lead) {
            try {
                $rawPhone = $lead->phone;
                if (empty($rawPhone)) throw new \Exception("Telefon numarası boş.");

                // --- TELEFON NUMARASI FORMATLAMA (KRİTİK DÜZELTME) ---
                // Sadece rakamları al
                $cleaned = preg_replace('/[^0-9]/', '', $rawPhone);
                
                // Başındaki 0'ı at (0533 -> 533)
                if (substr($cleaned, 0, 1) === '0') {
                    $cleaned = substr($cleaned, 1);
                }

                // Başında 90 yoksa ekle (533 -> 90533)
                // (ABD numarası ise +1 ile başlar, onu bozmayalım)
                if (strlen($cleaned) === 10) { 
                    $formattedPhone = '+90' . $cleaned; // TR Numarası
                } elseif (strlen($cleaned) === 11 && substr($cleaned, 0, 1) === '1') {
                    $formattedPhone = '+' . $cleaned;   // ABD Numarası
                } elseif (str_starts_with($rawPhone, '+')) {
                    $formattedPhone = $rawPhone;        // Zaten +lı gelmişse dokunma
                } else {
                    $formattedPhone = '+90' . $cleaned; // Varsayılan TR
                }
                // -----------------------------------------------------

                Log::info("Kampanya Araması Başlatılıyor: $formattedPhone (Lead: {$lead->id})");

                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $apiKey,
                    'Content-Type'  => 'application/json',
                ])->post('https://api.vapi.ai/call', [
                    'phoneNumberId' => $phoneNumberId,
                    'assistantId'   => $assistantId,
                    'customer' => [
                        'number' => $formattedPhone,
                    ],
                    'assistantOverrides' => [
                        'variableValues' => [
                            'crm_user_id' => $this->user->id,
                            'customer_name' => $lead->name,
                            'campaign_script' => $this->campaign->campaign_text 
                        ]
                    ]
                ]);

                if ($response->successful() && !empty($response->json('id'))) {
                    // Başarılı
                    DB::table('campaign_leads')
                        ->where('id', $lead->pivot->id)
                        ->update([
                            'status' => 'in_progress',
                            'vapi_call_id' => $response->json('id'),
                            'updated_at' => now() 
                        ]);
                } else {
                    // Hata (Vapi'den gelen mesajı yakala)
                    throw new \Exception('Vapi Red: ' . $response->body());
                }

            } catch (\Exception $e) {
                Log::error("Kampanya Lead Hatası ({$lead->id}): " . $e->getMessage());
                
                DB::table('campaign_leads')
                    ->where('id', $lead->pivot->id)
                    ->update([
                        'status' => 'failed',
                        'failure_reason' => substr($e->getMessage(), 0, 250),
                        'updated_at' => now()
                    ]);
            }
        // ... (foreach döngüsü bitti) ...

        // 5. KAMPANYA BİTİŞ KONTROLÜ
        // Eğer 'pending' (bekleyen) müşteri kalmadıysa kampanyayı 'completed' yap
        $remaining = $this->campaign->leads()->wherePivot('status', 'pending')->count();
        
        if ($remaining === 0) {
            $this->campaign->update(['status' => 'completed']);
            Log::info("Kampanya {$this->campaign->id} tamamlandı.");
        }
    } // handle fonksiyonu bitişi
}
}