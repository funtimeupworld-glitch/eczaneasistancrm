<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

// --- Gerekli Modeller ---
use App\Models\User;
use App\Models\Staff;
// --- BİTİŞ ---

class Service extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 
        'name', 
        'duration_minutes', 
        'price', 
        'is_active'
    ];

    /**
     * Bu hizmet hangi eczaneye (kullanıcıya) ait?
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Bu hizmeti verebilen personeller (Many-to-Many İlişki)
     * Örn: "Cilt Bakımı"nı hem Ayşe hem Fatma yapabilir.
     */
    public function staff(): BelongsToMany
    {
        return $this->belongsToMany(Staff::class, 'service_staff');
    }
}