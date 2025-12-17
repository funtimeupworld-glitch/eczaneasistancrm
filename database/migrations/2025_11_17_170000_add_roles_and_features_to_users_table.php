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
        Schema::table('users', function (Blueprint $table) {
            
            // 1. Rol Sütunu (Patron mu? Eczacı mı?)
            // Not: 'default('eczaci')' mevcut tüm kullanıcılarınızın (siz dahil)
            // sisteme 'eczaci' olarak devam etmesini sağlar. Bu önemlidir.
            $table->string('role')->default('eczaci')->after('id');

            // 2. Özellik Sütunu (JSON)
            // Hangi modülleri kullanabilir? ({"rapor_takip": true, "randevu_takvimi": false})
            $table->json('features')->nullable()->after('remaining_minutes');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role');
            $table->dropColumn('features');
        });
    }
};