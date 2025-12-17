<?php

namespace App\Jobs;

use App\Models\ReportItem;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use Throwable;

class ProcessReportCall implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $item;

    public function __construct(ReportItem $item)
    {
        $this->item = $item;
    }

    public function handle(): void
    {
        Log::info("Rapor Arama Job Başladı. İlaç ID: {$this->item->id}");

        try {
            // 1. Verileri Yükle
            $this->item->load(['user', 'lead', 'patientReport']);
            
            $user = $this->item->user;
            $lead = $this->item->lead;
            $anaRapor = $this->item->patientReport;

            // 2. Kontroller
            if (!$user || !$lead || !$anaRapor) {
                Log::error("HATA: İlaç için User, Lead veya Rapor eksik. Item ID: {$this->item->id}");
                return;
            }

            // --- YENİ: KREDİ KONTROLÜ ---
            // Eczanenin kredisi 1 dakikanın altındaysa işlemi durdur.
            if ($user->credits_minutes < 1) {
                Log::warning("RAPOR ARAMASI İPTAL: User ID {$user->id} bakiyesi yetersiz ({$user->credits_minutes} dk).");
                return;
            }
            // ----------------------------

            if (!$lead->phone) {
                Log::error("HATA: Hastanın telefonu yok. Lead ID: {$lead->id}");
                return;
            }

            // 3. Vapi ID'lerini Al
            $assistantId = $user->vapi_report_assistant_id ?? $user->vapi_assistant_id;
            $phoneNumberId = $user->vapi_phone_number_id;

            if (!$assistantId || !$phoneNumberId) {
                Log::error("HATA: Asistan ID veya Telefon ID eksik. User ID: {$user->id}");
                return;
            }

            // 4. Değişkenleri Hazırla
            Carbon::setLocale('tr');
            $now = Carbon::now()->translatedFormat('d F l, H:i'); // Örn: 01 Aralık Pazartesi, 14:30
            $expiryDate = Carbon::parse($this->item->expiry_date)->translatedFormat('d F Y'); // 25 Kasım 2024
            
            $variables = [
                'current_date_time' => $now, // <-- BU SATIRI EKLE
                'call_type'         => 'report_reminder', // Veya randevu için 'appointment_confirmation'
                'customer_name' => $lead->name ?? 'Sayın Hasta',
                'drug_name'     => $this->item->drug_name,
                'expiry_date'   => $expiryDate,
                'pharmacy_name' => $user->name ?? 'Eczaneniz',
                'doctor_name'   => $anaRapor->doctor_name ?? '',
                'report_name'   => $anaRapor->report_name ?? 'Raporunuz'
            ];

            // 5. Veritabanına Log Aç (Processing)
            $callLog = $anaRapor->callLogs()->create([
                'user_id' => $user->id, // Loglarda user_id de tutuyorsan ekle
                'status' => 'processing',
                'transcript' => "Aranıyor: {$this->item->drug_name} - {$expiryDate}"
            ]);

            // 6. API Key (Config'den çekiyoruz - GÜVENLİ YÖNTEM)
            $apiKey = config('services.vapi.key') ?? env('VAPI_MASTER_API_KEY');

            if (empty($apiKey)) {
                Log::error("CRITICAL: Vapi API Key okunamadı!");
                $callLog->update(['status' => 'failed', 'failure_reason' => 'API Key Missing']);
                return;
            }

            // 7. Vapi İsteği (Call Phone Endpoint)
            $response = Http::withToken($apiKey)->post('https://api.vapi.ai/call/phone', [
                'assistantId'   => $assistantId,
                'phoneNumberId' => $phoneNumberId,
                'customer' => [
                    'number' => $lead->phone,
                    'name'   => $lead->name,
                ],
                'assistantOverrides' => [
                    'variableValues' => $variables,
                ],
                'metadata' => [
                    'crm_user_id'          => $user->id,
                    'report_item_id'       => $this->item->id,
                    'report_call_log_id'   => $callLog->id,
                    'call_type'            => 'report_reminder'
                ]
            ]);

            // 8. Sonucu İşle
            if ($response->successful()) {
                $vapiCallId = $response->json()['id'];
                
                $callLog->update([
                    'vapi_call_id' => $vapiCallId,
                    'status' => 'pending'
                ]);

                Log::info("Rapor Araması Başarılı! Call ID: {$vapiCallId}");
            } else {
                $errorMsg = $response->body();
                Log::error("Vapi API Hatası: " . $errorMsg);
                
                $callLog->update([
                    'status' => 'failed',
                    'failure_reason' => substr($errorMsg, 0, 250)
                ]);
            }

        } catch (Throwable $e) {
            Log::error("Job Çöktü: " . $e->getMessage());
            if (isset($callLog)) {
                $callLog->update(['status' => 'failed', 'failure_reason' => 'Job Exception']);
            }
        }
    }
}