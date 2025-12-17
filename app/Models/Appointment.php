<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// --- DÜZELTME: EKSİK MODELLER BURAYA EKLENDİ ---
use App\Models\User;
use App\Models\Lead;
use App\Models\Staff; 
use App\Models\Service; // <-- YENİ (Service ilişkisi için)

class Appointment extends Model
{
    use HasFactory;

    /**
     * Hangi alanların API'den doldurulabileceğini belirtir.
     * GÜNCELLENDİ (Aşama 2): 'status' eklendi.
     */
    protected $fillable = [
        'user_id',
        // 'vapi_assistant_id', // Bu sütun sizde olmayabilir, $fillable'da olması gerekmez
        'staff_type', // Bu sütunu Vapi için hizmet adı olarak kullanacağız
        'staff_id', 
        'service_id', 
        'lead_id', 
        'patient_name',
        // 'patient_phone', // Bu bilgi 'lead' (hasta) modelinden geliyor, 'appointments' tablosunda olmasına gerek yok
        'start_time',
        'end_time',
        'notes',
        'status', // <-- VAPI'nin 'pending' olarak ayarlayabilmesi için eklendi
    ];

    /**
     * Bu randevunun ait olduğu kullanıcı (eczane).
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Bu randevunun ait olduğu müşteri (lead).
     */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }

    /**
     * Bu randevunun atandığı personel (Staff).
     */
    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }

    /**
     * YENİ: Bu randevunun ait olduğu hizmet (Service).
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}