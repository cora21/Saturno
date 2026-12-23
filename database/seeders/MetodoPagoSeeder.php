<?php

namespace Database\Seeders;

use App\Models\Empresa;
use App\Models\MetodoPago;
use Illuminate\Database\Seeder;

class MetodoPagoSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            [
                'nombre'        => 'Efectivo (Divisas o Bolívares)',
                'observaciones' => 'Pago en efectivo.',
                'icono'         => 'efectivo',
                'imagen'        => null,
            ],
            [
                'nombre'        => 'Pago Móvil',
                'observaciones' => 'Transferencia bancaria inmediata.',
                'icono'         => 'pago_movil',
                'imagen'        => null,
            ],
            [
                'nombre'        => 'Tarjeta de Crédito',
                'observaciones' => 'Pago con tarjeta de crédito.',
                'icono'         => 'tarjeta_credito',
                'imagen'        => null,
            ],
            [
                'nombre'        => 'Tarjeta de Débito',
                'observaciones' => 'Pago con tarjeta de débito.',
                'icono'         => 'tarjeta_debito',
                'imagen'        => null,
            ],
        ];

        // Se crean para cada empresa que exista
        Empresa::all()->each(function (Empresa $empresa) use ($defaults) {
            foreach ($defaults as $m) {
                MetodoPago::updateOrCreate(
                    ['empresa_id' => $empresa->id, 'nombre' => $m['nombre']],
                    [
                        'observaciones' => $m['observaciones'],
                        'icono'         => $m['icono'],
                        'imagen'        => $m['imagen'],
                        'activo'        => true,
                    ]
                );
            }
        });
    }
}