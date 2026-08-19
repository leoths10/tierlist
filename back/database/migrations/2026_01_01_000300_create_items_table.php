<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tier_list_id')->constrained()->cascadeOnDelete();
            // null = item encore dans le pool (non classé)
            $table->foreignId('tier_id')->nullable()->constrained()->nullOnDelete();
            $table->string('label', 80);
            $table->string('image_path')->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();

            $table->index(['tier_list_id', 'tier_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('items');
    }
};
