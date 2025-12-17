<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Campaign;
use App\Jobs\ProcessCampaignJob;
use Illuminate\Support\Facades\Log;

class RunSingleCampaign extends Command
{
    protected $signature = 'campaign:run-single {id}';
    protected $description = 'Kampanyayı anında işler';

    public function handle()
    {
        $id = $this->argument('id');
        Log::info("RunSingleCampaign: Kampanya {$id} için işçi başladı.");

        $campaign = Campaign::find($id);
        if (!$campaign) {
            Log::error("RunSingleCampaign: Kampanya bulunamadı.");
            return;
        }

        // Job'ı SENKRON (Anında) olarak çalıştır
        try {
            ProcessCampaignJob::dispatchSync($campaign);
            Log::info("RunSingleCampaign: Kampanya {$id} bitti.");
        } catch (\Exception $e) {
            Log::error("RunSingleCampaign Hatası: " . $e->getMessage());
        }
    }
}