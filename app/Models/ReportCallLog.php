<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReportCallLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 
        'patient_report_id',
        'customer_number',
        'status',
        'failure_reason',
        'transcript',
        'summary',
        'customer_sentiment', // <-- EKLENDİ (Duygu durumu için)
        'direction',          // <-- EKLENDİ (Gelen/Giden yönü için)
        'duration',           // <-- EKLENDİ (Süre için - Webhook bunu kullanıyor)
        'duration_minutes',   // <-- MEVCUT (Yedek olarak kalsın)
        'vapi_call_id',
        'recording_url'
    ];

    /**
     * Bu arama kaydı hangi ana rapora ait?
     */
    public function patientReport(): BelongsTo
    {
        return $this->belongsTo(PatientReport::class);
    }
}