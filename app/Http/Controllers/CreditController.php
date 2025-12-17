<?php

namespace App\Http\Controllers;

use App\Models\CreditTransaction;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class CreditController extends Controller
{
    /**
     * İstatistikler, Grafikler ve İşlem Geçmişi
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $query = CreditTransaction::where('user_id', $user->id);

        // --- FİLTRELEME ---
        if ($request->has('assistant') && $request->input('assistant') !== 'all') {
            $query->where('assistant_name', $request->input('assistant'));
        }
        
        if ($request->has('date_start') && $request->input('date_start')) {
            $query->whereDate('created_at', '>=', $request->input('date_start'));
        }
        
        if ($request->has('date_end') && $request->input('date_end')) {
            $query->whereDate('created_at', '<=', $request->input('date_end'));
        }

        // Verileri çek (Sayfalama olmadan önce istatistik için klonla)
        $statsQuery = clone $query;
        
        // --- GRAFİK VERİLERİ HAZIRLAMA ---
        
        // 1. Günlük Kullanım Grafiği (Son 30 gün veya filtrelenen tarih)
        $dailyUsage = $statsQuery->clone()
            ->where('type', 'usage')
            ->selectRaw('DATE(created_at) as date, SUM(amount_minutes) as total')
            ->groupBy('date')
            ->orderBy('date', 'asc')
            ->get();

        // 2. Kampanya Bazlı Pasta Grafik
        $campaignUsage = $statsQuery->clone()
            ->where('type', 'usage')
            ->whereNotNull('campaign_id')
            ->with('campaign:id,name') // Kampanya adını al
            ->selectRaw('campaign_id, SUM(amount_minutes) as total')
            ->groupBy('campaign_id')
            ->get()
            ->map(function($item) {
                return [
                    'name' => $item->campaign ? $item.campaign->name : 'Silinmiş Kampanya',
                    'value' => (float)$item->total
                ];
            });

        // 3. Kart Bilgileri
        $totalUsed = $statsQuery->clone()->where('type', 'usage')->sum('amount_minutes');
        $totalAdded = $statsQuery->clone()->where('type', 'deposit')->sum('amount_minutes');
        
        // Tablo Verisi (En son işlemler en üstte)
        $transactions = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'balance' => $user->credits_minutes, // Güncel Bakiye
            'total_used' => $totalUsed,
            'total_added' => $totalAdded,
            'transactions' => $transactions,
            'chart_daily' => $dailyUsage,
            'chart_campaign' => $campaignUsage,
            'unique_assistants' => CreditTransaction::where('user_id', $user->id)->whereNotNull('assistant_name')->distinct()->pluck('assistant_name')
        ]);
    }

    /**
     * Manuel Kredi Ekleme (Admin veya Test İçin)
     * Veya Webhook tetiklendiğinde burası çağrılabilir (Private metod olarak)
     */
    public function addCredit(Request $request)
    {
        // Bu fonksiyonu sadece test amaçlı veya admin panelinden çağırabilirsin.
        // Gerçek sistemde ödeme sonrası çalışır.
        // ...
    }
}