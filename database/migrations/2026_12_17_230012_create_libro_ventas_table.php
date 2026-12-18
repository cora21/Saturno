<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('libro_ventas', function (Blueprint $table) {
            $table->id();

            $table->foreignId('empresa_id')->constrained('empresas')->cascadeOnDelete();
            $table->foreignId('cliente_id')->constrained('clientes')->restrictOnDelete();

            $table->unsignedSmallInteger('periodo_mes');
            $table->unsignedSmallInteger('periodo_anio');
            $table->date('fecha');

            $table->string('n_factura', 30);
            $table->string('n_control', 30)->nullable();
            $table->string('reg_maquina', 30)->nullable();

            // Montos (IVA calculado en backend; front solo previsualiza)
            $table->decimal('ventas_con_iva', 18, 2)->default(0);
            $table->decimal('ventas_no_gravadas', 18, 2)->default(0);
            $table->decimal('base_16', 18, 2)->default(0);
            $table->decimal('iva_16', 18, 2)->default(0);
            $table->decimal('base_8', 18, 2)->default(0);
            $table->decimal('iva_8', 18, 2)->default(0);
            $table->decimal('ventas_exportacion', 18, 2)->default(0);

            // Retención que el cliente te hace (0 | 75 | 100)
            $table->unsignedSmallInteger('porcentaje_retencion')->default(0);
            $table->decimal('iva_retenido', 18, 2)->default(0);

            // Orden manual (drag & drop) para el N° Op.
            $table->unsignedInteger('orden')->default(0);

            $table->timestamps();

            $table->index(['empresa_id', 'periodo_anio', 'periodo_mes']);
            $table->unique(['empresa_id', 'n_factura']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('libro_ventas');
    }
};