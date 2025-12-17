<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Raporların ana tablosu
        Schema::create('patient_reports', function (Blueprint $table) {
            $table->id();
            
            // Hangi Eczaneye ait?
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            
            // Hangi Hastaya ait? (Potansiyel Müşteriler ile eşleştirme)
            $table->foreignId('lead_id')->constrained('leads')->onDelete('cascade');
            
            // Vapi'nin okuyacağı detaylar
            $table->string('report_name'); // Örn: "Diyabet Raporu"
            $table->text('details')->nullable(); // Örn: "Glargine İnsülin" veya "Cilt Kremi"
            
            // Tarihler
            $table->date('expiry_date'); // Raporun Bitiş Tarihi
            $table->integer('reminder_days_before')->default(7); // Bitişten kaç gün önce aranacak?
            
            // Durum
            // 'active' -> Takipte
            // 'renewed' -> Hasta yeniledi
            // 'expired' -> Süresi geçti, işlem yapılmadı
            $table->string('status')->default('active')->index();
            
            // CSV'den mi manuel mi geldi?
            $table->string('source')->default('manual');
            
            $table->timestamps();
        });

        // 2. Bu raporlar için yapılan Vapi aramalarının kayıt tablosu
        Schema::create('report_call_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_report_id')->constrained('patient_reports')->onDelete('cascade');
            $table->string('vapi_call_id')->nullable()->index();
            
            // 'pending', 'success', 'no-answer', 'failed'
            $table->string('status')->default('pending');
            
            $table->string('failure_reason')->nullable();
            $table->text('transcript')->nullable(); // Arama metni
            $table->float('duration_minutes')->default(0);
            
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('report_call_logs');
        Schema::dropIfExists('patient_reports');
    }
};