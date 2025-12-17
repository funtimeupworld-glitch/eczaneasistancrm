<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

// --- Gerekli Modeller ---
use App\Models\User;
use App\Models\Lead;
use App\Models\CampaignLead;
use App\Models\Service; // <-- YENİ (Service ilişkisi için)

class Campaign extends Model
{
    use HasFactory;

    /**
     * GÜNCELLENDİ (Aşama 2): 'service_id' eklendi.
     */
    protected $fillable = [
        'user_id',
        'vapi_assistant_id',
        'name',
        'subject',
        'campaign_text',
        'scheduled_at',
        'status',
        'service_id', // <-- VAPI'nin hangi randevuyu oluşturacağını bilmesi için eklendi
    ];

    /**
     * Bu kampanya kime ait? (Mevcut kodunuz)
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * YENİ: Bu kampanya hangi hizmet için randevu oluşturuyor?
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id');
    }

    /**
     * Bu kampanyanın arayacağı müşteriler (Leads).
     */
    public function leads(): BelongsToMany
    {
        return $this->belongsToMany(Lead::class, 'campaign_leads')
                    ->withPivot('id', 'status', 'vapi_call_id', 'failure_reason', 'duration_minutes'); 
    }

    /**
     * Kampanya Rapor Kayıtları (Pivot Model)
     */
    public function campaignLeads(): HasMany
    {
        return $this->hasMany(CampaignLead::class);
    }
}