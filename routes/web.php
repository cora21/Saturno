<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AlmacenController;
use App\Http\Controllers\MetodoPagoController;
use Inertia\Inertia;

// Redirección inicial al login
Route::get('/', function () {
    return redirect()->route('login');
})->name('home');

// Rutas protegidas por autenticación
Route::middleware(['auth', 'verified'])->group(function () {
    
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::get('/principal', function () {
        return Inertia::render('Principal');
    })->name('principal');

    // Almacén
    Route::get('/almacen', [AlmacenController::class, 'index'])->name('almacen.index');
    Route::post('/almacen', [AlmacenController::class, 'store'])->name('almacen.store');
    Route::patch('/almacen/{id}/toggle-activo', [AlmacenController::class, 'toggleActivo'])
    ->name('almacen.toggleActivo');
    Route::delete('/almacen/{id}', [AlmacenController::class, 'destroy'])->name('almacen.destroy');
    Route::put('/almacen/{id}', [AlmacenController::class, 'update'])->name('almacen.update');

    // Métodos de pago
    Route::get('/metodoPago', [MetodoPagoController::class, 'index'])->name('metodoPago.index');


    Route::prefix('contabilidad')->name('contabilidad.')->group(function () {
    Route::get('/libro-ventas', fn () => inertia('Contabilidad/LibroVentas/ventasIndex'))->name('libro-ventas');
    Route::get('/libro-compras', fn () => inertia('Contabilidad/LibroCompras/comprasIndex'))->name('libro-compras');
    Route::get('/retencion-iva', fn () => inertia('Contabilidad/RetencionIva/ivaIndex'))->name('retencion-iva');
    Route::get('/retencion-islr', fn () => inertia('Contabilidad/RetencionIslr/islrIndex'))->name('retencion-islr');
});
    
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';