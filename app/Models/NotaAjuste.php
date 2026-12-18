<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotaAjuste extends Model
{
    protected $table = 'notas_ajuste';

    protected $fillable = [
        'libro_venta_id',
        'tipo',
        'n_nota',
        'fecha',
        'periodo_mes',
        'periodo_anio',
        'monto_base',
        'monto_iva',
        'concepto',
        'orden',
    ];

    protected $casts = [
        'fecha'        => 'date',
        'periodo_mes'  => 'integer',
        'periodo_anio' => 'integer',
        'monto_base'   => 'decimal:2',
        'monto_iva'    => 'decimal:2',
        'orden'        => 'integer',
    ];

    public function venta(): BelongsTo
    {
        return $this->belongsTo(LibroVenta::class, 'libro_venta_id');
    }
}