<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

// --- Gerekli Modeller ---
use App\Models\User;
use App\Models\Appointment;
use App\Models\Campaign;
use App\Models\Category;
use App\Models\CampaignLead;
use App\Models\Staff;
use App\Models\PatientReport; // <-- YENİ EKLENDİ
use App\Models\ReportItem; 
// --- BİTİŞ ---

class Lead extends Model
{
    use HasFactory;

    /**
     * Toplu atamaya izin verilen alanlar (Mass Assignment).
     */
    protected $fillable = [
        'user_id',
        'staff_id',
        'name',
        'phone',
        'email',
        'notes',
        'source',
        'category_name', 
        'interest_level',
        'status', 
    ];

    /**
     * Bu müşterinin ait olduğu kullanıcı (eczane).
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Bu müşteriyi yöneten danışman (Personel).
     */
    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }

    /**
     * Bu müşterinin sahip olduğu tüm randevular.
     */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    /**
     * Bu müşterinin dahil olduğu kampanyalar.
     */
    public function campaigns(): BelongsToMany
    {
        return $this->belongsToMany(Campaign::class, 'campaign_leads')
                    // Migration'daki tüm raporlama sütunları:
                    ->withPivot('id', 'status', 'vapi_call_id', 'failure_reason', 'duration_minutes') 
                    ->withTimestamps(); // created_at/updated_at'i de yönetir
    }

    /**
     * Müşteri Rapor Kayıtları (Pivot Model)
     */
    public function campaignLeads(): HasMany
    {
        return $this->hasMany(CampaignLead::class);
    }
    
    /**
     * Bu müşterinin (Lead) dahil olduğu kategoriler.
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'category_lead');
    }

    /**
     * YENİ EKLENDİ: Bu hastaya (lead) ait tüm raporlar.
     */
    public function patientReports(): HasMany
    {
        return $this->hasMany(PatientReport::class);
    }
    public function reportItems(): HasMany
    {
        return $this->hasMany(ReportItem::class);
    }
}