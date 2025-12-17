<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use App\Models\CampaignLead;
use App\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class CampaignController extends Controller
{
    /**
     * Tüm kampanyaları listele
     */
    public function index(Request $request)
    {
        $campaigns = Campaign::where('user_id', $request->user()->id)
                             ->orderBy('created_at', 'desc')
                             ->get();
        return response()->json($campaigns);
    }

    /**
     * Tek bir kampanyanın detayını getir (Detay Sayfası İçin)
     */
    public function show(Request $request, Campaign $campaign)
    {
        if ($campaign->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        
        // GÜNCELLENDİ: Pivot tablodaki TÜM yeni alanları çekiyoruz
        $campaign->load(['leads' => function($q) {
            $q->withPivot([
                'status', 
                'vapi_call_id', 
                'failure_reason', 
                'customer_sentiment',  // <-- YENİ
                'appointment_booked',  // <-- YENİ
                'summary'              // <-- YENİ
            ]); 
        }]);

        return response()->json($campaign);
    }

    /**
     * Yeni Kampanya Oluştur
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'subject' => 'nullable|string|max:255',
            'vapi_assistant_id' => 'required|string',
            'campaign_text' => 'required|string',
            'scheduled_at' => 'required|date',
            'lead_ids' => 'required|array|min:1', // En az 1 müşteri seçilmeli
        ]);

        DB::beginTransaction();
        try {
            // 1. Kampanyayı Kaydet
            $campaign = new Campaign();
            $campaign->user_id = $request->user()->id;
            $campaign->name = $validated['name'];
            $campaign->subject = $validated['subject'];
            $campaign->vapi_assistant_id = $validated['vapi_assistant_id'];
            $campaign->campaign_text = $validated['campaign_text'];
            $campaign->scheduled_at = Carbon::parse($validated['scheduled_at']);
            $campaign->status = 'draft'; // Başlangıçta taslak
            $campaign->save();

            // 2. Müşterileri Ekle (CampaignLead tablosuna)
            foreach ($validated['lead_ids'] as $leadId) {
                CampaignLead::create([
                    //'user_id' => $request->user()->id, // Senin verdiğin modelde user_id var
                    'campaign_id' => $campaign->id,
                    'lead_id' => $leadId,
                    'status' => 'pending'
                ]);
            }

            DB::commit();
            return response()->json($campaign, 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Kampanya Kayıt Hatası: ' . $e->getMessage());
            return response()->json(['error' => 'Kampanya kaydedilemedi: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Kampanyayı Güncelle
     */
    public function update(Request $request, Campaign $campaign)
    {
        if ($campaign->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        if ($campaign->status !== 'draft') return response()->json(['error' => 'Sadece taslak kampanyalar düzenlenebilir.'], 422);

        $validated = $request->validate([
            'name' => 'required|string',
            'subject' => 'nullable|string',
            'vapi_assistant_id' => 'required|string',
            'campaign_text' => 'required|string',
            'scheduled_at' => 'required|date',
            'lead_ids' => 'nullable|array'
        ]);

        DB::beginTransaction();
        try {
            $campaign->update([
                'name' => $validated['name'],
                'subject' => $validated['subject'],
                'vapi_assistant_id' => $validated['vapi_assistant_id'],
                'campaign_text' => $validated['campaign_text'],
                'scheduled_at' => Carbon::parse($validated['scheduled_at']),
            ]);

            // Müşteri listesini güncelle
            if (isset($validated['lead_ids'])) {
                // Eski listeyi sil
                CampaignLead::where('campaign_id', $campaign->id)->delete();
                
                // Yenilerini ekle
                foreach ($validated['lead_ids'] as $leadId) {
                    CampaignLead::create([
                        // 'user_id' => $request->user()->id, <-- BURADAN DA SİLİNDİ
                        'campaign_id' => $campaign->id,
                        'lead_id' => $leadId,
                        'status' => 'pending'
                    ]);
                }
            }
            DB::commit();
            return response()->json($campaign);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Güncelleme hatası.'], 500);
        }
    }

    /**
     * Kampanyayı Sil
     */
    public function destroy(Request $request, Campaign $campaign)
    {
        if ($campaign->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        
        // Cascade silme ayarlı olduğu için campaign_leads otomatik silinir (Migration'da onDelete cascade varsa)
        // Yoksa manuel silmelisin: CampaignLead::where('campaign_id', $campaign->id)->delete();
        
        $campaign->delete();
        return response()->json(['message' => 'Silindi']);
    }

    /**
     * Yapay Zeka Metin Oluşturma (Simülasyon)
     * Frontend: /api/generate-prompt
     */
    public function generateAiText(Request $request)
    {
        $subject = $request->input('subject') ?? 'Genel Bilgilendirme';
        $campaignName = $request->input('campaign_name') ?? '';

        // NOT: Gerçek bir OpenAI entegrasyonu için buraya API çağrısı eklenmeli.
        // Şimdilik hatayı çözmek ve sistemi çalıştırmak için "Akıllı Şablon" kullanıyoruz.
        
        $prompts = [
            "Merhaba, {$campaignName} kapsamında sizi arıyorum. Eczanemizde {$subject} hakkında yeni bir hizmet başlattık. Müsaitliğiniz varsa detayları aktarmak isterim.",
            "İyi günler, {$subject} konulu bilgilendirme için aradım. Sağlığınız bizim için önemli, bu konuda size özel bir teklifimiz var.",
            "Merhaba, nasılsınız? Eczanemizden {$subject} ile ilgili hatırlatma yapmak istedik. Reçeteniz veya ilaçlarınız hakkında sorunuz var mı?"
        ];

        return response()->json([
            'prompt' => $prompts[array_rand($prompts)] // Rastgele birini seç
        ]);
    }

    
    /**
     * Kampanyayı Başlat (Cron Job'a Gerek Kalmadan - Hostinger Uyumlu)
     */
    public function start(Request $request, Campaign $campaign)
    {
        if ($campaign->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz'], 403);
        }
        
        // 1. Kampanya durumunu güncelle
        $campaign->update(['status' => 'processing']);
        
        // 2. Müşterileri 'pending' yap (Sıfırla)
        \Illuminate\Support\Facades\DB::table('campaign_leads')
            ->where('campaign_id', $campaign->id)
            ->where('status', '!=', 'completed') 
            ->update(['status' => 'pending']);

        // 3. İŞİ ARKA PLANDA BAŞLAT (Tam PHP Yolu İle)
        try {
            // Hostinger için PHP yolu: /usr/bin/php
            $phpBinary = '/usr/bin/php'; 
            $artisanPath = base_path('artisan');
            $command = "$phpBinary $artisanPath campaign:run-single {$campaign->id} > /dev/null 2>&1 &";
            
            // Windows/Linux ayrımı
            if (str_starts_with(php_uname(), "Windows")) {
                pclose(popen("start /B " . $command, "r"));
            } else {
                exec($command);
            }
            
            Log::info("Kampanya {$campaign->id} için arka plan işlemi başlatıldı: $command");
            
            return response()->json(['message' => 'Kampanya aramaları başlatıldı.']);
             
        } catch (\Exception $e) {
             Log::error("Kampanya başlatma hatası: " . $e->getMessage());
             return response()->json(['error' => 'Kampanya başlatılamadı.'], 500);
        }
    }

    /**
     * Kampanya Rapor Verisi (GÜNCELLENMİŞ)
     */
    public function getReportData(Request $request, Campaign $campaign)
    {
        if ($campaign->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);

        // EĞER KAMPANYA "İŞLENİYOR" İSE AMA BEKLEYEN MÜŞTERİ KALMADIYSA -> "TAMAMLANDI" YAP
        // (Bu blok eski kampanyaları otomatik düzeltir)
        $pendingCount = $campaign->leads()->wherePivot('status', 'pending')->count();
        if ($pendingCount === 0 && $campaign->status === 'processing') {
            $campaign->update(['status' => 'completed']);
        }

        // Detaylı Rapor Verisi
        $reportData = CampaignLead::with('lead') 
                                  ->where('campaign_id', $campaign->id)
                                  ->orderBy('updated_at', 'desc')
                                  ->get()
                                  ->map(function($item) {
                                      return [
                                          'id' => $item->lead_id,
                                          'name' => $item->lead->name,
                                          'phone' => $item->lead->phone,
                                          'status' => $item->status,
                                          'vapi_call_id' => $item->vapi_call_id,
                                          'duration_seconds' => $item->duration_seconds, // Saniye bazlı
                                          'summary' => $item->summary,                 // Özet
                                          'customer_sentiment' => $item->customer_sentiment, // Duygu
                                          'appointment_booked' => $item->appointment_booked, // Randevu
                                          'failure_reason' => $item->failure_reason,
                                          'updated_at' => $item->updated_at->format('d.m.Y H:i')
                                      ];
                                  });

        return response()->json($reportData);
    }

    /**
     * Düzenleme Modalı için Seçili Müşteri ID'lerini Getir
     */
    public function getLeadIds(Request $request, Campaign $campaign)
    {
        if ($campaign->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);

        $leadIds = CampaignLead::where('campaign_id', $campaign->id)
                               ->pluck('lead_id'); // Sadece ID listesi [1, 5, 8]

        return response()->json(['lead_ids' => $leadIds]);
    }
}