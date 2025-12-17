<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\User;
use App\Models\Campaign;
use App\Models\Lead;

class CampaignLead extends Model
{
    use HasFactory;

    /**
     * Modelin ilişkili olduğu tablo.
     */
    protected $table = 'campaign_leads';

    // --- YENİ EKLENDİ: SQL HATASINI DÜZELTME ---
    /**
     * Modelin zaman damgalarını (created_at, updated_at) kullanmadığını belirtir.
     * Bu, "Unknown column 'updated_at'" hatasını çözecektir.
     */
    public $timestamps = false;
    // --- DÜZELTME BİTTİ ---

    protected $fillable = [
        'user_id',
        'campaign_id',
        'lead_id',
        'vapi_call_id',
        'status',
        'failure_reason',
        'duration_minutes',
        'customer_sentiment',
        'appointment_booked',
    ];

    /**
     * Bu rapor kaydının ait olduğu kullanıcı.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Bu rapor kaydının ait olduğu kampanya.
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * Bu rapor kaydının ait olduğu müşteri (Lead).
     */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }
}