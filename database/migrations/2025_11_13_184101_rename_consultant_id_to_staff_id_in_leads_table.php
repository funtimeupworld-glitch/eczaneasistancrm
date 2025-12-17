<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            // HATA DÜZELTME PLANI (AŞAMA 1):
            // 'leads' (Müşteriler) tablosuna, 'staff' (Personel) tablosuna bağlanan
            // 'staff_id' sütununu ekliyoruz.
            // Bu, 'consultant_id' (users tablosuna bakan) kavramının yerini alacak
            // ve 4 numaralı (Müşteri Kaydedilemiyor) hatasını çözecektir.

            $table->foreignId('staff_id')
                  ->nullable()
                  ->after('user_id') // user_id sütunundan sonra
                  ->constrained('staff') // 'staff' tablosuna bağla
                  ->nullOnDelete(); // Personel silinirse, müşteri kaydı 'null' olsun (silinmesin)
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            // Yaptığımız işlemi geri al
            $table->dropForeign(['staff_id']);
            $table->dropColumn('staff_id');
        });
    }
};