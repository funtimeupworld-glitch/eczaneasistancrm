<?php

namespace App\Jobs;

use App\Models\Appointment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class ProcessAppointmentConfirmationCall implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $appointment;

    public function __construct(Appointment $appointment)
    {
        $this->appointment = $appointment;
    }

    public function handle(): void
    {
        try {
            // 1. Verileri Yükle
            $this->appointment->load(['lead', 'user']);
            $user = $this->appointment->user;
            $lead = $this->appointment->lead;

            // 2. Temel Kontroller
            if (!$lead || !$lead->phone) {
                Log::error("Job İptal: Müşteri telefonu yok. App ID: {$this->appointment->id}");
                return;
            }

            if (!$user) {
                Log::error("Job İptal: User bulunamadı. App ID: {$this->appointment->id}");
                return;
            }

            // --- YENİ: KREDİ KONTROLÜ ---
            // Eczanenin kredisi 1 dakikanın altındaysa işlemi durdur.
            if ($user->credits_minutes < 1) {
                Log::warning("RANDEVU ARAMASI İPTAL: User ID {$user->id} bakiyesi yetersiz ({$user->credits_minutes} dk).");
                return;
            }
            // ----------------------------

            // 3. Vapi Bilgilerini Al
            $assistantId = $user->vapi_appointment_assistant_id ?? $user->vapi_assistant_id;
            $phoneNumberId = $user->vapi_phone_number_id; 

            if (!$assistantId) {
                Log::error("HATA: Kullanıcının (ID: {$user->id}) Asistan ID'si yok.");
                return;
            }

            if (!$phoneNumberId) {
                Log::error("HATA: Kullanıcının (ID: {$user->id}) 'vapi_phone_number_id' alanı BOŞ!");
                return;
            }
            
            // 4. Tarih Formatlama
            Carbon::setLocale('tr');
            $now = Carbon::now()->translatedFormat('d F l, H:i'); // Örn: 01 Aralık Pazartesi, 14:30
            $startDate = Carbon::parse($this->appointment->start_time);
            $dateStr = $startDate->translatedFormat('d F l'); // 01 Aralık Pazartesi
            $timeStr = $startDate->format('H:i');             // 14:30

            // 5. Vapi Değişkenleri
            $variables = [
                'current_date_time' => $now, // <-- BU SATIRI EKLE
                'call_type'         => 'appointment_confirmation', // Veya randevu için 'appointment_confirmation'
                'customer_name'    => $lead->name ?? 'Sayın Müşteri',
                'appointment_date' => $dateStr,
                'appointment_time' => $timeStr,
                'service_name'     => $this->appointment->staff_type ?? 'Hizmet',
                'pharmacy_name'    => $user->name ?? 'Eczane'
            ];

            // 6. API Key (Config Öncelikli)
            $apiKey = config('services.vapi.key') ?? env('VAPI_MASTER_API_KEY');
            
            if (empty($apiKey)) {
                Log::error("CRITICAL: Vapi API Key bulunamadı (Config/Env boş).");
                return;
            } else {
                Log::info("Randevu Job Başladı. API Key OK.");
            }

            // 7. Vapi İsteği
            $response = Http::withToken($apiKey)->post('https://api.vapi.ai/call/phone', [
                'assistantId'   => $assistantId,
                'phoneNumberId' => $phoneNumberId, // Düzeltildi
                'customer' => [
                    'number' => $lead->phone,
                    'name'   => $lead->name,
                ],
                'assistantOverrides' => [
                    'variableValues' => $variables,
                ],
                'metadata' => [
                    'crm_user_id'    => $user->id,
                    'appointment_id' => $this->appointment->id,
                    'call_type'      => 'appointment_confirmation'
                ]
            ]);

            if ($response->successful()) {
                Log::info("Vapi Arama Başarılı! CallID: " . ($response->json()['id'] ?? 'N/A'));
            } else {
                Log::error("Vapi API Hatası: " . $response->body());
            }

        } catch (\Exception $e) {
            Log::error("Job Kritik Hata: " . $e->getMessage());
        }
    }
}