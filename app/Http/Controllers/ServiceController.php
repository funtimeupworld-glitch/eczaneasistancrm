<?php

// --- HATA BURADAYDI: "App\Http{" -> "App\Http\Controllers;" ---
namespace App\Http\Controllers; 
// --- DÜZELTME BİTTİ ---

// --- KRİTİK IMPORTLAR ---
use App\Models\Service;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
// --- BİTİŞ ---

// --- HATA BURADAYDI: Controller'ı import etmemiz gerekiyordu ---
// (Controller.php dosyası da 'App\Http\Controllers' namespace'inde olmalı)
use App\Http\Controllers\Controller; 
// --- DÜZELTME BİTTİ ---


class ServiceController extends Controller
{
    /**
     * Tüm hizmetleri ve ilişkili personelleri getirir.
     */
    public function index(Request $request)
    {
        try {
            $services = Service::with('staff') 
                               ->where('user_id', $request->user()->id)
                               ->orderBy('name', 'asc')
                               ->get();

            return response()->json($services);
            
        } catch (\Exception $e) {
            Log::error('Service Index Error: ' . $e->getMessage()); 
            return response()->json(['error' => 'Hizmetler listelenirken sunucu hatası oluştu.'], 500);
        }
    }

    /**
     * Yeni Hizmet Ekleme (ve Personel Atama)
     */
    public function store(Request $request)
    {
        Log::info('Service Store Request Data:', $request->all());

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'duration_minutes' => 'required|integer|min:1',
            'price' => 'nullable|numeric',
            'staff_ids' => 'nullable|array', 
            'staff_ids.*' => 'exists:staff,id' 
        ]);

        try {
            DB::beginTransaction();

            $service = Service::create([
                'user_id' => $request->user()->id,
                'name' => $validated['name'],
                'duration_minutes' => $validated['duration_minutes'],
                'price' => $validated['price'] ?? null,
                'is_active' => true
            ]);

            if (!empty($validated['staff_ids'])) {
                $service->staff()->sync($validated['staff_ids']);
            }

            DB::commit();

            Log::info('Service Created Successfully:', $service->toArray());
            return response()->json($service->load('staff'), 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Service Create Error: ' . $e->getMessage());
            return response()->json(['error' => 'Hizmet oluşturulurken sunucu hatası: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Hizmet Güncelleme
     */
    public function update(Request $request, Service $service)
    {
        if ($service->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'duration_minutes' => 'required|integer|min:1',
            'price' => 'nullable|numeric',
            'is_active' => 'boolean', 
            'staff_ids' => 'nullable|array'
        ]);

        try {
            $service->update($request->only(['name', 'duration_minutes', 'price', 'is_active']));

            if ($request->has('staff_ids')) {
                $service->staff()->sync($request->input('staff_ids'));
            }

            return response()->json($service->load('staff'));

        } catch (\Exception $e) {
            Log::error('Service Update Error: ' . $e->getMessage());
            return response()->json(['error' => 'Güncelleme hatası.'], 500);
        }
    }

    /**
     * Hizmet Silme
     */
    public function destroy(Request $request, Service $service)
    {
        if ($service->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Yetkisiz işlem'], 403);
        }
        $service->delete();
        return response()->json(['message' => 'Hizmet silindi.']);
    }
}