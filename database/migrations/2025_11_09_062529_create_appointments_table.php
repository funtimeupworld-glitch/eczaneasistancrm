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
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('vapi_assistant_id')->nullable();
            $table->string('staff_type');
            
            // Önceki hatanın sebebi olan eksik sütun (artık burada ve doğru)
            $table->foreignId('lead_id')->nullable()->constrained('leads')->onDelete('set null');
            
            $table->string('patient_name');
            $table->string('patient_phone')->nullable();
            $table->dateTime('start_time');
            $table->dateTime('end_time');
            $table->text('notes')->nullable();
            $table->string('status')->default('confirmed');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};