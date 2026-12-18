<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clientes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('empresa_id')->constrained('empresas')->cascadeOnDelete();
            $table->string('rif', 20);
            $table->string('razon_social', 255);
            $table->unsignedSmallInteger('porcentaje_retencion')->default(0); // 0 | 75 | 100
            $table->timestamps();

            $table->unique(['empresa_id', 'rif']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clientes');
    }
};