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
        // 'campaigns' tablosuna 'service_id' sütununu ekliyoruz
        Schema::table('campaigns', function (Blueprint $table) {
            $table->foreignId('service_id') // Hangi hizmet için randevu oluşturulacak?
                  ->nullable()
                  ->after('campaign_text') // 'campaign_text' sütunundan sonra
                  ->constrained('services') // 'services' tablosuna bağla
                  ->onDelete('set null'); // Hizmet silinirse kampanyayı silme, sadece null yap
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('campaigns', function (Blueprint $table) {
            // 'constrained' kullandığımız için Laravel_foreign key'i otomatik bulur
            $table->dropForeign(['service_id']); 
            $table->dropColumn('service_id');
        });
    }
};