<?php

namespace App\Jobs;

use App\Models\Campaign;
use App\Models\CampaignLead;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ProcessCampaign implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $campaign;

    /**
     * Job oluşturulurken Kampanya modelini al.
     */
    public function __construct(Campaign $campaign)
    {
        $this->campaign = $campaign;
    }

    /**
     * Job çalıştığında burası devreye girer.
     */
    public function handle(): void
    {
        // 1. Kampanyayı ve bekleyen müşterileri yükle
        // 'leads' ilişkisini değil, doğrudan CampaignLead modelini kullanıyoruz (Pivot verisi için)
        $pendingItems = CampaignLead::where('campaign_id', $this->campaign->id)
                                    ->where('status', 'pending') // Sadece henüz aranmamışları al
                                    ->with('lead') // Müşteri bilgilerini (Telefon, Ad) çek
                                    ->get();

        if ($pendingItems->isEmpty()) {
            Log::info("Kampanya Tamamlandı veya Bekleyen Yok. ID: {$this->campaign->id}");
            $this->campaign->update(['status' => 'completed']);
            return;
        }

        // 2. Gerekli API Anahtarlarını Al
        $apiKey = env('VAPI_MASTER_API_KEY');
        $assistantId = $this->campaign->vapi_assistant_id;

        if (!$apiKey || !$assistantId) {
            Log::error("Kampanya Hatası: API Key veya Asistan ID eksik. Kampanya ID: {$this->campaign->id}");
            $this->campaign->update(['status' => 'failed']); // Kampanyayı durdur
            return;
        }

        // Kampanya durumunu "İşleniyor" yap
        $this->campaign->update(['status' => 'processing']);

        // 3. Her Müşteri İçin Vapi'yi Ara
        foreach ($pendingItems as $item) {
            $lead = $item->lead;

            // Telefon numarası yoksa 'failed' olarak işaretle ve geç
            if (!$lead || empty($lead->phone)) {
                $item->update([
                    'status' => 'failed',
                    'failure_reason' => 'Telefon numarası bulunamadı.'
                ]);
                continue;
            }

            try {
                // Vapi'ye göndereceğimiz dinamik veriler
                $variables = [
                    'customer_name' => $lead->name,
                    'campaign_topic' => $this->campaign->subject ?? 'Bilgilendirme',
                    'campaign_text' => $this->campaign->campaign_text ?? '',
                ];

                // Vapi API İsteği
                $response = Http::withToken($apiKey)->post('https://api.vapi.ai/call/phone', [
                    'assistantId' => $assistantId,
                    'customer' => [
                        'number' => $lead->phone,
                        'name' => $lead->name,
                    ],
                    'assistantOverrides' => [
                        // Asistanın prompt'una bu değişkenleri enjekte et
                        'variableValues' => $variables,
                    ],
                    // Webhook ve Raporlama için Metadata
                    'metadata' => [
                        'crm_user_id' => $this->campaign->user_id, // Kredi düşümü için gerekli
                        'campaign_id' => $this->campaign->id,
                        'lead_id' => $lead->id,
                        'campaign_lead_id' => $item->id, // Webhook'ta bu satırı güncellemek için
                        'call_type' => 'campaign_outbound'
                    ]
                ]);

                if ($response->successful()) {
                    // Başarılı ise Vapi Call ID'yi kaydet ve durumu güncelle
                    $callData = $response->json();
                    $item->update([
                        'status' => 'called', // "Arandı" (Sonucu Webhook'tan gelecek: Cevap verdi/vermedi)
                        'vapi_call_id' => $callData['id'] ?? null
                    ]);
                    
                    Log::info("Kampanya Araması Başlatıldı: {$lead->phone} (Call ID: {$callData['id']})");

                } else {
                    // Vapi hata döndürdüyse
                    Log::error("Vapi API Hatası (Lead: {$lead->id}): " . $response->body());
                    $item->update([
                        'status' => 'failed',
                        'failure_reason' => 'Vapi API Hatası: ' . $response->status()
                    ]);
                }

            } catch (\Exception $e) {
                Log::error("Kampanya Döngü Hatası (Lead: {$lead->id}): " . $e->getMessage());
                $item->update([
                    'status' => 'failed',
                    'failure_reason' => 'Sistem Hatası: ' . $e->getMessage()
                ]);
            }

            // Vapi sunucularını boğmamak için her arama arasına minik bir gecikme koyabilirsin (Opsiyonel)
            // usleep(200000); // 0.2 saniye
        }
    }
}