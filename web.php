<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Http; 
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

// Modeller
use App\Models\User;
use App\Models\Appointment; 
use App\Models\Lead; 
use App\Models\Campaign; 
use App\Models\Category;
use App\Models\Product;
use App\Models\CampaignLead;
use App\Models\ReportCallLog;
use App\Models\ReportItem;
use App\Models\Service;
use App\Models\Staff;

// Kontrolcüler
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\AppointmentController; 
use App\Http\Controllers\AdminController; 

// Middleware
use App\Http\Middleware\SuperAdminMiddleware;

/*
|--------------------------------------------------------------------------
| Web Routes (TOKEN BAZLI API YÖNETİMİ)
|--------------------------------------------------------------------------
*/

// 1. ŞİFRE İŞLEMLERİ
Route::post('/api/forgot-password', function (Request $request) { /* ... */ });
Route::post('/api/reset-password', function (Request $request) { /* ... */ });

// 2. GİRİŞ (LOGIN)
Route::post('/api/login-user', function (Request $request) {
    $request->validate([
        'email' => 'required|email',
        'password' => 'required',
    ]);

    $user = User::where('email', $request->email)->first();

    if (!$user || !Hash::check($request->password, $user->password)) {
        throw ValidationException::withMessages(['email' => __('auth.failed')], 401); 
    }

    $user->tokens()->delete();
    $token = $user->createToken('auth_token')->plainTextToken;

    return response()->json([
        'token' => $token,
        'user_id' => $user->id,
        'user_name' => $user->name,
        'message' => 'Giriş başarılı!',
    ], 200);

})->middleware('guest'); 

// 3. ÇIKIŞ (LOGOUT)
Route::post('/api/logout', function (Request $request) {
    if ($request->user()) {
        $request->user()->currentAccessToken()->delete();
    }
    return response()->json(['message' => 'Çıkış yapıldı'], 200);
})->middleware('auth:sanctum');


// 4. KORUMALI ROTALAR (Giriş Yapmış Kullanıcılar İçin)
Route::middleware(['auth:sanctum'])->prefix('api')->group(function () {

    // --- 2FA ---
    Route::post('/auth/send-code', [\App\Http\Controllers\TwoFactorController::class, 'sendCode']);
    Route::post('/auth/verify-code', [\App\Http\Controllers\TwoFactorController::class, 'verifyCode']);

    // --- DASHBOARD İSTATİSTİKLERİ (YENİ EKLENDİ - "0" GÖRÜNME SORUNUNU ÇÖZER) ---
    Route::get('/dashboard/stats', function (Request $request) {
        $userId = $request->user()->id;
        $today = Carbon::today('Europe/Istanbul');

        // Günlük Arama Sayısı (Outbound + Inbound)
        $reportCalls = \App\Models\ReportCallLog::where('user_id', $userId)->whereDate('created_at', $today)->count();
        $campaignCalls = \Illuminate\Support\Facades\DB::table('campaign_leads')
                            ->where('campaign_id', 'IN', function($q) use($userId) {
                                $q->select('id')->from('campaigns')->where('user_id', $userId);
                            })
                            ->whereDate('updated_at', $today)
                            ->where('status', '!=', 'pending')
                            ->count();
                            
        return response()->json([
            'total_calls_today' => $reportCalls + $campaignCalls
        ]);
    });

    // --- DASHBOARD AKTİVİTELERİ (SON İŞLEMLER LİSTESİ) ---
    Route::get('/dashboard/activities', function (Request $request) {
        $userId = $request->user()->id;
        
        // Son 5 Randevu
        $appointments = Appointment::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get()
            ->map(function($a) { 
                return [
                    'type' => 'appointment', 
                    'msg' => "Randevu: {$a->patient_name} ({$a->staff_type})", 
                    'time' => Carbon::parse($a->created_at)->timezone('Europe/Istanbul')->format('H:i')
                ]; 
            });

        // Son 5 Arama
        $calls = \App\Models\ReportCallLog::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get()
            ->map(function($c) { 
                $sentimentIcon = match($c->customer_sentiment) {
                    'olumlu' => '✅',
                    'olumsuz' => '❌',
                    default => '0️⃣'
                };
                return [
                    'type' => 'call', 
                    'msg' => "Görüşme: {$c->customer_number} {$sentimentIcon}", 
                    'time' => Carbon::parse($c->created_at)->timezone('Europe/Istanbul')->format('H:i')
                ]; 
            });

        // Birleştir ve Sırala
        $activities = $calls->merge($appointments)->sortByDesc('time')->take(10)->values();

        return response()->json($activities);
    });

    // --- KULLANICI BİLGİLERİ ---
    Route::get('/user', function (Request $request) {
        $user = User::find($request->user()->id); 
        $userData = $user->toArray();
        $userData['vapi_assistant_id'] = $user->vapi_assistant_id ?? null;
        $userData['vapi_phone_number_id'] = $user->vapi_phone_number_id ?? null;
        $userData['credits_minutes'] = $user->credits_minutes ?? 0;
        $userData['remaining_minutes'] = $user->credits_minutes ?? 0;
        $userData['vapi_campaign_assistant_id'] = $user->vapi_campaign_assistant_id ?? null;
        $userData['vapi_appointment_assistant_id'] = $user->vapi_appointment_assistant_id ?? null;
        return response()->json($userData);
    });
    
    Route::get('/user/credit', function (Request $request) {
        return response()->json(['remaining_minutes' => $request->user()->credits_minutes ?? 0]); 
    });

    // --- ECZANE AYARLARI ---
    Route::put('/settings/profile', [\App\Http\Controllers\AdminController::class, 'updateProfileSettings']);
    Route::get('/duty-rosters', [\App\Http\Controllers\AdminController::class, 'getDutyRosters']);
    Route::post('/duty-rosters', [\App\Http\Controllers\AdminController::class, 'addDutyDate']);
    Route::delete('/duty-rosters/{id}', [\App\Http\Controllers\AdminController::class, 'deleteDutyDate']);

    // --- VAPI ASİSTANLARI LİSTELEME ---
    Route::get('/vapi/assistants', function (Request $request) {
        $user = $request->user();
        $apiKey = config('services.vapi.key') ?? env('VAPI_MASTER_API_KEY'); 

        if (!$apiKey) return response()->json([]);

        $assignedIds = [
            $user->vapi_assistant_id,
            $user->vapi_report_assistant_id,
            $user->vapi_campaign_assistant_id,
            $user->vapi_appointment_assistant_id
        ];
        $uniqueIds = array_unique(array_filter($assignedIds));

        if (empty($uniqueIds)) return response()->json([]);

        $assistantsList = [];
        try {
            foreach ($uniqueIds as $id) {
                $response = Http::withToken($apiKey)->get('https://api.vapi.ai/assistant/' . $id);
                if ($response->successful()) {
                    $data = $response->json();
                    $assistantsList[] = [
                        'id' => $data['id'],
                        'name' => $data['name'] ?? 'İsimsiz Asistan',
                        'crm_user_id' => $user->id 
                    ];
                }
            }
            return response()->json($assistantsList);
        } catch (\Exception $e) {
            return response()->json([]);
        }
    });

    // --- PERSONEL ---
    Route::get('/staff', function (Request $request) {
        $staff = Staff::where('user_id', $request->user()->id)->orderBy('is_active', 'desc')->orderBy('name', 'asc')->get();
        return response()->json($staff);
    });
    Route::post('/staff', function (Request $request) {
        $validated = $request->validate(['name' => 'required','branch' => 'required','email' => 'nullable','phone' => 'nullable','is_active' => 'required']);
        $validated['user_id'] = $request->user()->id;
        $staff = Staff::create($validated);
        return response()->json($staff, 201);
    });
    Route::put('/staff/{staff}', function (Request $request, Staff $staff) {
        if ($staff->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        $staff->update($request->all());
        return response()->json($staff);
    });
    Route::delete('/staff/{staff}', function (Request $request, Staff $staff) {
        if ($staff->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        $staff->delete();
        return response()->json(['message' => 'Silindi']);
    });

    // --- HİZMETLER ---
    Route::get('/services', [ServiceController::class, 'index']);
    Route::post('/services', [ServiceController::class, 'store']);
    Route::put('/services/{service}', [ServiceController::class, 'update']);
    Route::delete('/services/{service}', [ServiceController::class, 'destroy']);
    Route::get('/services/{service}/staff', function (Request $request, Service $service) {
        if ($service->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        return response()->json($service->staff()->where('is_active', true)->get());
    });

    // --- MÜŞTERİLER (LEADS) ---
    Route::get('/leads', function (Request $request) {
        $leads = Lead::with(['staff', 'categories'])->where('user_id', $request->user()->id)->orderBy('created_at', 'desc')->get();
        return response()->json($leads);
    });
    Route::post('/leads', function (Request $request) {
       $validated = $request->validate(['name' => 'required','phone' => 'required','email' => 'nullable','notes' => 'nullable','source' => 'nullable','staff_id' => 'nullable','category_ids' => 'nullable|array']);
       $lead = Lead::create(['user_id' => $request->user()->id, 'name' => $validated['name'], 'phone' => $validated['phone'], 'email' => $validated['email'] ?? null, 'notes' => $validated['notes'] ?? null, 'source' => $validated['source'] ?? 'manual', 'status' => 'new', 'staff_id' => $validated['staff_id'] ?? null]);
       if (!empty($validated['category_ids'])) $lead->categories()->sync($validated['category_ids']);
       return response()->json($lead->load(['staff', 'categories']), 201);
    });
    Route::put('/leads/{lead}', function (Request $request, Lead $lead) {
       if ($lead->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
       $lead->update($request->all());
       if ($request->has('category_ids')) $lead->categories()->sync($request->input('category_ids'));
       return response()->json($lead->load(['staff', 'categories']));
    });
    Route::delete('/leads/{lead}', function (Request $request, Lead $lead) {
       if ($lead->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
       $lead->delete();
       return response()->json(['message' => 'Silindi']);
    });

    // --- KATEGORİLER ---
    Route::get('/categories', function (Request $request) {
        return response()->json(Category::where('user_id', $request->user()->id)->get());
    });
    Route::post('/categories', function (Request $request) {
        $validated = $request->validate(['name' => 'required', 'color' => 'nullable']);
        $cat = Category::create(['user_id' => $request->user()->id, 'name' => $validated['name'], 'color' => $validated['color'] ?? '#3b82f6', 'description' => $request->input('description')]);
        return response()->json($cat, 201);
    });
    Route::delete('/categories/{category}', function (Request $request, Category $category) {
        if ($category->user_id !== $request->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        $category->delete();
        return response()->json(['message' => 'Silindi']);
    });

    // --- STOK YÖNETİMİ (ÜRÜNLER) ---
    Route::get('/products', function (Request $request) {
        $q = $request->user()->products();
        if ($request->has('search')) {
            $term = $request->input('search');
            $q->where(function($sq) use($term) { $sq->where('name', 'LIKE', "%$term%")->orWhere('barcode', 'LIKE', "%$term%"); });
        }
        return response()->json($q->orderBy('created_at', 'desc')->get());
    });
    Route::post('/products', function (Request $request) {
        $validated = $request->validate(['name' => 'required', 'stock_quantity' => 'required|integer', 'price' => 'nullable', 'source' => 'required']);
        $product = $request->user()->products()->create($validated);
        return response()->json($product, 201);
    });
    Route::put('/products/{product}', function (Request $request, Product $product) {
        if ($request->user()->id !== $product->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        $product->update($request->all());
        return response()->json($product);
    });
    Route::delete('/products/{product}', function (Request $request, Product $product) {
        if ($request->user()->id !== $product->user()->id) return response()->json(['error' => 'Yetkisiz'], 403);
        $product->delete();
        return response()->json(null, 204);
    });
    Route::post('/products/bulk-upload', function (Request $request) { /* ... Bulk Upload Kodu ... */ return response()->json(['message' => 'OK']); });


    // --- KAMPANYALAR ---
    Route::get('/campaigns', [\App\Http\Controllers\CampaignController::class, 'index']);
    Route::post('/campaigns', [\App\Http\Controllers\CampaignController::class, 'store']);
    Route::get('/campaigns/{campaign}', [\App\Http\Controllers\CampaignController::class, 'show']);
    Route::put('/campaigns/{campaign}', [\App\Http\Controllers\CampaignController::class, 'update']);
    Route::delete('/campaigns/{campaign}', [\App\Http\Controllers\CampaignController::class, 'destroy']);
    Route::post('/campaigns/{campaign}/start', [\App\Http\Controllers\CampaignController::class, 'start']);
    Route::get('/campaigns/{campaign}/report', [\App\Http\Controllers\CampaignController::class, 'getReportData']);
    Route::get('/campaigns/{campaign}/lead-ids', [\App\Http\Controllers\CampaignController::class, 'getLeadIds']);
    Route::post('/generate-prompt', [\App\Http\Controllers\CampaignController::class, 'generateAiText']);

    // --- RAPORLAR ---
    Route::get('/reports', [ReportController::class, 'index']);
    Route::get('/reports/all-logs', [ReportController::class, 'getAllLogs']);
    Route::get('/reports/logs/{id}', [ReportController::class, 'getLogDetails']);
    Route::post('/reports', [ReportController::class, 'store']);
    Route::delete('/reports/{report}', [ReportController::class, 'destroy']);
    Route::get('/reports/upcoming', [ReportController::class, 'getUpcomingReports']);
    Route::post('/reports/{reportItemId}/call-log', [ReportController::class, 'saveReportCallLog']);
    Route::post('/reports/bulk-upload', [ReportController::class, 'bulkUpload']);
    Route::put('/reports/items/{item}', [ReportController::class, 'updateItem']);
    Route::delete('/reports/items/{item}', [ReportController::class, 'destroyItem']);

    // --- RANDEVULAR ---
    Route::get('/appointments', [\App\Http\Controllers\AppointmentController::class, 'index']);
    Route::post('/appointments', [\App\Http\Controllers\AppointmentController::class, 'store']);
    Route::put('/appointments/{appointment}', [\App\Http\Controllers\AppointmentController::class, 'update']);
    Route::delete('/appointments/{appointment}', [\App\Http\Controllers\AppointmentController::class, 'destroy']);
    Route::post('/appointments/{appointment}/trigger-confirmation', [\App\Http\Controllers\AppointmentController::class, 'triggerConfirmationCall']);
    
    // --- KREDİ ---
    Route::get('/credits/history', [\App\Http\Controllers\CreditController::class, 'index']);

    // --- SÜPER ADMİN ---
    Route::prefix('admin')->middleware(SuperAdminMiddleware::class)->group(function () {
        Route::get('/users', [AdminController::class, 'getAllUsers']); 
        Route::post('/users', [AdminController::class, 'createUser']); 
        Route::get('/users/{user}', [AdminController::class, 'getUserDetails']); 
        Route::put('/users/{user}', [AdminController::class, 'updateUser']); 
        Route::delete('/users/{user}', [AdminController::class, 'deleteUser']);
        Route::post('/users/{user}/impersonate', [AdminController::class, 'impersonateUser']);
    });

}); // AUTH GROUP SONU


// =========================================================================
// 5. VAPI WEBHOOK (GÖRÜŞME KAYITLARI DÜZELTİLDİ)
// =========================================================================
Route::post('/api/vapi/webhook', function (Request $request) {
    $data = $request->all();
    $message = $data['message'] ?? $data; // Bazen direkt root'ta gelir
    $type = $message['type'] ?? 'unknown';

    // Sadece arama bittiğinde çalış
    if ($type === 'call.analysis.end' || $type === 'end-of-call-report') {
        try {
            $call = $message['call'] ?? $data['call'] ?? [];
            if (empty($call)) return response()->json(['status' => 'no_call_data']);

            // User ID Bulma (Metadata öncelikli)
            $userId = $request->query('crm_user_id') 
                   ?? $call['assistant']['metadata']['crm_user_id'] 
                   ?? $call['metadata']['crm_user_id'] 
                   ?? null;

            if (!$userId) return response()->json(['status' => 'no_user_id']);

            $user = \App\Models\User::find($userId);
            if (!$user) return response()->json(['status' => 'user_not_found']);

            // --- 1. SÜRE HESAPLAMA (GARANTİ YÖNTEM) ---
            $durationSeconds = 0;
            if (isset($call['durationSeconds'])) {
                $durationSeconds = $call['durationSeconds'];
            } elseif (isset($call['duration'])) {
                $durationSeconds = $call['duration'];
            } elseif (isset($message['durationSeconds'])) {
                $durationSeconds = $message['durationSeconds'];
            }

            // Dakikaya çevir (Örn: 1.5 dk)
            $durationMinutes = ($durationSeconds > 0) ? round($durationSeconds / 60, 2) : 0.00;

            // --- 2. YÖN BELİRLEME ---
            // Vapi genellikle 'outboundPhoneCall' veya 'inboundPhoneCall' gönderir.
            $callType = $call['type'] ?? 'outboundPhoneCall'; 
            $direction = ($callType === 'inboundPhoneCall') ? 'Gelen' : 'Giden';

            // --- 3. METİN (TRANSCRIPT) ALMA ---
            // Vapi transkripti farklı yerlerde gönderebiliyor, hepsini tara:
            $transcript = $call['transcript'] 
                       ?? $call['artifact']['transcript'] 
                       ?? $message['transcript'] 
                       ?? $message['artifact']['transcript'] 
                       ?? "Konuşma metni oluşturulamadı.";

            // --- 4. ÖZET VE DUYGU ---
            $summary = $message['analysis']['summary'] ?? "Özet yok.";
            $sentiment = 'nötr';
            $booked = false;
            
            // Basit duygu analizi
            $summaryLower = mb_strtolower($summary);
            if (str_contains($summaryLower, 'randevu') && (str_contains($summaryLower, 'oluşturuldu') || str_contains($summaryLower, 'onayladı'))) {
                $sentiment = 'olumlu';
                $booked = true;
            } elseif (str_contains($summaryLower, 'kapattı') || str_contains($summaryLower, 'ilgilenmedi')) {
                $sentiment = 'olumsuz';
            }

            // --- 5. KREDİ DÜŞME ---
            if ($durationMinutes > 0) {
                $user->decrement('credits_minutes', $durationMinutes);
                \App\Models\CreditTransaction::create([
                    'user_id' => $user->id, 
                    'type' => 'usage', 
                    'amount_minutes' => $durationMinutes,
                    'assistant_name' => $call['assistant']['name'] ?? 'Vapi Asistan',
                    'description' => "Görüşme ($direction): " . ($call['customer']['number'] ?? ''),
                ]);
            }

            // --- 6. VERİTABANI GÜNCELLEME ---
            $meta = $call['metadata'] ?? [];
            $vapiCallId = $call['id'];

            // A) Kampanya Araması mı?
            $campLeadId = $meta['campaign_lead_id'] ?? $meta['pivot_id'] ?? null;
            
            if ($campLeadId) {
                $cl = \App\Models\CampaignLead::find($campLeadId);
                if ($cl) {
                    $cl->update([
                        'status' => 'completed', 
                        'summary' => $summary, 
                        'customer_sentiment' => $sentiment, 
                        'appointment_booked' => $booked, 
                        'vapi_call_id' => $vapiCallId,
                        'duration' => $durationMinutes, 
                    ]);
                }
            } 
            // B) Rapor veya Randevu Teyit Araması mı?
            else {
                // Önce ID ile bulmaya çalış
                $existingLog = \App\Models\ReportCallLog::where('vapi_call_id', $vapiCallId)
                                ->orWhere('id', $meta['report_call_log_id'] ?? 0)
                                ->first();

                if ($existingLog) {
                    // VARSA GÜNCELLE
                    $existingLog->update([
                        'status' => 'success',
                        'summary' => $summary,
                        'transcript' => substr($transcript, 0, 60000), // Veritabanı sınırına takılmasın
                        'customer_sentiment' => $sentiment,
                        'duration' => $durationMinutes,
                        'duration_minutes' => $durationMinutes,
                        'direction' => $direction
                    ]);
                } else {
                    // YOKSA YENİ OLUŞTUR (Gelen aramalar buraya düşer)
                    \App\Models\ReportCallLog::create([
                        'user_id' => $user->id,
                        'customer_number' => $call['customer']['number'] ?? 'Gizli',
                        'status' => 'success',
                        'summary' => $summary,
                        'transcript' => substr($transcript, 0, 60000),
                        'customer_sentiment' => $sentiment,
                        'vapi_call_id' => $vapiCallId,
                        'duration' => $durationMinutes,
                        'duration_minutes' => $durationMinutes,
                        'direction' => $direction
                    ]);
                }
            }
            
            return response()->json(['status' => 'success']);

        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Webhook Error: ' . $e->getMessage());
            return response()->json(['error' => 'Internal Error'], 500);
        }
    }
    return response()->json(['status' => 'ignored']);
});

// 6. DEBUG VE TEMİZLİK ROTALARI
Route::get('/refresh-config', function() {
    \Illuminate\Support\Facades\Artisan::call('config:clear');
    \Illuminate\Support\Facades\Artisan::call('cache:clear');
    \Illuminate\Support\Facades\Artisan::call('route:clear');
    return 'Ayarlar Temizlendi.';
});

Route::get('/reset-campaign/{id}', function ($id) {
    \Illuminate\Support\Facades\DB::table('campaign_leads')->where('campaign_id', $id)->update(['status' => 'pending', 'vapi_call_id' => null, 'failure_reason' => null]);
    \App\Models\Campaign::where('id', $id)->update(['status' => 'pending']);
    return "Kampanya $id Sıfırlandı.";
});

Route::get('/force-start-campaign/{id}', function ($id) {
    $c = \App\Models\Campaign::find($id);
    if(!$c) return 'Bulunamadı';
    \Illuminate\Support\Facades\DB::table('campaign_leads')->where('campaign_id', $id)->update(['status' => 'pending']);
    $c->update(['status' => 'processing']);
    \App\Jobs\ProcessCampaignJob::dispatch($c);
    return "Kampanya $id Zorla Başlatıldı.";
});
// --- RANDEVU TEYİDİNİ ZORLA BAŞLAT (DEBUG) ---
Route::get('/force-confirm/{id}', function ($id) {
    $appt = \App\Models\Appointment::find($id);
    if (!$appt) return "Randevu bulunamadı!";
    
    // Kuyruğu bekleme, hemen çalıştır
    \App\Jobs\ProcessAppointmentConfirmation::dispatchSync($appt);
    
    return "Teyit araması (ID: $id) manuel olarak zorla başlatıldı. Telefon çalmalı.";
});

// 7. JOKER ROTA (EN SONDA OLMALI - API HARİÇ)
Route::get('/{any?}', function () {
    if (!file_exists(public_path('index.html'))) {
        return response('index.html bulunamadı.', 404);
    }
    return file_get_contents(public_path('index.html'));
})->where('any', '^(?!api).*$');