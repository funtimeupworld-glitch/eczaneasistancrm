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
        // İstek 3: Personel (Çalışan) tablosu
        Schema::create('staff', function (Blueprint $table) {
            $table->id();
            
            // Bu personel kaydı hangi ana kullanıcıya (eczaneye) ait?
            // onDelete('cascade') -> Ana kullanıcı (eczane) silinirse, personeli de sil.
            $table->foreignId('user_id')->constrained()->onDelete('cascade');

            // Personelin Adı (örn: Dyt. Ayşe Yılmaz)
            $table->string('name');
            
            // İstek 3: Personelin Branşı (örn: Diyetisyen, Güzellik Uzmanı)
            $table->string('branch');

            $table->string('email')->nullable();
            $table->string('phone')->nullable();

            // Bu personel randevu ekranlarındaki listelerde aktif olarak görünsün mü?
            // (İşten ayrılan personeli silmek yerine 'false' yaparız)
            $table->boolean('is_active')->default(true);

            $table->timestamps();
            
            // user_id üzerinden sorguları hızlandırmak için index
            $table->index('user_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('staff');
    }
};