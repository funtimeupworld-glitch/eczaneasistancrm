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
    // Bu tablo, 'categories' ve 'leads' tablolarını birbirine bağlar
    Schema::create('category_lead', function (Blueprint $table) {
        $table->id();
        
        // Kategoriye bağlan
        $table->foreignId('category_id')->constrained('categories')->onDelete('cascade');
        
        // Müşteriye (Lead) bağlan
        $table->foreignId('lead_id')->constrained('leads')->onDelete('cascade');

        // Bir müşteri, aynı kategoriye birden fazla kez eklenemesin
        $table->unique(['category_id', 'lead_id']);
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('category_lead');
    }
};
