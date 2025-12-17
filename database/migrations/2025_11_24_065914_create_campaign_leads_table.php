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
        // 1. Kampanyalar Tablosu (Kontrollü Oluşturma)
        if (!Schema::hasTable('campaigns')) {
            Schema::create('campaigns', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->onDelete('cascade');
                $table->string('title');
                $table->text('campaign_text')->nullable();
                $table->string('assistant_id')->nullable();
                $table->dateTime('scheduled_at');
                $table->string('status')->default('pending');
                $table->timestamps();
            });
        }

        // 2. Kampanya Detay Tablosu
        // Önce tablo varsa siliyoruz
        Schema::dropIfExists('campaign_leads');

        Schema::create('campaign_leads', function (Blueprint $table) {
            $table->id();
            // İlişkiler
            $table->foreignId('campaign_id')->constrained('campaigns')->onDelete('cascade');
            $table->foreignId('lead_id')->constrained('leads')->onDelete('cascade');
            
            // Raporlama Sütunları
            $table->string('status')->default('pending'); // pending, called, no-answer, failed, appointment-set
            $table->string('vapi_call_id')->nullable();   // Vapi'den gelen ID
            $table->integer('duration_seconds')->default(0); // Saniye cinsinden süre
            $table->text('summary')->nullable();          // Konuşma özeti
            
            $table->timestamps();
            
            // Mükerrer kaydı önle
            $table->unique(['campaign_id', 'lead_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_leads');
        Schema::dropIfExists('campaigns');
    }
};