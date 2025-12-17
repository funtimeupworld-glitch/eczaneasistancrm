<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

use App\Services\VapiService;
use Illuminate\Support\Facades\Log;

class AdminController extends Controller
{
    public function getAllUsers(Request $request)
    {
        $users = User::where('role', '!=', 'super_admin')
                     ->orderBy('name', 'asc')
                     ->get();
                     
        return response()->json($users);
    }

    public function getUserDetails(Request $request, User $user)
    {
        if ($user->isSuperAdmin()) {
            return response()->json(['error' => 'Süper Admin bu panelden düzenlenemez.'], 403);
        }
        return response()->json($user);
    }

    /**
     * Yeni bir Eczacı (User) oluşturur.
     */
    public function createUser(Request $request, VapiService $vapiService)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'credits_minutes' => 'required|numeric|min:0',
            'features' => 'required|array',
            'features.rapor_takip' => 'required|boolean',
            'features.randevu_takvimi' => 'required|boolean',
            
            'vapi_assistant_id' => 'nullable|string|max:255',
            'vapi_report_assistant_id' => 'nullable|string|max:255',
            'vapi_campaign_assistant_id' => 'nullable|string|max:255',
            'vapi_appointment_assistant_id' => 'nullable|string|max:255',
            'vapi_phone_number_id' => 'nullable|string|max:255',
            
            'sip_trunk_host' => 'nullable|string|max:255',
            'sip_trunk_username' => 'nullable|string|max:255',
            'sip_trunk_password' => 'nullable|string|max:255',
        ]);

        $user = new User([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'eczaci',
            'credits_minutes' => $validated['credits_minutes'],
            'features' => $validated['features'],
            
            'sip_trunk_host' => $validated['sip_trunk_host'] ?? null,
            'sip_trunk_username' => $validated['sip_trunk_username'] ?? null,
            'sip_trunk_password' => $validated['sip_trunk_password'] ?? null,
            
            'vapi_assistant_id' => $validated['vapi_assistant_id'] ?? null,
            'vapi_report_assistant_id' => $validated['vapi_report_assistant_id'] ?? null,
            'vapi_campaign_assistant_id' => $validated['vapi_campaign_assistant_id'] ?? null,
            'vapi_appointment_assistant_id' => $validated['vapi_appointment_assistant_id'] ?? null,
            // --- DÜZELTME BURADA: Bu satır eksikti, eklendi ---
            'vapi_phone_number_id' => $validated['vapi_phone_number_id'] ?? null, 
        ]);
        
        $user->save();

        return response()->json($user, 201);
    }

    /**
     * Mevcut bir Eczacıyı günceller.
     */
    public function updateUser(Request $request, User $user, VapiService $vapiService)
    {
        if ($user->isSuperAdmin()) {
            return response()->json(['error' => 'Süper Admin bu panelden düzenlenemez.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'credits_minutes' => 'required|numeric|min:0',
            'features' => 'required|array',
            'features.rapor_takip' => 'required|boolean',
            'features.randevu_takvimi' => 'required|boolean',
            
            'vapi_assistant_id' => 'nullable|string|max:255',
            'vapi_report_assistant_id' => 'nullable|string|max:255',
            'vapi_campaign_assistant_id' => 'nullable|string|max:255',
            'vapi_appointment_assistant_id' => 'nullable|string|max:255',
            'vapi_phone_number_id' => 'nullable|string|max:255',
            
            'sip_trunk_host' => 'nullable|string|max:255',
            'sip_trunk_username' => 'nullable|string|max:255',
            'sip_trunk_password' => 'nullable|string|min:8|max:255',
            'password' => 'nullable|string|min:8|max:255',
        ]);

        $isSipTrigger = !empty($validated['sip_trunk_password']);
        
        if (!empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }
        if ($isSipTrigger) {
            $user->sip_trunk_password = $validated['sip_trunk_password'];
        }
        
        // $user->fill metodu $fillable dizisine bakar. User modelinde vapi_phone_number_id ekli olmalı.
        $user->fill([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'credits_minutes' => $validated['credits_minutes'],
            'features' => $validated['features'],
            
            'vapi_assistant_id' => $validated['vapi_assistant_id'],
            'vapi_report_assistant_id' => $validated['vapi_report_assistant_id'],
            'vapi_campaign_assistant_id' => $validated['vapi_campaign_assistant_id'],
            'vapi_appointment_assistant_id' => $validated['vapi_appointment_assistant_id'],
            'vapi_phone_number_id' => $validated['vapi_phone_number_id'], // Güncelleme burası
            
            'sip_trunk_host' => $validated['sip_trunk_host'],
            'sip_trunk_username' => $validated['sip_trunk_username'],
        ]);
        
        $needsAssistant = empty($user->vapi_assistant_id);

        // Eğer SIP şifresi girildiyse ve henüz asistanı yoksa otomatik oluştur
        if ($isSipTrigger && $needsAssistant) {
            Log::info("Otomatik Vapi Kurulumu Başlatılıyor: User ID {$user->id}");
            try {
                $assistantId = $vapiService->createAssistantForEczaci($user);
                $user->vapi_assistant_id = $assistantId;
                
                $phoneNumberId = $vapiService->registerAndLinkSipTrunk($user, $assistantId);
                $user->vapi_phone_number_id = $phoneNumberId;
                
            } catch (\Exception $e) {
                Log::error("Vapi Otomasyon Hatası: " . $e->getMessage());
                throw ValidationException::withMessages([
                    'sip_trunk_host' => 'Vapi Otomasyon Hatası: ' . $e->getMessage()
                ]);
            }
        }

        $user->save();
        return response()->json($user);
    }

    /**
     * Bir Eczacıyı siler.
     */
    public function deleteUser(Request $request, User $user)
    {
        if ($user->isSuperAdmin()) {
            return response()->json(['error' => 'Süper Admin silinemez.'], 403);
        }
        
        $user->delete();

        return response()->json(['message' => 'Eczacı başarıyla silindi.']);
    }

    // --- ECZANE PROFİL VE NÖBET YÖNETİMİ ---

    public function updateProfileSettings(Request $request)
    {
        $user = $request->user();
        
        $validated = $request->validate([
            'pharmacy_address' => 'nullable|string',
            'public_phone' => 'nullable|string',
            'transfer_phone' => 'nullable|string',
            'sms_originator' => 'nullable|string',
            'assistant_name_custom' => 'nullable|string',
            'share_stock_info' => 'boolean',
            'working_hours' => 'nullable|array',
        ]);

        $user->update($validated);
        
        return response()->json(['message' => 'Eczane ayarları güncellendi.', 'user' => $user]);
    }

    public function getDutyRosters(Request $request)
    {
        $duties = $request->user()
                          ->dutyRosters()
                          ->orderBy('duty_date', 'asc')
                          ->get();
                          
        return response()->json($duties);
    }

    /**
     * Yeni Nöbet Ekle (DÜZELTİLDİ: Validasyon dizisi)
     */
    public function addDutyDate(Request $request)
    {
        $validated = $request->validate([
            'duty_date' => [
                'required', 
                'date',
                Rule::unique('duty_rosters')->where(function ($query) use ($request) {
                    return $query->where('user_id', $request->user()->id);
                }),
            ],
        ]);
        
        $duty = $request->user()->dutyRosters()->create([
            'duty_date' => $validated['duty_date'],
            'start_time' => '19:00', 
            'end_time' => '09:00',   
        ]);
        
        return response()->json($duty, 201);
    }

    public function deleteDutyDate(Request $request, $id)
    {
        $duty = $request->user()->dutyRosters()->findOrFail($id);
        $duty->delete();
        
        return response()->json(['message' => 'Nöbet silindi.']);
    }
    /**
     * SÜPER ADMIN İÇİN: Kullanıcı Yerine Geç (Impersonate)
     */
    public function impersonateUser(Request $request, User $user)
    {
        // Sadece Süper Admin yapabilir
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['error' => 'Yetkisiz işlem.'], 403);
        }

        // Hedef kullanıcının eski tokenlarını silme (Opsiyonel, güvenlik için iyi olabilir)
        // $user->tokens()->delete(); 

        // Hedef kullanıcı adına YENİ bir token oluştur
        $token = $user->createToken('impersonation_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user,
            'message' => "{$user->name} hesabına geçiş yapıldı."
        ]);
    }
}