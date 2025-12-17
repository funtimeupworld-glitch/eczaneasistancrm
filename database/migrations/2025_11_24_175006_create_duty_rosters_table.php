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
    Schema::create('duty_rosters', function (Blueprint $table) {
        $table->id();
        $table->foreignId('user_id')->constrained()->onDelete('cascade');
        
        $table->date('duty_date'); // Hangi gün nöbetçi?
        $table->time('start_time')->default('19:00'); // Kaçta başlıyor
        $table->time('end_time')->default('09:00');   // Kaçta bitiyor
        $table->boolean('is_full_day')->default(false); // 24 saat mi?
        
        $table->timestamps();
        
        // Bir eczanenin aynı tarihte iki kaydı olamaz
        $table->unique(['user_id', 'duty_date']);
    });
}

public function down(): void
{
    Schema::dropIfExists('duty_rosters');
}
};
