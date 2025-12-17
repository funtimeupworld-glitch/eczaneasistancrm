<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Models\User;
use App\Models\Service;
use App\Models\Appointment;
use App\Models\Lead;
// YENİ EKLENEN MODELLER
use App\Models\ReportItem;
use App\Models\ReportCallLog;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;

class VapiController extends Controller
{
    // --- YARDIMCI METOTLAR ---
    
    private function parsePayload(Request $request)
    {
        $toolCalls = $request->input('message.toolCalls') 
                  ?? $request->input('messages.0.toolCalls')
                  ?? $request->input('toolCalls');

        if (!$toolCalls || !is_array($toolCalls) || count($toolCalls) === 0) {
            // Sessizce null dön
            return null;
        }

        $call = $toolCalls[0];
        $id = $call['id'] ?? null;
        
        $args = $call['function']['arguments'] ?? [];
        if (is_string($args)) {
            $args = json_decode($args, true) ?? [];
        }

        return ['id' => $id, 'args' => $args];
    }

    private function respond($toolCallId, $content)
    {
        $result = is_array($content) ? $content : ['message' => $content];
        return response()->json(["results" => [["toolCallId" => $toolCallId, "result" => $result]]]);
    }

    // --- TOOL FONKSİYONLARI ---

    // 1. ECZANE BİLGİSİ
    public function getPharmacyInfo(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            if (!$data) return response()->json(['error' => 'No payload'], 200);

            $userId = $data['args']['crm_user_id'] ?? null;
            $user = User::find($userId);

            if (!$user) return $this->respond($data['id'], "Eczane bulunamadı.");

            $services = Service::where('user_id', $userId)->with('staff')->get();
            $servicesDetails = [];
            foreach ($services as $service) {
                $staffNames = $service->staff->where('is_active', true)->pluck('name')->toArray();
                $staffStr = empty($staffNames) ? "Uygun personel" : implode(", ", $staffNames);
                $priceStr = ($service->price > 0) ? $service->price . " TL" : "Fiyat sorunuz";
                $servicesDetails[] = "{$service->name} (Uzman: {$staffStr}, Fiyat: {$priceStr})";
            }
            $servicesText = empty($servicesDetails) ? "Standart hizmetler." : implode(" | ", $servicesDetails);

            $response = "Eczane: {$user->name}. Adres: " . ($user->pharmacy_address ?? 'Belirtilmemiş') . 
                        ". Tel: {$user->phone}. Hizmetler: {$servicesText}";

            return $this->respond($data['id'], $response);
        } catch (\Exception $e) {
            return $this->respond($request->input('message.toolCalls.0.id'), "Bilgi hatası.");
        }
    }

    // 2. STOK KONTROL
    public function checkStock(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            if (!$data) return $this->respond(null, "Payload hatası");

            $userId = $data['args']['crm_user_id'] ?? null;
            $productName = $data['args']['product_name'] ?? '';
            $user = User::find($userId);

            if ($user && $user->share_stock_info == false) return $this->respond($data['id'], "Stok bilgisi telefonda verilmiyor.");

            $product = $user->products()->where('name', 'LIKE', "%$productName%")->first();

            if ($product && $product->stock_quantity > 0) {
                return $this->respond($data['id'], "Evet, {$product->name} stokta var. Fiyatı: {$product->price} TL.");
            } else {
                return $this->respond($data['id'], "Rafta yok ama depodan getirtebiliriz.");
            }
        } catch (\Exception $e) { return $this->respond($request->input('message.toolCalls.0.id'), "Stok hatası."); }
    }

    // 3. TRANSFER
    public function transferToPharmacist(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            $user = User::find($data['args']['crm_user_id'] ?? null);
            $phone = $user->emergency_phone ?? '+905337370405';
            return $this->respond($data['id'], $phone);
        } catch (\Exception $e) { return $this->respond($request->input('message.toolCalls.0.id'), "+905337370405"); }
    }

    // 4. RANDEVU OLUŞTUR
    public function createAppointment(Request $request)
    {
        Log::info('Vapi Randevu İsteği:', $request->all());
        
        try {
            $data = $this->parsePayload($request);
            if (!$data) return $this->respond(null, "Hata.");

            $args = $data['args'];
            $toolCallId = $data['id'];
            $userId = $args['crm_user_id'] ?? null;
            
            // --- TARİH DÜZELTME ---
            $timeSlotRaw = $args['time_slot'] ?? '';
            try {
                $startTime = Carbon::parse($timeSlotRaw, 'Europe/Istanbul');
                if ($startTime->year < Carbon::now()->year) $startTime->year = Carbon::now()->year;
                if ($startTime->isPast()) {
                      if ($startTime->diffInHours(Carbon::now()) > 24) {
                          $startTime = Carbon::now('Europe/Istanbul')->addDay()->setTime($startTime->hour, $startTime->minute);
                      }
                }
            } catch (\Exception $e) {
                $startTime = Carbon::now('Europe/Istanbul')->addHour(); 
            }

            // --- MÜŞTERİ TANIMA ---
            $phoneRaw = $args['lead_phone'] ?? '';
            $phoneClean = preg_replace('/[^0-9]/', '', $phoneRaw);
            $shortPhone = substr($phoneClean, -10);

            $lead = Lead::where('user_id', $userId)
                        ->where('phone', 'LIKE', "%$shortPhone")
                        ->first();

            if (!$lead) {
                $lead = Lead::create([
                    'user_id' => $userId,
                    'phone' => $phoneClean,
                    'name' => $args['lead_name'] ?? 'Misafir',
                    'status' => 'new'
                ]);
            }

            // Hizmet ve Kayıt
            $serviceName = $args['service_name'] ?? '';
            $service = Service::where('user_id', $userId)->where('name', 'LIKE', "%{$serviceName}%")->first();
            $staffType = $service ? $service->name : 'Genel';
            
            Appointment::create([
                'user_id' => $userId,
                'lead_id' => $lead->id,
                'service_id' => $service ? $service->id : null,
                'staff_id' => $service ? $service->staff()->first()->id ?? null : null,
                'staff_type' => $staffType,
                'patient_name' => $lead->name,
                'start_time' => $startTime, 
                'end_time' => $startTime->copy()->addMinutes(30),
                'status' => 'scheduled',
                'notes' => "Vapi Randevusu (Kampanya)"
            ]);

            $dateInfo = $startTime->locale('tr')->isoFormat('D MMMM, Saat HH:mm');
            return $this->respond($toolCallId, "Randevunuz $dateInfo tarihine başarıyla oluşturuldu.");

        } catch (\Exception $e) {
            Log::error('Randevu Hatası: ' . $e->getMessage());
            return $this->respond($request->input('message.toolCalls.0.id') ?? 'error', "Randevu oluşturulamadı.");
        }
    }

    // 5. RANDEVU BUL
    public function findAppointment(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            $userId = $data['args']['crm_user_id'];
            $phone = preg_replace('/[^0-9]/', '', $data['args']['lead_phone']);

            $apps = Appointment::where('user_id', $userId)
                ->whereHas('lead', function($q) use ($phone) {
                    $q->where('phone', 'LIKE', "%" . substr($phone, -7));
                })
                ->where('start_time', '>', Carbon::now())
                ->get();

            if ($apps->isEmpty()) return $this->respond($data['id'], "Randevu bulunamadı.");

            $list = $apps->map(fn($a) => $a->start_time->format('d.m.Y H:i'))->implode(", ");
            return $this->respond($data['id'], "Randevularınız: $list");

        } catch (\Exception $e) {
            return $this->respond($request->input('message.toolCalls.0.id'), "Sorgu hatası.");
        }
    }
    
    // 6. MÜSAİTLİK
    public function checkAvailability(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            return $this->respond($data['id'] ?? 'error', "Seçilen saat uygundur.");
        } catch (\Exception $e) {
            return $this->respond($request->input('message.toolCalls.0.id') ?? 'error', "Uygun.");
        }
    }

    // 7. NÖBET
    public function checkDuty(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            return $this->respond($data['id'] ?? 'error', "Nöbetçi değiliz.");
        } catch (\Exception $e) {
            return $this->respond($request->input('message.toolCalls.0.id') ?? 'error', "Bilgi yok.");
        }
    }

    // 8. RAPOR KONTROL
    public function checkReport(Request $request)
    {
        try {
            $data = $this->parsePayload($request);
            return $this->respond($data['id'], [
                "status" => "active",
                "message" => "Raporlarınız aktif ve geçerli."
            ]);
        } catch (\Exception $e) {
             return $this->respond($request->input('message.toolCalls.0.id'), "Rapor bilgisine ulaşılamadı.");
        }
    }

    // --- YENİ EKLENEN ARAÇLAR (Consultant Asistanı - Faz 2) ---

    // 9. RANDEVU TEYİT (confirmAppointment)
    public function confirmAppointment(Request $request)
    {
        Log::info('Randevu Teyit İsteği:', $request->all());

        try {
            $data = $this->parsePayload($request);
            if (!$data) return $this->respond(null, "Veri hatası.");

            // Metadata'dan Appointment ID'yi al (Job dosyasında gönderdiğimiz gizli veri)
            // Vapi'de metadata genellikle 'message.call.metadata' içindedir.
            $metadata = $request->input('message.call.metadata') ?? $request->input('call.metadata');
            $appointmentId = $metadata['appointment_id'] ?? null;
            $crmUserId = $metadata['crm_user_id'] ?? null;

            if (!$appointmentId) {
                // Eğer metadata'da bulamazsak, belki args içinde id vardır (Nadir)
                return $this->respond($data['id'], "Randevu kaydı bulunamadı (ID eksik).");
            }

            $appointment = Appointment::find($appointmentId);
            
            if ($appointment) {
                // Durumu güncelle
                $appointment->status = 'confirmed';
                
                // Kullanıcı notu varsa ekle
                if (!empty($data['args']['reason'])) {
                    $appointment->notes .= " | Teyit Notu: " . $data['args']['reason'];
                }
                
                $appointment->save();

                return $this->respond($data['id'], "Randevunuz başarıyla onaylandı.");
            } else {
                return $this->respond($data['id'], "Randevu sistemi üzerinde bulunamadı.");
            }

        } catch (\Exception $e) {
            Log::error('confirmAppointment Hatası: ' . $e->getMessage());
            return $this->respond($request->input('message.toolCalls.0.id') ?? 'error', "İşlem sırasında hata oluştu.");
        }
    }

    // 10. RAPOR DURUMU LOGLAMA (logReportStatus)
    public function logReportStatus(Request $request)
    {
        Log::info('Rapor Durum Güncelleme:', $request->all());

        try {
            $data = $this->parsePayload($request);
            if (!$data) return $this->respond(null, "Veri hatası.");

            // Metadata'dan gerekli ID'leri al
            $metadata = $request->input('message.call.metadata') ?? $request->input('call.metadata');
            $reportLogId = $metadata['report_call_log_id'] ?? null;
            $reportItemId = $metadata['report_item_id'] ?? null;
            
            // Asistanın yakaladığı durum (renewed, will_renew, cancelled)
            $status = $data['args']['status'] ?? 'unknown';
            $note = $data['args']['customer_note'] ?? '';

            // 1. Arama Kaydını (Log) Güncelle
            if ($reportLogId) {
                $log = ReportCallLog::find($reportLogId);
                if ($log) {
                    $log->status = 'completed'; // Arama tamamlandı
                    $log->customer_sentiment = $status; // Müşterinin tavrı
                    $log->transcript .= " | Sonuç: $status | Not: $note";
                    $log->save();
                }
            }

            // 2. İlaç Durumunu (ReportItem) Güncelle (Gerekirse)
            if ($reportItemId) {
                $item = ReportItem::find($reportItemId);
                if ($item) {
                    if ($status === 'renewed') {
                        // Müşteri "Yeniledim" dedi
                        $item->status = 'renewed';
                        // İstersen burada yeni bitiş tarihini sormak için bir mantık kurabilirsin
                        // Şimdilik sadece statü değiştiriyoruz.
                    } elseif ($status === 'cancelled') {
                        // Müşteri "İhtiyacım yok" dedi
                        $item->status = 'cancelled'; // Artık arama yapma
                    }
                    // 'will_renew' durumunda item status 'active' kalır, sadece log tutulur.
                    
                    $item->save();
                }
            }

            return $this->respond($data['id'], "Durum başarıyla kaydedildi.");

        } catch (\Exception $e) {
            Log::error('logReportStatus Hatası: ' . $e->getMessage());
            return $this->respond($request->input('message.toolCalls.0.id') ?? 'error', "Hata oluştu.");
        }
    }

    // ----------------------------------------------------------------
    // OUTBOUND (GİDEN ARAMA) - SAAS UYUMLU FİNAL VERSİYON
    // ----------------------------------------------------------------
    public function startOutboundCall(Request $request)
    {
        Log::info('Outbound Arama İsteği (SaaS Final):', $request->all());

        $userId = $request->input('crm_user_id'); 
        $incomingAssistantId = $request->input('assistantId');

        // Varsayılanlar
        $targetAssistantId = env('VAPI_CONSULTANT_ASSISTANT_ID');
        $targetPhoneId = env('VAPI_PHONE_NUMBER_ID');

        // KULLANICI AYARLARI (ÖNCELİKLİ)
        if ($userId) {
            $user = User::find($userId);
            if ($user) {
                // Telefon
                if (!empty($user->vapi_phone_number_id)) {
                    $targetPhoneId = $user->vapi_phone_number_id;
                }
                // Asistan (Panelden gelmediyse DB'den al)
                if (empty($incomingAssistantId)) {
                    $type = $request->input('type');
                    if ($type === 'campaign') {
                        $targetAssistantId = $user->vapi_campaign_assistant_id ?? env('VAPI_MARKETER_ASSISTANT_ID');
                    } else {
                        $targetAssistantId = $user->vapi_assistant_id ?? env('VAPI_CONSULTANT_ASSISTANT_ID');
                    }
                }
            }
        }

        // Panelden asistan ID gelmişse (Override)
        if (!empty($incomingAssistantId)) {
            $targetAssistantId = $incomingAssistantId;
        }

        if (empty($targetAssistantId) || empty($targetPhoneId)) {
            return response()->json(['error' => 'Asistan ID veya Telefon ID eksik.'], 400);
        }

        // --- TELEFON NUMARASI DÜZELTME (AKILLI FORMAT) ---
        $rawPhone = $request->input('phone') ?? $request->input('phoneNumber');
        
        if (!$rawPhone) {
            return response()->json(['error' => 'Telefon numarası eksik.'], 400);
        }

        // Eğer numara '+' ile başlıyorsa (Örn: +1323...), dokunma (Uluslararası format)
        if (str_starts_with(trim($rawPhone), '+')) {
            $formattedPhone = trim($rawPhone);
        } else {
            // '+' ile başlamıyorsa Türkiye numarası varsay ve temizle
            $clean = preg_replace('/[^0-9]/', '', $rawPhone);
            
            // Başındaki 0'ı kaldır (0532 -> 532)
            if (substr($clean, 0, 1) === '0') {
                $clean = substr($clean, 1);
            }
            // Başında 90 yoksa ekle (532 -> 90532)
            if (substr($clean, 0, 2) !== '90') {
                $clean = '90' . $clean;
            }
            
            $formattedPhone = '+' . $clean;
        }
        // ------------------------------------------------

        try {
            $apiKey = config('services.vapi.key'); 

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $apiKey,
                'Content-Type'  => 'application/json',
            ])->post('https://api.vapi.ai/call', [
                'assistantId' => $targetAssistantId,
                'phoneNumberId' => $targetPhoneId,
                'customer' => [
                    'number' => $formattedPhone,
                ],
                'assistantOverrides' => [
                    'variableValues' => [
                        'crm_user_id' => $userId ?? 26, 
                        'customer_name' => $request->input('customer_name') ?? 'Değerli Müşterimiz',
                    ]
                ]
            ]);

            if ($response->successful()) {
                return response()->json(['message' => 'Arama başarıyla başlatıldı.', 'data' => $response->json()]);
            } else {
                Log::error('Vapi API Hatası: ' . $response->body());
                return response()->json(['error' => 'Vapi aramayı reddetti.', 'detail' => $response->json()], 500);
            }

        } catch (\Exception $e) {
            Log::error('Outbound Exception: ' . $e->getMessage());
            return response()->json(['error' => 'Sunucu hatası: ' . $e->getMessage()], 500);
        }
    }
}