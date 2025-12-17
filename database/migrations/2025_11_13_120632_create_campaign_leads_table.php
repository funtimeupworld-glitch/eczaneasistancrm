<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // KONTROL EKLENDİ: Eğer tablo zaten varsa, tekrar oluşturmaya çalışma.
        if (!Schema::hasTable('campaign_leads')) {
            Schema::create('campaign_leads', function (Blueprint $table) {
                $table->id();

                $table->foreignId('user_id')->constrained()->onDelete('cascade');
                $table->foreignId('campaign_id')->constrained()->onDelete('cascade');
                $table->foreignId('lead_id')->constrained()->onDelete('cascade');

                $table->string('vapi_call_id')->nullable()->index();

                $table->string('status')->default('pending')->index();

                $table->string('failure_reason')->nullable();
                
                $table->float('duration_minutes')->default(0);

                $table->timestamps();
                
                $table->unique(['campaign_id', 'lead_id']);
            });
        }
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('campaign_leads');
    }
};