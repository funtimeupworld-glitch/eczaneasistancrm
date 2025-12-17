<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class DutyRoster extends Model
{
    protected $guarded = [];
    // Tarih alanını Carbon objesi olarak kullanmak için
    protected $casts = [
        'duty_date' => 'date:Y-m-d',
    ];
}