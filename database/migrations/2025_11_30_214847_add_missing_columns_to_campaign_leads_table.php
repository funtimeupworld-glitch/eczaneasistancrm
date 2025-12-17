<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
{
    Schema::table('campaign_leads', function (Blueprint $table) {
        // vapi_call_id sütunu yoksa ekle
        if (!Schema::hasColumn('campaign_leads', 'vapi_call_id')) {
            $table->string('vapi_call_id')->nullable()->after('lead_id');
        }
        
        // failure_reason sütunu yoksa ekle (HATAYI VEREN BU)
        if (!Schema::hasColumn('campaign_leads', 'failure_reason')) {
            $table->text('failure_reason')->nullable()->after('status');
        }
        
        // duration_minutes sütunu yoksa ekle (İleride lazım olacak)
        if (!Schema::hasColumn('campaign_leads', 'duration_minutes')) {
            $table->decimal('duration_minutes', 8, 2)->nullable()->after('failure_reason');
        }
    });
}

public function down()
{
    Schema::table('campaign_leads', function (Blueprint $table) {
        $table->dropColumn(['vapi_call_id', 'failure_reason', 'duration_minutes']);
    });
}
};
