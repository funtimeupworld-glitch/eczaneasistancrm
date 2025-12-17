<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller; 
use App\Models\PatientReport;
use App\Models\ReportItem;
use App\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\Validator; 

class ReportController extends Controller 
{
    /**
     * YENİ (Aşama 1): Güvenlik Duvarı
     * Bu kontrolcüdeki TÜM fonksiyonlar çalışmadan önce,
     * kullanıcının 'rapor_takip' özelliğine sahip olup olmadığını kontrol et.
     */
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            // 'web.php' zaten 'auth:sanctum' altında olduğundan $request->user() dolu gelmeli.
            if ($request->user() && $request->user()->canUseFeature('rapor_takip')) {
                return $next($request); // Yetkisi var, devam et
            }
            // Yetkisi yok
            return response()->json(['error' => 'Rapor Takip Asistanı modülüne erişim yetkiniz bulunmamaktadır.'], 403);
        });
    }

    /**
     * 'patientReport' ilişkisi manuel yükleniyor.
     * (Değişiklik Yok)
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();

            $items = ReportItem::with('lead')
                ->where('user_id', $user->id)
                ->orderBy('expiry_date', 'asc')
                ->get();

            $patientReports = PatientReport::where('user_id', $user->id)
                ->get()
                ->keyBy('id'); 

            foreach ($items as $item) {
                $item->patientReport = $patientReports->get($item->patient_report_id);
            }
                
            return response()->json($items);

        } catch (\Exception $e) {
            Log::error('ReportItem Index (v4.3) Error: ' . $e->getMessage());
            return response()->json(['error' => 'İlaç raporları listelenirken sunucu hatası.'], 500);
        }
    }

    /**
     * (FAZ 3) Bir hastaya ait tüm 'aktif' veya 'yenilenmiş' ilaç kayıtlarını getirir.
     * (Değişiklik Yok)
     */
    public function getItemsByLead(Request $request, Lead $lead)
    {
        // Not: Bu fonksiyonun yetki kontrolü __construct() tarafından zaten yapıldı.
        if ($lead->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }
        try {
            $items = $lead->reportItems()
                        ->whereIn('status', ['active', 'renewed'])
                        ->orderBy('drug_name', 'asc')
                        ->get();
            return response()->json($items);
        } catch (\Exception $e) {
            Log::error('getItemsByLead Error: ' . $e->getMessage());
            return response()->json(['error' => 'Hastanın ilaçları çekilirken hata oluştu.'], 500);
        }
    }
    /**
     * (YENİ) Mevcut bir ilaç/rapor kalemini günceller.
     */
    public function updateItem(Request $request, ReportItem $item)
    {
        // Yetki Kontrolü
        if ($item->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }

        $validated = $request->validate([
            'drug_name' => 'required|string|max:255',
            'barcode' => 'required|string|max:255',
            'expiry_date' => 'required|date',
            'reminder_days_before' => 'nullable|integer|min:1|max:30', // Hatırlatma süresini de güncelleyebilsin
            'status' => 'required|in:active,completed,cancelled',
        ]);

        try {
            $item->update([
                'drug_name' => $validated['drug_name'],
                'barcode' => $validated['barcode'],
                'expiry_date' => \Carbon\Carbon::parse($validated['expiry_date']),
                'reminder_days_before' => $validated['reminder_days_before'] ?? $item->reminder_days_before,
                'status' => $validated['status'],
            ]);

            return response()->json(['message' => 'İlaç bilgileri güncellendi.', 'item' => $item]);

        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Update Item Error: ' . $e->getMessage());
            return response()->json(['error' => 'Güncelleme sırasında hata oluştu.'], 500);
        }
    }


    /**
     * (FAZ 5) Her zaman YENİ bir PatientReport ve YENİ ReportItem(lar) oluşturur.
     * (Değişiklik Yok)
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'lead_id' => 'required|exists:leads,id', 
            'report_name' => 'required|string|max:255',
            'report_number' => 'nullable|string|max:255',
            'doctor_name' => 'nullable|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.barcode' => 'required|string|max:255',
            'items.*.drug_name' => 'required|string|max:255',
            'items.*.report_start_date' => 'nullable|date',
            'items.*.expiry_date' => 'required|date',
            // YENİ EKLENEN ALAN: Eczacı kaç gün önce aransın istiyor?
            // Eğer boş gelirse varsayılan 3 gün olsun.
            'items.*.reminder_days_before' => 'nullable|integer|min:1|max:30', 
        ]);

        $lead = Lead::findOrFail($validated['lead_id']);
        if ($lead->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }

        DB::beginTransaction();
        try {
            $patientReport = PatientReport::create([
                'user_id' => $request->user()->id,
                'lead_id' => $validated['lead_id'],
                'report_name' => $validated['report_name'],
                'report_number' => $validated['report_number'] ?? null,
                'doctor_name' => $validated['doctor_name'] ?? null,
                'details' => count($validated['items']) . ' adet ilaç içeriyor.',
                'expiry_date' => $validated['items'][0]['expiry_date'], 
                'status' => 'active',
                'source' => 'manual',
            ]);

            foreach ($validated['items'] as $item) {
                ReportItem::create([
                    'user_id' => $request->user()->id,
                    'lead_id' => $validated['lead_id'],
                    'patient_report_id' => $patientReport->id, 
                    'drug_name' => $item['drug_name'],
                    'barcode' => $item['barcode'],
                    'report_start_date' => $item['report_start_date'] ? Carbon::parse($item['report_start_date']) : null,
                    'expiry_date' => Carbon::parse($item['expiry_date']),
                    'status' => 'active',
                    // DÜZELTME BURADA:
                    // Önceden: 'reminder_days_before' => 7, (Sabitti)
                    // Şimdi: Front-end'den geleni al, gelmezse 3 yap.
                    'reminder_days_before' => $item['reminder_days_before'] ?? 3, 
                ]);
            }

            DB::commit();
            
            return response()->json(['message' => 'Rapor ve hatırlatma planı kaydedildi.'], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Rapor Kayıt Hatası: ' . $e->getMessage());
            return response()->json(['error' => 'Sunucu hatası: ' . $e->getMessage()], 500);
        }
    }

    /**
     * (FAZ 2) Sadece bir ilaç kaydını (ReportItem) siler. (Değişiklik yok)
     */
    public function destroyItem(Request $request, ReportItem $item)
    {
        if ($item->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }
        try {
            $item->delete();
            return response()->json(['message' => 'İlaç kaydı başarıyla silindi.']);
        } catch (\Exception $e) {
            Log::error('ReportItem Destroy Error: ' . $e->getMessage());
            return response()->json(['error' => 'İlaç kaydı silinirken bir hata oluştu.'], 500);
        }
    }


    /**
     * (FAZ 2) Bir ana raporu (PatientReport) siler. (Değişiklik yok)
     */
    public function destroy(Request $request, PatientReport $report)
    {
        if ($report->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }
        try {
            $report->delete(); 
            return response()->json(['message' => 'Ana rapor (ve bağlı tüm ilaçlar) başarıyla silindi.']);
        } catch (\Exception $e) {
            Log::error('PatientReport Destroy Error: ' . $e->getMessage());
            return response()->json(['error' => 'Ana rapor silinirken bir hata oluştu.'], 500);
        }
    }
    
    /**
     * (FAZ 8) CSV/Excel'den toplu rapor yükleme. (Değişiklik Yok)
     */
    public function bulkUpload(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'data' => 'required|array|min:1',
            'mappings' => 'required|array',
            'mappings.phone' => 'required|string',
            'mappings.expiry_date' => 'required|string',
            'mappings.drug_name' => 'required|string',
            'mappings.barcode' => 'required|string',
            'mappings.report_name' => 'required|string', 
            // YENİ: Hasta Adı alanı eklendi
            'mappings.patient_name' => 'nullable|string', 
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => 'Eksik sütun eşleştirmesi.'], 422);
        }

        $user = $request->user();
        $data = $request->input('data');
        $map = $request->input('mappings');
        
        $successCount = 0;
        $createdReports = 0;

        DB::beginTransaction();
        try {
            foreach ($data as $row) {
                // Verileri Çek
                $phone = trim($row[$map['phone']] ?? '');
                
                // YENİ: Hasta Adını Excel'den çek, yoksa "Hasta (Tel)" yap
                $patientNameMap = $map['patient_name'] ?? null;
                $patientNameRaw = $patientNameMap ? ($row[$patientNameMap] ?? null) : null;
                $finalPatientName = $patientNameRaw ?: "Hasta ($phone)";

                // ... (Diğer değişken atamaları aynen kalsın: expiryDate, drugName vb.)
                $expiryDateRaw = $row[$map['expiry_date']] ?? null;
                $drugName = $row[$map['drug_name']] ?? 'Bilinmeyen İlaç';
                $barcode = $row[$map['barcode']] ?? '000000';
                $reportNumber = isset($map['report_number']) ? ($row[$map['report_number']] ?? null) : null;
                $reportName = $row[$map['report_name']] ?? 'Genel Rapor';
                $doctorName = isset($map['doctor_name']) ? ($row[$map['doctor_name']] ?? null) : null;

                if (empty($phone) || empty($expiryDateRaw)) continue;

                // Müşteriyi Bul veya Oluştur
                $lead = Lead::where('user_id', $user->id)->where('phone', $phone)->first();
                
                if (!$lead) {
                    $lead = Lead::create([
                        'user_id' => $user->id,
                        'phone' => $phone,
                        'name' => $finalPatientName, // ARTIK GERÇEK İSİM KAYDEDİLİYOR
                        'source' => 'csv_bulk_smart',
                        'status' => 'new'
                    ]);
                } else {
                    // İstersen mevcut hastanın ismini de güncelleyebilirsin:
                    // if ($patientNameRaw && $lead->name !== $patientNameRaw) $lead->update(['name' => $patientNameRaw]);
                }

                // 3. TARİH FORMATLAMA (Excel tarih hatalarını önlemek için)
                try {
                    $expiryDate = Carbon::parse($expiryDateRaw);
                } catch (\Exception $e) {
                    continue; // Tarih bozuksa atla
                }

                // 4. ANA RAPORU BUL VEYA OLUŞTUR (Gruplama Mantığı)
                // Eğer Rapor Numarası varsa ona göre, yoksa Rapor Adı + Tarih kombinasyonuna göre grupla
                $reportQuery = PatientReport::where('user_id', $user->id)
                                            ->where('lead_id', $lead->id);

                if (!empty($reportNumber)) {
                    $reportQuery->where('report_number', $reportNumber);
                } else {
                    // Rapor numarası yoksa, aynı gün biten aynı isimli raporu bulmaya çalış
                    $reportQuery->where('report_name', $reportName)
                                ->whereDate('expiry_date', $expiryDate->format('Y-m-d'));
                }

                $patientReport = $reportQuery->first();

                if (!$patientReport) {
                    // Yeni Ana Rapor Oluştur
                    $patientReport = PatientReport::create([
                        'user_id' => $user->id,
                        'lead_id' => $lead->id,
                        'report_name' => $reportName,
                        'report_number' => $reportNumber,
                        'doctor_name' => $doctorName, // Doktor adı buradan gelir
                        'details' => 'Toplu yükleme ile oluşturuldu.',
                        'expiry_date' => $expiryDate,
                        'status' => 'active',
                        'source' => 'csv_bulk_smart',
                    ]);
                    $createdReports++;
                } else {
                    // Mevcut raporu güncelle (Eğer doktor adı boşsa ve şimdi geldiyse doldur)
                    if (empty($patientReport->doctor_name) && !empty($doctorName)) {
                        $patientReport->update(['doctor_name' => $doctorName]);
                    }
                }

                // 5. İLACI (ITEM) EKLE
                // Mükerrer ilaç eklemeyi önle (Aynı rapora aynı barkodlu ilaç eklenmesin)
                $existingItem = ReportItem::where('patient_report_id', $patientReport->id)
                                          ->where('barcode', $barcode)
                                          ->exists();

                if (!$existingItem) {
                    ReportItem::create([
                        'user_id' => $user->id,
                        'lead_id' => $lead->id,
                        'patient_report_id' => $patientReport->id,
                        'drug_name' => $drugName,
                        'barcode' => $barcode,
                        'expiry_date' => $expiryDate,
                        'status' => 'active',
                        'reminder_days_before' => 3, // Varsayılan hatırlatma
                    ]);
                    $successCount++;
                }
            } 

            DB::commit();
            
            return response()->json([
                'message' => "İşlem tamamlandı. $createdReports yeni rapor dosyası açıldı ve toplam $successCount adet ilaç eklendi."
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('[bulkUpload] Smart Error: ' . $e->getMessage());
            return response()->json(['error' => 'Yükleme hatası: ' . $e->getMessage()], 500);
        }
    }

    /**
     * (YENİ) Tüm arama kayıtlarını geçmişten günümüze listeler.
     * Transkript ve Özet detaylarıyla birlikte.
     */
    public function getAllLogs(Request $request)
    {
        try {
            $logs = \App\Models\ReportCallLog::with(['patientReport.lead'])
                ->where(function($query) use ($request) {
                    // 1. Yöntem: Rapor üzerinden bana bağlı olanlar
                    $query->whereHas('patientReport', function($q) use ($request) {
                        $q->where('user_id', $request->user()->id);
                    })
                    // 2. Yöntem: Direkt bana bağlı olanlar (Gelen Aramalar)
                    ->orWhere('user_id', $request->user()->id);
                })
                ->orderBy('created_at', 'desc')
                ->take(100)
                ->get();

            return response()->json($logs);

        } catch (\Exception $e) {
            Log::error('Log Listeleme Hatası: ' . $e->getMessage());
            return response()->json(['error' => 'Arama geçmişi yüklenemedi.'], 500);
        }
    }
    /**
     * Tek bir görüşme kaydının detayını getirir.
     */
    public function getLogDetails(Request $request, $id)
    {
        try {
            $log = \App\Models\ReportCallLog::with(['patientReport.lead'])
                ->where('id', $id)
                ->where('user_id', $request->user()->id) // Güvenlik: Sadece kendi kaydını görebilsin
                ->firstOrFail();

            return response()->json($log);

        } catch (\Exception $e) {
            return response()->json(['error' => 'Kayıt bulunamadı veya yetkiniz yok.'], 404);
        }
    }
    /**
     * (YENİ) Manuel Rapor Hatırlatma Araması Tetikleyici
     * "Fire-and-Forget" Worker sistemi ile çalışır.
     */
    public function triggerReportCall(Request $request, $itemId)
    {
        // 1. İlacı Bul
        $item = ReportItem::with('lead')->find($itemId);

        if (!$item) {
            return response()->json(['error' => 'İlaç kaydı bulunamadı.'], 404);
        }

        // 2. Yetki Kontrolü
        if ($item->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }

        // 3. Telefon Kontrolü
        if (empty($item->lead->phone)) {
            return response()->json(['error' => 'Hastanın telefon numarası yok.'], 422);
        }

        try {
            // 4. Job'ı Kuyruğa Ekle
            \App\Jobs\ProcessReportCall::dispatch($item);
            
            Log::info("Rapor Araması Kuyruğa Alındı. Item ID: {$item->id}");

            // ---------------------------------------------------------------------
            // 5. OTONOM İŞÇİ (WORKER) TETİKLEYİCİSİ
            // Randevu sistemindeki ile aynı mantık
            // ---------------------------------------------------------------------
            
            $phpBinary = '/usr/bin/php'; 
            $artisanPath = base_path('artisan');

            // --stop-when-empty: İş bitince kapan
            // --timeout=60: Takılı kalma
            $command = "{$phpBinary} {$artisanPath} queue:work --stop-when-empty --tries=1 --timeout=60 > /dev/null 2>&1 &";
            
            exec($command);
            
            // ---------------------------------------------------------------------

            return response()->json(['message' => 'Rapor hatırlatma araması başlatıldı.']);

        } catch (\Exception $e) {
            Log::error('triggerReportCall Hata: ' . $e->getMessage());
            return response()->json(['error' => 'Arama başlatılırken hata: ' . $e->getMessage()], 500);
        }
    }


}