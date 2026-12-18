<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cliente extends Model
{
    protected $table = 'clientes';

    protected $fillable = [
        'empresa_id',
        'rif',
        'razon_social',
        'porcentaje_retencion',
    ];

    protected $casts = [
        'porcentaje_retencion' => 'integer',
    ];

    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class, 'empresa_id');
    }

    public function ventas(): HasMany
    {
        return $this->hasMany(LibroVenta::class, 'cliente_id');
    }
}