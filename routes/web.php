<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AlmacenController; // Asegúrate de que esté importado
use App\Http\Controllers\MetodoPagoController;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
})->name('home');

<<<<<<< HEAD
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');
=======
Route::middleware(['auth'])->group(function () {
    
    Route::get('/principal', function () {
        return Inertia::render('Principal'); 
    })->name('principal');

    // 👇 CORRECCIÓN: Usamos '/almacen' (sin la 's') y apuntamos al Controlador
    Route::get('/almacen', [AlmacenController::class, 'index'])->name('almacen.index');
    Route::post('/almacen', [AlmacenController::class, 'store'])->name('almacen.store');

    Route::get('/metodoPago', [MetodoPagoController::class, 'index'])->name('metodoPago.index');


    
>>>>>>> temp-avance
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';