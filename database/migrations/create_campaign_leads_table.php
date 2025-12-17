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
        // Bu tablo, kampanyalar ve müşteriler (leads) arasında köprü kurar
        Schema::create('campaign_leads', function (Blueprint $table) {
            $table->id();
            
            $table->foreignId('campaign_id')->constrained('campaigns')->onDelete('cascade');
            $table->foreignId('lead_id')->constrained('leads')->onDelete('cascade');
            
            // 'pending' (aranacak), 'called' (arandı), 'failed' (hata)
            $table->string('status')->default('pending');
            
            // Arama yapıldığında Vapi'den dönen call ID'yi saklamak için
            $table->string('vapi_call_id')->nullable();
            
            // Bir müşterinin aynı kampanyaya birden fazla eklenmesini engelle
            $table->unique(['campaign_id', 'lead_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_leads');
    }
};