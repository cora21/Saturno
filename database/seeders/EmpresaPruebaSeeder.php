<?php

namespace Database\Seeders;

use App\Models\Cliente;
use App\Models\Empresa;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class EmpresaPruebaSeeder extends Seeder
{
    public function run(): void
    {
        // Usa el primer usuario existente; si no hay ninguno, crea uno de prueba
        $user = User::first() ?? User::create([
            'first_name'   => 'Admin',
            'last_name'    => 'Prueba',
            'phone_number' => '0000000000',
            'email'        => 'admin@saturno.test',
            'password'     => Hash::make('password'),
        ]);

        $empresa = Empresa::updateOrCreate(
            ['rif' => 'J-12345678-9'],
            [
                'user_id'      => $user->id,
                'razon_social' => 'INVERSIONES LOS LEONES DEL ZODIACO SIETE, C.A.',
            ]
        );

        $clientes = [
            ['rif' => 'J-12345678-7', 'razon_social' => 'SERVICIOS INTEGRALES GLOBAL, C.A.', 'porcentaje_retencion' => 0],
            ['rif' => 'J-98765432-1', 'razon_social' => 'DISTRIBUIDORA EL SOL, C.A.',         'porcentaje_retencion' => 75],
            ['rif' => 'J-30555444-0', 'razon_social' => 'COMERCIAL ANDES, S.A.',             'porcentaje_retencion' => 100],
        ];

        foreach ($clientes as $c) {
            Cliente::updateOrCreate(
                ['empresa_id' => $empresa->id, 'rif' => $c['rif']],
                ['razon_social' => $c['razon_social'], 'porcentaje_retencion' => $c['porcentaje_retencion']]
            );
        }
    }
}