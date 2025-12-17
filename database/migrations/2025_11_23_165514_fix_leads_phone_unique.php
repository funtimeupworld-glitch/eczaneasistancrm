<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
{
    Schema::table('leads', function (Blueprint $table) {
        // 1. Önce eski "Global" kısıtlamayı kaldırıyoruz.
        // Laravel genelde isimleri 'tablo_sütun_unique' formatında verir.
        // Dizi içinde sütun adı verince Laravel index ismini otomatik bulup siler.
        try {
            $table->dropUnique(['phone']); 
        } catch (\Exception $e) {
            // İndex zaten yoksa veya adı farklıysa hata vermeden devam etsin
        }

        // 2. Yeni "Eczaneye Özel" kuralı ekliyoruz.
        // Aynı eczane (user_id) aynı telefonu (phone) iki kez ekleyemesin.
        // Ama farklı eczaneler aynı telefonu ekleyebilsin.
        $table->unique(['user_id', 'phone'], 'leads_user_phone_unique');
    });
}

public function down()
{
    Schema::table('leads', function (Blueprint $table) {
        // Geri alma işlemi (Gerekirse)
        $table->dropUnique('leads_user_phone_unique');
        $table->unique('phone');
    });
}
};
