<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proveedores', function (Blueprint $table) {
            $table->id();
            $table->string('nombreProveedor');
            $table->string('telefonoProveedor', 20);
            $table->string('emailProveedor')->nullable();
            $table->string('rif_cedula', 30);
            $table->string('direccionProveedor')->nullable();
            $table->string('nacionalidad', 50)->nullable();
            $table->unsignedInteger('orden')->default(0);
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proveedores');
    }
};