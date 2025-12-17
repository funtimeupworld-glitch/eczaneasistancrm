<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

// --- GÜVENLİ ŞİFRELEME İÇİN ---
use Illuminate\Database\Eloquent\Casts\Attribute;

// --- TÜM İLİŞKİLER İÇİN IMPORT'LAR (Sizden Gelen) ---
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\Lead;
use App\Models\Appointment;
use App\Models\Campaign;
use App\Models\Category;
use App\Models\Product;
use App\Models\PatientReport; // Bu modelin adı 'PatientReport' mu emin olun, sizde 'patientReports' idi
// --- BİTİŞ ---


class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     * * GÜNCELLENDİ: "Master Hesap" mimarisine göre düzenlendi.
     * 'vapi_api_key' ve 'remaining_minutes' kaldırıldı.
     * Yeni 'credits_minutes' ve SIP alanları eklendi.
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'phone_number', 
        'role',
        'pharmacy_address',
        'public_phone',
        'transfer_phone',
        'sms_originator',
        'assistant_name_custom',
        'share_stock_info',
        'working_hours',
        'features', 
        'credits_minutes',      
        'vapi_assistant_id',    
        'vapi_report_assistant_id',        
        'vapi_campaign_assistant_id',      
        'vapi_appointment_assistant_id',
        // 👇 BU SATIR ÇOK ÖNEMLİ, BUNSUZ KAYIT OLMAZ 👇
        'vapi_phone_number_id',
        // 👆 EĞER BU YOKSA, YAZDIĞIN TELEFON ID SİLİNİR 👆
        'sip_trunk_host',
        'sip_trunk_username',
        'sip_trunk_password',
    ];
    protected $casts = [
    'working_hours' => 'array', // JSON verisini otomatik diziye çevirir
    'share_stock_info' => 'boolean',
    // ...
    ];
    
    /**
     * The attributes that are hidden for serialization.
     *
     * GÜNCELLENDİ: Hassas SIP bilgileri gizlendi.
     */
    protected $hidden = [
        'password',
        'remember_token',

        // --- YENİ GİZLENEN ALANLAR ---
        'sip_trunk_username',
        'sip_trunk_password',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * GÜNCELLENDİ: 'remaining_minutes' kaldırıldı, 'credits_minutes' eklendi.
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'features' => 'array', // Sizde vardı, korundu
            
            // Küsüratlı dakikaları (örn: 1.5 dk) tutabilmek için decimal:2
            'credits_minutes' => 'decimal:2', 
        ];
    }

    // --- YENİ (FAZ 0): NETGSM (SIP) BİLGİLERİNİ ŞİFRELEME ---

    /**
     * Netgsm kullanıcı adını her zaman şifreleyerek kaydet ve 
     * ihtiyaç olduğunda şifresini çözerek kullan.
     */
    protected function sipTrunkUsername(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? decrypt($value) : null,
            set: fn (?string $value) => $value ? encrypt($value) : null,
        );
    }

    /**
     * Netgsm şifresini her zaman şifreleyerek kaydet ve
     * ihtiyaç olduğunda şifresini çözerek kullan.
     */
    protected function sipTrunkPassword(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? decrypt($value) : null,
            set: fn (?string $value) => $value ? encrypt($value) : null,
        );
    }

    // --- BİTİŞ: ŞİFRELEME ---


    // --- SİZİN MEVCUT ROL FONKSİYONLARINIZ (Değişiklik Yok) ---
    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }
    public function canUseFeature(string $featureName): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }
        if (empty($this->features)) {
            return false;
        }
        return $this->features[$featureName] ?? false;
    }
    // İlişki: Nöbetler
    public function dutyRosters()
    {
        return $this->hasMany(DutyRoster::class);
    }
    // --- BİTİŞ: ROL FONKSİYONLARI ---


    // --- SİZİN MEVCUT İLİŞKİLERİNİZ (Değişiklik Yok) ---
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class);
    }
    
    public function campaigns(): HasMany
    {
        return $this->hasMany(Campaign::class);
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }
    
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function patientReports(): HasMany
    {
        // Not: Yukarıda 'use App\Models\PatientReport;' ekledim.
        // Eğer model adı farklıysa orayı düzeltmeniz gerekebilir.
        return $this->hasMany(PatientReport::class);
    }

}