<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/', function () {
    return view('welcome');
});

// Fallback when public/storage symlink is missing (common on Windows setups).
Route::get('/storage/{path}', function (string $path) {
    $disk = Storage::disk('public');
    $root = realpath($disk->path(''));
    $fullPath = $root ? realpath($disk->path($path)) : false;

    if (
        $root === false
        || $fullPath === false
        || ! str_starts_with($fullPath, $root . DIRECTORY_SEPARATOR)
        || ! is_file($fullPath)
    ) {
        abort(404);
    }

    return response()->file($fullPath);
})->where('path', '.*');
