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
        Schema::table('report_items', function (Blueprint $table) {
            // drug_name sütunundan sonra 'barcode' sütununu ekliyoruz.
            // Benzersiz olmalı AMA sadece 'lead_id' (hasta) ile birlikte.
            // Bu yüzden 'unique' kısıtlamasını şimdilik model seviyesinde yapacağız.
            $table->string('barcode')->nullable()->after('drug_name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('report_items', function (Blueprint $table) {
            $table->dropColumn('barcode');
        });
    }
};