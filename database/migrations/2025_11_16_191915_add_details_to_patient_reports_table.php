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
        Schema::table('patient_reports', function (Blueprint $table) {
            // report_name sütunundan sonra yeni alanları ekliyoruz
            $table->string('report_number')->nullable()->after('report_name');
            $table->string('doctor_name')->nullable()->after('report_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('patient_reports', function (Blueprint $table) {
            $table->dropColumn('report_number');
            $table->dropColumn('doctor_name');
        });
    }
};