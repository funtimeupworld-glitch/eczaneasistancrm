<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Gerekli modelleri import edelim
use App\Models\User;

class Product extends Model
{
    use HasFactory;

    /**
     * Toplu atamaya izin verilen alanlar (Mass Assignment).
     */
    protected $fillable = [
        'user_id',
        'name',
        'barcode',
        'stock_quantity',
        'price',
        'source',
    ];

    /**
     * Bu ürün hangi kullanıcıya (eczane) ait?
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}