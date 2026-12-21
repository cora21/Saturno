<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;

class DatabaseSeeder extends Seeder
{
    public function run()
    {
        // 1️⃣ Base: roles y usuarios
        $this->call(RoleSeeder::class);
        $this->call(UserSeeder::class);

        // 2️⃣ Empresas ligadas a los usuarios id 1 y id 2
        $this->call(EmpresaPruebaSeeder::class);

        // 3️⃣ Catálogos (almacenes, métodos de pago, colores, tasas)
        $this->call(AlmacenSeeder::class);
        $this->call(MetodoPagoSeeder::class);
        $this->call(ColorSeeder::class);
        $this->call(TasasCambiosSeeder::class);

        // 4️⃣ Usuarios extra de prueba
        User::factory(10)->create()->each(function ($user) {
            $user->assignRole('developer');
        });
    }
}