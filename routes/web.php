<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AlmacenController;
use App\Http\Controllers\MetodoPagoController;
use App\Http\Controllers\Contabilidad\LibroVentaController;
use App\Http\Controllers\Contabilidad\NotaAjusteController;
use App\Http\Controllers\Contabilidad\ClienteController;
use App\Http\Controllers\ConfiguracionGeneralController;
use App\Http\Controllers\CategoriaController;
use App\Http\Controllers\ProveedorController;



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

    //Configuracion
    Route::get('/configuracion-general', [ConfiguracionGeneralController::class, 'index'])->name('configuracionGeneral.index');
    Route::post('/configuracion-general/backup', [ConfiguracionGeneralController::class, 'crearBackup'])->name('configuracionGeneral.backup');

    // Almacén
    Route::get('/almacen', [AlmacenController::class, 'index'])->name('almacen.index');
    Route::post('/almacen', [AlmacenController::class, 'store'])->name('almacen.store');
    Route::patch('/almacen/{id}/toggle-activo', [AlmacenController::class, 'toggleActivo'])
    ->name('almacen.toggleActivo');
    Route::delete('/almacen/{id}', [AlmacenController::class, 'destroy'])->name('almacen.destroy');
    Route::put('/almacen/{id}', [AlmacenController::class, 'update'])->name('almacen.update');

    // Métodos de pago
    Route::get('/metodoPago', [MetodoPagoController::class, 'index'])->name('metodoPago.index');

        // Contabilidad
    Route::prefix('contabilidad')->name('contabilidad.')->group(function () {

        Route::get('/libro-ventas', [LibroVentaController::class, 'index'])->name('libro-ventas');

        Route::prefix('libro-ventas')->name('libro-ventas.')->group(function () {
            Route::get('/data',         [LibroVentaController::class, 'data'])->name('data');
            Route::post('/',            [LibroVentaController::class, 'store'])->name('store');
            Route::post('/bulk-delete', [LibroVentaController::class, 'bulkDelete'])->name('bulk-delete');
            Route::post('/reorder',     [LibroVentaController::class, 'reorder'])->name('reorder');
            Route::get('/resumen',      [LibroVentaController::class, 'resumen'])->name('resumen');

            // Notas primero (segmento fijo 'notas')
            Route::put('/notas/{nota}',    [NotaAjusteController::class, 'update'])->name('notas.update');
            Route::delete('/notas/{nota}', [NotaAjusteController::class, 'destroy'])->name('notas.destroy');

            // Factura
            Route::put('/{venta}',        [LibroVentaController::class, 'update'])->name('update');
            Route::delete('/{venta}',     [LibroVentaController::class, 'destroy'])->name('destroy');
            Route::post('/{venta}/notas', [NotaAjusteController::class, 'store'])->name('notas.store');
        });

            Route::post('/clientes', [ClienteController::class, 'store'])->name('clientes.store');
    });
    Route::prefix('metodo-pago')->name('metodoPago.')->group(function () {
    Route::get('/',                            [MetodoPagoController::class, 'index'])->name('index');
    Route::post('/',                           [MetodoPagoController::class, 'store'])->name('store');
    Route::put('/{metodoPago}',                [MetodoPagoController::class, 'update'])->name('update');
    Route::delete('/{metodoPago}',             [MetodoPagoController::class, 'destroy'])->name('destroy');
    Route::patch('/{metodoPago}/toggle-activo', [MetodoPagoController::class, 'toggleActivo'])->name('toggleActivo');
});

Route::prefix('categoria')->name('categoria.')->group(function () {
    Route::get('/',                  [CategoriaController::class, 'index'])->name('index');
    Route::post('/',                 [CategoriaController::class, 'store'])->name('store');
    Route::put('/{categoria}',       [CategoriaController::class, 'update'])->name('update');
    Route::delete('/{categoria}',    [CategoriaController::class, 'destroy'])->name('destroy');
    Route::patch('/{categoria}/toggle-activo', [CategoriaController::class, 'toggleActivo'])->name('toggleActivo');
    Route::post('/reorder',          [CategoriaController::class, 'reorder'])->name('reorder');
    Route::post('/bulk-delete',      [CategoriaController::class, 'bulkDelete'])->name('bulkDelete');
});

Route::prefix('proveedor')->name('proveedor.')->group(function () {
    Route::get('/',                  [ProveedorController::class, 'index'])->name('index');
    Route::post('/',                 [ProveedorController::class, 'store'])->name('store');
    Route::put('/{proveedor}',       [ProveedorController::class, 'update'])->name('update');
    Route::delete('/{proveedor}',    [ProveedorController::class, 'destroy'])->name('destroy');
    Route::patch('/{proveedor}/toggle-activo', [ProveedorController::class, 'toggleActivo'])->name('toggleActivo');
    Route::post('/reorder',          [ProveedorController::class, 'reorder'])->name('reorder');
    Route::post('/bulk-delete',      [ProveedorController::class, 'bulkDelete'])->name('bulkDelete');
});
    
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';