<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Lead;
use App\Models\Service;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Jobs\ProcessAppointmentConfirmationCall; 

class AppointmentController extends Controller
{
    /**
     * YENİ (Aşama 1): Güvenlik Duvarı
     * Bu kontrolcüdeki TÜM fonksiyonlar çalışmadan önce,
     * kullanıcının 'randevu_takvimi' özelliğine sahip olup olmadığını kontrol et.
     */
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            if ($request->user() && $request->user()->canUseFeature('randevu_takvimi')) {
                return $next($request); // Yetkisi var, devam et
            }
            // Yetkisi yok
            return response()->json(['error' => 'Randevu Takvimi modülüne erişim yetkiniz bulunmamaktadır.'], 403);
        });
    }

    /**
     * Tüm randevuları listeler.
     * (Değişiklik Yok)
     */
    /**
     * Tüm randevuları listeler (RENKLENDİRME EKLENDİ).
     */
    public function index(Request $request)
    {
        try {
            $query = Appointment::with(['lead', 'staff'])->where('user_id', $request->user()->id);

            if ($request->has('service_id') && $request->input('service_id') !== 'all') {
                $query->where('service_id', $request->input('service_id'));
            }

            if ($request->has('staff_id') && $request->input('staff_id') !== 'all') {
                $query->where('staff_id', $request->input('staff_id'));
            }

            // Verileri çekiyoruz
            $appointments = $query->orderBy('start_time', 'desc')->get();

            // HER RANDEVUYA RENK ATAMASI YAPIYORUZ
            $appointments->transform(function($app) {
                // Varsayılan (Manuel) = Mavi
                $color = '#3b82f6'; 
                $textColor = '#ffffff';

                if ($app->status == 'confirmed') {
                    // Teyit Edildi = Yeşil
                    $color = '#10b981'; 
                } elseif ($app->status == 'cancelled') {
                    // İptal = Kırmızı/Gri
                    $color = '#ef4444'; 
                } else {
                    // Eğer henüz 'scheduled' ise ama Vapi oluşturduysa = Turuncu
                    // (Notlarda 'Vapi' kelimesi geçiyorsa bunu anlarız)
                    if (str_contains($app->notes, 'Vapi')) {
                        $color = '#f59e0b';
                    }
                }

                // Front-end'in anlayacağı formatta ekliyoruz
                $app->color = $color;
                $app->backgroundColor = $color; // FullCalendar desteği için
                $app->borderColor = $color;
                $app->textColor = $textColor;
                
                return $app;
            });

            return response()->json($appointments);

        } catch (\Exception $e) {
            Log::error('GET /appointments HATA: ' . $e->getMessage());
            return response()->json(['error' => 'Randevu verisi çekilirken bir hata oluştu: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Yeni bir randevu kaydeder.
     * (Değişiklik Yok)
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'lead_id' => 'required|exists:leads,id', 
                'patient_name' => 'required|string', 
                'service_id' => 'required|exists:services,id', 
                'staff_type' => 'required|string', 
                'staff_id' => 'nullable|exists:staff,id', 
                'start_time' => 'required|date',
                'end_time' => 'required|date|after:start_time',
                'notes' => 'nullable|string',
            ]);

            $appointment = new Appointment();
            $appointment->user_id = $request->user()->id;
            $appointment->lead_id = $validated['lead_id'];
            $appointment->staff_id = $validated['staff_id'] ?? null; 
            $appointment->service_id = $validated['service_id'];
            $appointment->staff_type = $validated['staff_type']; 
            $appointment->patient_name = $validated['patient_name'];
            $appointment->start_time = Carbon::parse($validated['start_time']);
            $appointment->end_time = Carbon::parse($validated['end_time']);
            $appointment->notes = $validated['notes'] ?? '';
            $appointment->status = 'scheduled'; 
            $appointment->save();

            return response()->json($appointment->load(['lead', 'staff']), 201); 

        } catch (\Exception $e) {
            Log::error('Appointment Save Error: ' . $e->getMessage());
            return response()->json(['message' => 'Randevu kaydedilirken hata: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Mevcut bir randevuyu günceller.
     * (Değişiklik Yok)
     */
    public function update(Request $request, Appointment $appointment)
    {
        if ($appointment->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem'], 403);
        }

        try {
            $validated = $request->validate([
                'lead_id' => 'required|exists:leads,id', 
                'patient_name' => 'required|string', 
                'service_id' => 'required|exists:services,id', 
                'staff_type' => 'required|string', 
                'staff_id' => 'nullable|exists:staff,id', 
                'start_time' => 'required|date',
                'end_time' => 'required|date|after:start_time',
                'notes' => 'nullable|string',
            ]);

            $appointment->lead_id = $validated['lead_id'];
            $appointment->staff_id = $validated['staff_id'] ?? null; 
            $appointment->service_id = $validated['service_id'];
            $appointment->staff_type = $validated['staff_type']; 
            $appointment->patient_name = $validated['patient_name'];
            $appointment->start_time = Carbon::parse($validated['start_time']);
            $appointment->end_time = Carbon::parse($validated['end_time']);
            $appointment->notes = $validated['notes'] ?? '';
            
            $appointment->save();

            return response()->json($appointment->load(['lead', 'staff'])); 

        } catch (\Exception $e) {
            Log::error('Appointment Update Error: ' . $e->getMessage());
            return response()->json(['message' => 'Randevu güncellenirken hata: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Bir randevuyu siler (iptal eder).
     * (Değişiklik Yok)
     */
    public function destroy(Request $request, Appointment $appointment)
    {
        if ($appointment->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem'], 403);
        }

        try {
            $appointment->delete();
            return response()->json(['message' => 'Randevu başarıyla iptal edildi.']);
            
        } catch (\Exception $e) {
            Log::error('Appointment Destroy Error: ' . $e->getMessage());
            return response()->json(['message' => 'Randevu iptal edilirken hata: ' . $e->getMessage()], 500);
        }
    }

    /**
     * (Aşama 3) Bir randevu için manuel olarak teyit aramasını tetikler.
     * GÜNCELLENDİ: ARTIK ARKA PLANDA WORKER'I OTOMATİK BAŞLATIYOR.
     */
    public function triggerConfirmationCall(Request $request, Appointment $appointment)
    {
        if ($appointment->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem'], 403);
        }

        if (in_array($appointment->status, ['confirmed', 'cancelled'])) {
             return response()->json(['error' => 'Bu randevu zaten sonuçlanmış (Onaylanmış veya İptal Edilmiş).'], 422);
        }
        
        $appointment->loadMissing('lead'); 
        if (empty($appointment->lead->phone)) {
             return response()->json(['error' => 'Bu hastanın bir telefon numarası kayıtlı değil.'], 422);
        }

        try {
            // 1. İşi veritabanı kuyruğuna ekle
            ProcessAppointmentConfirmationCall::dispatch($appointment);
            
            Log::info("Manuel Teyit Araması Kuyruğa Alındı. Randevu ID: {$appointment->id}");

            // ---------------------------------------------------------------------
            // 2. OTONOM İŞÇİ (WORKER) TETİKLEYİCİSİ - DÜZELTİLDİ
            // ---------------------------------------------------------------------
            
            $phpBinary = '/usr/bin/php'; 
            $artisanPath = base_path('artisan');

            // DÜZELTME: --time-limit parametresi kaldırıldı.
            // --timeout=60 : Bir iş en fazla 60 saniye sürsün (Vapi cevabı için yeterli)
            // --stop-when-empty : Kuyruk bitince işçi kendini kapatsın.
            
            $command = "{$phpBinary} {$artisanPath} queue:work --stop-when-empty --tries=1 --timeout=60 > /dev/null 2>&1 &";
            
            exec($command);

            // ---------------------------------------------------------------------

            return response()->json(['message' => 'Sesli Asistan teyit araması başlatıldı.']);

        } catch (\Exception $e) {
            Log::error('triggerConfirmationCall Hata: ' . $e->getMessage());
            return response()->json(['error' => 'Teyit araması başlatılırken hata oluştu: ' . $e->getMessage()], 500);
        }
    }
}