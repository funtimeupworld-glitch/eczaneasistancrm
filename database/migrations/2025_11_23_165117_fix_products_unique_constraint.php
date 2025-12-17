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
    Schema::table('products', function (Blueprint $table) {
        // Önce eski hatalı kuralı sil (try-catch içine alıyoruz ki hata varsa patlamasın)
        try {
            $table->dropUnique('products_barcode_unique'); // Veya veritabanındaki tam ismi neyse
        } catch (\Exception $e) {
            // İndex zaten yoksa devam et
        }

        // Doğru kuralı ekle: (user_id + barcode) birlikte benzersiz olsun
        $table->unique(['user_id', 'barcode'], 'unique_user_barcode');
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            //
        });
    }
};
