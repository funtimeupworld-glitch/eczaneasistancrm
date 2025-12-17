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
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');

            // --- EKSİK SATIR BURADAYDI ---
            // Bu satır, phpMyAdmin'deki eksik sütunu ekleyecektir.
            $table->string('phone_number')->nullable();
            // --- DİĞER ÖZEL ALANLAR (Sizde varsa ekleyin) ---
            $table->integer('credits_minutes')->default(0);
            $table->string('vapi_assistant_id')->nullable();
            $table->string('vapi_api_key')->nullable();
            
            $table->rememberToken();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};