<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

// --- KAMPANYA VE YENİ RAPOR KOMUTLARI EKLENDİ ---
use App\Console\Commands\ScheduleCampaignCalls;
use App\Console\Commands\CheckReportExpiries; // <-- YENİ EKLENDİ

class Kernel extends ConsoleKernel
{
    /**
     *Uygulamanızdaki Artisan komutlarını tanımlayın.
     */
    protected $commands = [
        Commands\CheckReportExpiries::class,
    ];

    /**
     * Görevlerin zamanlamasını tanımlayın.
     */
    protected function schedule(Schedule $schedule): void
    {
        // Rapor kontrolünü her gün saat 12:00'da çalıştır.
        // timezone('Europe/Istanbul') ile Türkiye saatini garantiye alıyoruz.
        $schedule->command('reports:check-expiries')
                 ->dailyAt('12:00')
                 ->timezone('Europe/Istanbul')
                 ->withoutOverlapping(); // Eğer önceki işlem bitmediyse yenisini başlatma
    }

    /**
     * Register the commands for the application.
     *
     * @return void
     */
    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        require base_path('routes/console.php');
    }
}