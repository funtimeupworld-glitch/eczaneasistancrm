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
        Schema::table('appointments', function (Blueprint $table) {
            // AŞAMA 3 (İstek 2): Randevuya 'personel' atamak için 'staff_id' sütunu ekleniyor.
            // 'lead_id' sütunundan sonra ekliyoruz.
            // nullable() -> Randevu bir personele atanmamış olabilir (örn: "Genel").
            // constrained('staff') -> 'staff' tablosundaki 'id'ye bağlanır.
            // nullOnDelete() -> Eğer personel (staff) silinirse, randevu silinmez, sadece ataması (staff_id) null olur.
            $table->foreignId('staff_id')
                  ->nullable()
                  ->after('lead_id') 
                  ->constrained('staff')
                  ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            // Geri alırken (down) önce foreign key'i (kısıtlamayı) kaldır,
            // sonra sütunu kaldır.
            $table->dropForeign(['staff_id']);
            $table->dropColumn('staff_id');
        });
    }
};