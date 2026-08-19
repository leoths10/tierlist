<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tiers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tier_list_id')->constrained()->cascadeOnDelete();
            $table->string('label', 40);
            $table->string('color', 7)->default('#94a3b8');
            $table->unsignedInteger('position');
            $table->timestamps();

            $table->index(['tier_list_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tiers');
    }
};
