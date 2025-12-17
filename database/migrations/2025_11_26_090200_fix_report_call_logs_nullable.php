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
    Schema::table('report_call_logs', function (Blueprint $table) {
        // Önce eski kısıtlamayı kaldır (Hata verirse try-catch ile geç)
        try {
            $table->dropForeign(['patient_report_id']); 
        } catch (\Exception $e) {}

        // Sütunu NULL olabilir yap
        $table->unsignedBigInteger('patient_report_id')->nullable()->change();

        // Kısıtlamayı geri ekle ama bu sefer NULL'a izin ver
        // (Eğer rapor silinirse log da silinsin istiyorsan cascade kalabilir)
        $table->foreign('patient_report_id')
              ->references('id')
              ->on('patient_reports')
              ->onDelete('cascade');
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('report_call_logs', function (Blueprint $table) {
            //
        });
    }
};
