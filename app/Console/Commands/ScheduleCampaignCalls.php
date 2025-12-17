<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Campaign;
use App\Jobs\ProcessCampaignJob; // Oluşturduğumuz Job
use Carbon\Carbon;

class ScheduleCampaignCalls extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'campaigns:schedule';

    /**
     * The console command description.
     */
    protected $description = 'Zamanı gelmiş ve beklemede olan kampanyaları bulur ve arama işlerini (Job) başlatır.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Kampanya zamanlayıcı çalıştı...');

        // 1. Durumu 'pending' OLAN ve Planlanma Zamanı (scheduled_at) GEÇMİŞ olan kampanyaları bul
        $campaignsToRun = Campaign::where('status', 'pending')
                                  ->where('scheduled_at', '<=', Carbon::now())
                                  ->get();

        if ($campaignsToRun->isEmpty()) {
            $this->info('Çalıştırılacak yeni kampanya bulunamadı.');
            return;
        }

        foreach ($campaignsToRun as $campaign) {
            $this->info("Kampanya işleniyor: {$campaign->name} (ID: {$campaign->id})");

            // 2. Kampanyanın durumunu 'in_progress' (işleniyor) olarak güncelle
            $campaign->status = 'in_progress';
            $campaign->save();

            // 3. Bu kampanya için aramaları başlatacak olan Job'ı (işçi) kuyruğa gönder
            ProcessCampaignJob::dispatch($campaign);
        }

        $this->info('Tüm kampanyalar kuyruğa eklendi.');
    }
}