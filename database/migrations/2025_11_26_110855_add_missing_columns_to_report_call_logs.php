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
        // Eksik olan summary ve transcript sütunlarını ekle
        if (!Schema::hasColumn('report_call_logs', 'summary')) {
            $table->text('summary')->nullable();
        }
        if (!Schema::hasColumn('report_call_logs', 'transcript')) {
            $table->text('transcript')->nullable();
        }
        if (!Schema::hasColumn('report_call_logs', 'recording_url')) {
            $table->string('recording_url')->nullable();
        }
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
