<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        $creator = User::firstOrNew(['email' => 'imel@flipplay.test']);
        $creator->name = 'imel';
        $creator->plan = 'Premium';
        $creator->password = Hash::make('270605');
        $creator->role = 'creator';
        $creator->save();
    }
}
