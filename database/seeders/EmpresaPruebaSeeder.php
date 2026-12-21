<?php

namespace Database\Seeders;

use App\Models\Cliente;
use App\Models\Empresa;
use App\Models\User;
use Illuminate\Database\Seeder;

class EmpresaPruebaSeeder extends Seeder
{
    public function run(): void
    {
        // Tomamos los usuarios con id 1 y 2
        $user1 = User::find(1);
        $user2 = User::find(2);

        if (! $user1 || ! $user2) {
            $this->command->warn('No existen los usuarios con id 1 y 2. Ejecuta primero UserSeeder.');
            return;
        }

        // ============ EMPRESA 1 (Usuario id 1) ============
        $empresa1 = Empresa::updateOrCreate(
            ['rif' => 'J-12345678-9'],
            [
                'user_id'      => $user1->id,
                'razon_social' => 'INVERSIONES LOS LEONES DEL ZODIACO SIETE, C.A.',
            ]
        );

        $clientes1 = [
            ['rif' => 'J-12345678-7', 'razon_social' => 'SERVICIOS INTEGRALES GLOBAL, C.A.', 'porcentaje_retencion' => 0],
            ['rif' => 'J-98765432-1', 'razon_social' => 'DISTRIBUIDORA EL SOL, C.A.',         'porcentaje_retencion' => 75],
            ['rif' => 'J-30555444-0', 'razon_social' => 'COMERCIAL ANDES, S.A.',             'porcentaje_retencion' => 100],
        ];

        foreach ($clientes1 as $c) {
            Cliente::updateOrCreate(
                ['empresa_id' => $empresa1->id, 'rif' => $c['rif']],
                [
                    'razon_social'         => $c['razon_social'],
                    'porcentaje_retencion' => $c['porcentaje_retencion'],
                ]
            );
        }

        // ============ EMPRESA 2 (Usuario id 2) ============
        $empresa2 = Empresa::updateOrCreate(
            ['rif' => 'J-87654321-0'],
            [
                'user_id'      => $user2->id,
                'razon_social' => 'COMERCIALIZADORA SATURNO C.A.',
            ]
        );

        $clientes2 = [
            ['rif' => 'J-55555555-5', 'razon_social' => 'EXPORTADORA DEL CARIBE, C.A.', 'porcentaje_retencion' => 0],
            ['rif' => 'J-44444444-4', 'razon_social' => 'TECNOLOGÍA Y SOLUCIONES, C.A.', 'porcentaje_retencion' => 75],
        ];

        foreach ($clientes2 as $c) {
            Cliente::updateOrCreate(
                ['empresa_id' => $empresa2->id, 'rif' => $c['rif']],
                [
                    'razon_social'         => $c['razon_social'],
                    'porcentaje_retencion' => $c['porcentaje_retencion'],
                ]
            );
        }
    }
}