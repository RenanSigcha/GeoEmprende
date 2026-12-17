<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@ueb.edu.ec'],
            [
                'name'     => 'Administrador UEB',
                'password' => Hash::make('admin1234'),
                'role'     => 'admin',
                'activo'   => true,
            ]
        );
    }
}
