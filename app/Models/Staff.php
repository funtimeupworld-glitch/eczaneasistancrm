<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\Appointment;
use App\Models\Service; // <-- HATA BUYDU. BU SATIR EKSİKTİ.

class Staff extends Model
{
    use HasFactory;

    protected $table = 'staff';

    protected $fillable = [
        'user_id',
        'name',
        'branch',
        'email',
        'phone',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * Bu personelin ait olduğu ana kullanıcı (eczane).
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Bu personele atanan tüm randevular.
     */
    public function appointments(): HasMany
    {
        // 'staff_id' sütunu üzerinden Appointment modeline bağlan
        return $this->many(Appointment::class, 'staff_id');
    }
    
    /**
     * Bu personelin yetkili olduğu işlem türleri.
     */
    public function services(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        // Bu satır artık 'Service::class'ı tanıyacak
        return $this->belongsToMany(Service::class, 'service_staff');
    }
}