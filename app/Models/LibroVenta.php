<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LibroVenta extends Model
{
    protected $table = 'libro_ventas';

    protected $fillable = [
        'empresa_id',
        'cliente_id',
        'periodo_mes',
        'periodo_anio',
        'fecha',
        'n_factura',
        'n_control',
        'reg_maquina',
        'ventas_con_iva',
        'ventas_no_gravadas',
        'base_16',
        'iva_16',
        'base_8',
        'iva_8',
        'ventas_exportacion',
        'porcentaje_retencion',
        'iva_retenido',
        'orden',
    ];

    protected $casts = [
        'fecha'                 => 'date',
        'periodo_mes'           => 'integer',
        'periodo_anio'          => 'integer',
        'ventas_con_iva'        => 'decimal:2',
        'ventas_no_gravadas'    => 'decimal:2',
        'base_16'               => 'decimal:2',
        'iva_16'                => 'decimal:2',
        'base_8'                => 'decimal:2',
        'iva_8'                 => 'decimal:2',
        'ventas_exportacion'    => 'decimal:2',
        'iva_retenido'          => 'decimal:2',
        'porcentaje_retencion'  => 'integer',
        'orden'                 => 'integer',
    ];

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class, 'empresa_id');
    }

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class, 'cliente_id');
    }

    public function notas(): HasMany
    {
        return $this->hasMany(NotaAjuste::class, 'libro_venta_id');
    }
}