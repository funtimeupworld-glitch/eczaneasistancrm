<?php

namespace App\Models; // <-- Bu satırın doğru olduğundan emin olun

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PatientReport extends Model
{
    use HasFactory;

    protected $table = 'patient_reports';

    protected $fillable = [
        'user_id',
        'lead_id',
        'report_name', 
        'report_number', 
        'doctor_name', 
        'details',
        'expiry_date',
        'reminder_days_before',
        'status',
        'source',
    ];

    /**
     * Bu raporun ait olduğu hasta.
     * (Değişiklik yok)
     */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    /**
     * Bu rapora ait arama kayıtları (loglar).
     * (Değişiklik yok)
     */
    public function callLogs(): HasMany
    {
        return $this->hasMany(ReportCallLog::class);
    }

    /**
     * Bu ana rapora (klasöre) bağlı tüm ilaç kayıtları.
     * GÜNCELLENDİ (FAZ 4.2): Anahtarlar manuel olarak belirtildi.
     */
    public function items(): HasMany
    {
        // 'report_items' tablosundaki 'patient_report_id' sütununu,
        // bu tablodaki ('patient_reports') 'id' sütununa bağla.
        return $this->hasMany(ReportItem::class, 'patient_report_id', 'id');
    }
}