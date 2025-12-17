<?php

namespace App\Models; // <-- HATA BURADAYDI, DÜZELTİLDİ

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReportItem extends Model
{
    use HasFactory;

    protected $table = 'report_items';

    protected $fillable = [
        'user_id',
        'lead_id',
        'patient_report_id',
        'drug_name',
        'barcode', 
        'report_start_date',
        'expiry_date',
        'reminder_days_before',
        'status',
    ];

    /**
     * Bu ilaç kaydının ait olduğu ana rapor (klasör).
     * GÜNCELLENDİ (FAZ 4.2): Anahtarlar manuel olarak belirtildi.
     */
    public function patientReport(): BelongsTo
    {
        // 'patient_report_id' (bu tablodaki) sütununu,
        // 'patient_reports' tablosundaki 'id' sütununa bağla.
        return $this->belongsTo(PatientReport::class, 'patient_report_id', 'id');
    }

    /**
     * Bu ilaç kaydının ait olduğu hasta.
     * GÜNCELLENDİ (FAZ 4.2): Anahtarlar manuel olarak belirtildi.
     */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id', 'id');
    }

    /**
     * Bu ilaç kaydının ait olduğu kullanıcı (eczane).
     * (Değişiklik yok)
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}