<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\VapiController;
use App\Http\Controllers\ReportController;
use App\Models\Appointment;
use Carbon\Carbon;

/*
|--------------------------------------------------------------------------
| VAPI TOOL ROTALARI (CONTROLLER YAPISI)
|--------------------------------------------------------------------------
*/

// 1. ECZANE BİLGİSİ
Route::post('/vapi/tool/get_pharmacy_info', [VapiController::class, 'getPharmacyInfo']);

// 2. STOK KONTROL
Route::post('/vapi/tool/check_stock', [VapiController::class, 'checkStock']);

// 3. TRANSFER
Route::post('/vapi/tool/transfer_to_pharmacist', [VapiController::class, 'transferToPharmacist']);

// 4. RANDEVU OLUŞTURMA
Route::post('/vapi/tool/create_appointment', [VapiController::class, 'createAppointment']);

// 5. RANDEVU BULMA
Route::post('/vapi/tool/find_appointment', [VapiController::class, 'findAppointment']);

// 6. MÜSAİTLİK
Route::post('/vapi/tool/check_availability', [VapiController::class, 'checkAvailability']);

// 7. NÖBET
Route::post('/vapi/tool/check_duty', [VapiController::class, 'checkDuty']);

// 8. RAPOR KONTROL
Route::post('/vapi/tool/check_report', [VapiController::class, 'checkReport']);

// 9. RANDEVU TEYİT
Route::post('/vapi/tool/confirm_appointment', [VapiController::class, 'confirmAppointment']);

// 10. RAPOR DURUMU LOGLAMA
Route::post('/vapi/tool/log_report_status', [VapiController::class, 'logReportStatus']);

// -----------------------------------------------------------

// TETİKLEYİCİLER
Route::post('/reports/call/{item}', [ReportController::class, 'triggerReportCall']);

// GÜNLÜK AKTİVİTE ROTASI
Route::get('/dashboard/activities', function (Request $request) {
    $userId = $request->user()->id;
    
    // Son 10 Randevu
    $appointments = Appointment::where('user_id', $userId)
        ->whereDate('created_at', Carbon::today())
        ->orderBy('created_at', 'desc')
        ->take(5)
        ->get()
        ->map(function($a) { return ['type' => 'appointment', 'msg' => "{$a->patient_name} randevu oluşturdu ({$a->staff_type})", 'time' => $a->created_at->format('H:i')]; });

    // Son 10 Arama
    $calls = \App\Models\ReportCallLog::where('user_id', $userId)
        ->whereDate('created_at', Carbon::today())
        ->orderBy('created_at', 'desc')
        ->take(5)
        ->get()
        ->map(function($c) { return ['type' => 'call', 'msg' => "Görüşme: {$c->customer_number} ({$c->customer_sentiment})", 'time' => $c->created_at->format('H:i')]; });

    // Birleştir ve Sırala
    $activities = $appointments->merge($calls)->sortByDesc('time')->values();

    return response()->json($activities);
})->middleware('auth:sanctum');

// CRM OUTBOUND ARAMA
Route::post('/vapi/start-call', [VapiController::class, 'startOutboundCall']);