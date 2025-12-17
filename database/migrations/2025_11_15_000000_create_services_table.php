<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Hizmetler / İşlem Türleri Tablosu (Örn: Cilt Bakımı, Lazer)
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade'); // Hangi Eczane?
            $table->string('name'); // İşlem Adı (Cilt Bakımı)
            $table->integer('duration_minutes')->default(30); // Tahmini süre
            $table->decimal('price', 10, 2)->nullable(); // Fiyat (Opsiyonel)
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 2. Personel ve Hizmet Arasındaki Bağlantı (Hangi personel hangi işi yapar?)
        Schema::create('service_staff', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained()->onDelete('cascade');
            $table->foreignId('staff_id')->constrained()->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_staff');
        Schema::dropIfExists('services');
    }
};