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
    // Sütun ZATEN YOKSA ekle komutu
    if (!Schema::hasColumn('users', 'vapi_phone_number_id')) {
        Schema::table('users', function (Blueprint $table) {
            $table->string('vapi_phone_number_id')->nullable()->after('vapi_appointment_assistant_id');
        });
    }
}

public function down()
{
    Schema::table('users', function (Blueprint $table) {
        $table->dropColumn('vapi_phone_number_id');
    });
}
};
