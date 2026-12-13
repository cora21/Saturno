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
        Schema::create('almacenes', function (Blueprint $table) {
            $table->id();
            $table->string('nombre')->nullable()->unique();
            $table->string('direccion')->nullable();
            $table->string('observaciones')->nullable();
            $table->boolean('activo')->default(true); // 1 = activo, 0 = inactivo
            $table->timestamps();
        });
    }

    public function down(): void
{
    Schema::table('almacenes', function (Blueprint $table) {
        $table->dropUnique(['nombre']);
    });
}
};