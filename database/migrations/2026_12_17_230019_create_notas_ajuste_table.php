<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notas_ajuste', function (Blueprint $table) {
            $table->id();

            $table->foreignId('libro_venta_id')->constrained('libro_ventas')->cascadeOnDelete();

            $table->enum('tipo', ['debito', 'credito']);
            $table->string('n_nota', 30);
            $table->date('fecha');

            // Período al que imputa la nota (puede diferir del período de la factura)
            $table->unsignedSmallInteger('periodo_mes');
            $table->unsignedSmallInteger('periodo_anio');

            // Notas siempre 16%
            $table->decimal('monto_base', 18, 2)->default(0);
            $table->decimal('monto_iva', 18, 2)->default(0);
            $table->string('concepto', 255)->nullable();

            // Para el N° Op. si va como fila propia en la tabla
            $table->unsignedInteger('orden')->default(0);

            $table->timestamps();

            $table->index(['libro_venta_id', 'tipo']);
            $table->index(['periodo_anio', 'periodo_mes']);
            $table->unique(['libro_venta_id', 'tipo', 'n_nota']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notas_ajuste');
    }
};