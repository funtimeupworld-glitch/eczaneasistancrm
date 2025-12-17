<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\ReportItem;
use App\Jobs\ProcessReportCall;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class CheckReportExpiries extends Command
{
    /**
     * Konsol komutunun adı (imzası).
     */
    protected $signature = 'reports:check-expiries';

    /**
     * Konsol komutunun açıklaması.
     */
    protected $description = 'Süresi yaklaşan İLAÇLARI (ReportItem) kontrol eder, kredisi varsa kuyruğa atar ve işçiyi başlatır.';

    /**
     * Konsol komutunu yürütür.
     */
    public function handle()
    {
        Log::info('[CheckReportExpiries] Otomatik tarama başladı.');
        
        $today = Carbon::today()->toDateString();
        $queuedCount = 0;

        try {
            // 1. Arama Yapılacak İlaçları Bul
            $itemsToCall = ReportItem::where('status', 'active')
                ->whereRaw('DATE_SUB(expiry_date, INTERVAL reminder_days_before DAY) = ?', [$today])
                // User'ı da çekiyoruz ki KREDİ ve YETKİ kontrolü yapalım
                ->with(['lead', 'patientReport', 'user']) 
                ->get();

            if ($itemsToCall->isEmpty()) {
                Log::info('[CheckReportExpiries] Bugün aranacak kimse yok.');
                return 0;
            }

            foreach ($itemsToCall as $item) {
                // KONTROL 1: Hasta telefonu var mı?
                if (empty($item->lead->phone)) {
                    continue;
                }

                // KONTROL 2: Eczanenin (User) bu özelliği kullanma hakkı var mı?
                if ($item->user && !$item->user->canUseFeature('rapor_takip')) {
                    Log::warning("User ID: {$item->user_id} rapor takip yetkisi olmadığı için atlandı.");
                    continue;
                }

                // --- YENİ EKLENEN KISIM (KREDİ KONTROLÜ) ---
                // KONTROL 3: Yeterli Kredisi Var mı? (En az 1 dakika)
                // Eğer credits_minutes null veya 1'den az ise arama yapma.
                if ($item->user && ($item->user->credits_minutes < 1)) {
                    Log::warning("User ID: {$item->user_id} (Hasta: {$item->lead->name}) yetersiz kredi (Mevcut: {$item->user->credits_minutes} dk) nedeniyle atlandı.");
                    continue;
                }
                // --------------------------------------------
                
                // Job'ı Kuyruğa Ekle
                ProcessReportCall::dispatch($item);
                $queuedCount++;
                
                Log::info("Kuyruğa Eklendi: İlaç ID: {$item->id} - Hasta: {$item->lead->name}");
            }

            Log::info("[CheckReportExpiries] Toplam {$queuedCount} adet arama kuyruğa alındı.");

            // ----------------------------------------------------------------
            // OTONOM İŞÇİ TETİKLEYİCİSİ
            // ----------------------------------------------------------------
            if ($queuedCount > 0) {
                $phpBinary = '/usr/bin/php'; 
                $artisanPath = base_path('artisan');

                $command = "{$phpBinary} {$artisanPath} queue:work --stop-when-empty --tries=1 --timeout=120 > /dev/null 2>&1 &";
                
                exec($command);
                
                Log::info("[CheckReportExpiries] İşçi (Worker) tetiklendi ve aramalar başladı.");
            }
            // ----------------------------------------------------------------

            return 0;

        } catch (\Exception $e) {
            Log::error('[CheckReportExpiries] Kritik Hata: ' . $e->getMessage());
            return 1;
        }
    }
}