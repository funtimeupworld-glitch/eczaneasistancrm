<?php

// --- DÜZELTME: 'namespace App' 'App\Models' OLARAK DEĞİŞTİRİLDİ ---
namespace App\Models; 

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

// --- DÜZELTME: 'use App\Models\User' ve 'Lead' EKLENDİ ---
use App\Models\User;
use App\Models\Lead;

class Category extends Model
{
    use HasFactory;

    /**
     * Toplu atamaya izin verilen alanlar (Mass Assignment).
     */
    protected $fillable = [
        'user_id',
        'name',
    ];

    /**
     * Bu kategori hangi kullanıcıya (eczane) ait?
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Bu kategoriye ait olan müşteriler (Leads).
     */
    public function leads(): BelongsToMany
    {
        return $this->belongsToMany(Lead::class, 'category_lead');
    }
}