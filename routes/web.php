<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Controladores
use App\Http\Controllers\AlmacenController;
use App\Http\Controllers\MetodoPagoController;
use App\Http\Controllers\CategoriaController;
use App\Http\Controllers\ProveedorController;
use App\Http\Controllers\ProductoController;
use App\Http\Controllers\ConfiguracionGeneralController;
use App\Http\Controllers\Contabilidad\LibroVentaController;
use App\Http\Controllers\Contabilidad\NotaAjusteController;
use App\Http\Controllers\Contabilidad\ClienteController;

// ============ REDIRECCIÓN INICIAL ============
Route::get('/', function () {
    return redirect()->route('login');
})->name('home');

// ============ RUTAS PROTEGIDAS ============
Route::middleware(['auth', 'verified'])->group(function () {

    Route::get('dashboard', fn () => Inertia::render('dashboard'))->name('dashboard');
    Route::get('/principal', fn () => Inertia::render('Principal'))->name('principal');

    // ============ CONFIGURACIÓN GENERAL ============
    Route::get('/configuracion-general', [ConfiguracionGeneralController::class, 'index'])->name('configuracionGeneral.index');
    Route::post('/configuracion-general/backup', [ConfiguracionGeneralController::class, 'crearBackup'])->name('configuracionGeneral.backup');

    // ============ ALMACENES ============
    Route::prefix('almacen')->name('almacen.')->group(function () {
        Route::get('/',                [AlmacenController::class, 'index'])->name('index');
        Route::post('/',               [AlmacenController::class, 'store'])->name('store');
        Route::put('/{almacen}',       [AlmacenController::class, 'update'])->name('update');
        Route::delete('/{almacen}',    [AlmacenController::class, 'destroy'])->name('destroy');
        Route::patch('/{almacen}/toggle-activo', [AlmacenController::class, 'toggleActivo'])->name('toggleActivo');
    });

    // ============ MÉTODOS DE PAGO ============
    Route::prefix('metodo-pago')->name('metodoPago.')->group(function () {
        Route::get('/',                             [MetodoPagoController::class, 'index'])->name('index');
        Route::post('/',                            [MetodoPagoController::class, 'store'])->name('store');
        Route::put('/{metodoPago}',                 [MetodoPagoController::class, 'update'])->name('update');
        Route::delete('/{metodoPago}',              [MetodoPagoController::class, 'destroy'])->name('destroy');
        Route::patch('/{metodoPago}/toggle-activo', [MetodoPagoController::class, 'toggleActivo'])->name('toggleActivo');
    });

    // ============ CATEGORÍAS ============
    Route::prefix('categoria')->name('categoria.')->group(function () {
        Route::get('/',                  [CategoriaController::class, 'index'])->name('index');
        Route::post('/',                 [CategoriaController::class, 'store'])->name('store');
        Route::put('/{categoria}',       [CategoriaController::class, 'update'])->name('update');
        Route::delete('/{categoria}',    [CategoriaController::class, 'destroy'])->name('destroy');
        Route::patch('/{categoria}/toggle-activo', [CategoriaController::class, 'toggleActivo'])->name('toggleActivo');
        Route::post('/reorder',          [CategoriaController::class, 'reorder'])->name('reorder');
        Route::post('/bulk-delete',      [CategoriaController::class, 'bulkDelete'])->name('bulkDelete');
    });

    // ============ PROVEEDORES ============
    Route::prefix('proveedor')->name('proveedor.')->group(function () {
        Route::get('/',                  [ProveedorController::class, 'index'])->name('index');
        Route::post('/',                 [ProveedorController::class, 'store'])->name('store');
        Route::put('/{proveedor}',       [ProveedorController::class, 'update'])->name('update');
        Route::delete('/{proveedor}',    [ProveedorController::class, 'destroy'])->name('destroy');
        Route::patch('/{proveedor}/toggle-activo', [ProveedorController::class, 'toggleActivo'])->name('toggleActivo');
        Route::post('/reorder',          [ProveedorController::class, 'reorder'])->name('reorder');
        Route::post('/bulk-delete',      [ProveedorController::class, 'bulkDelete'])->name('bulkDelete');
    });

    // ============ PRODUCTOS ============
    Route::prefix('producto')->name('producto.')->group(function () {
        Route::get('/',                  [ProductoController::class, 'index'])->name('index');
        Route::post('/',                 [ProductoController::class, 'store'])->name('store');
        Route::post('/reorder',          [ProductoController::class, 'reorder'])->name('reorder');
        Route::post('/bulk-delete',      [ProductoController::class, 'bulkDelete'])->name('bulkDelete');

        // Sub-vistas (van antes de /{producto} para evitar colisión)
        Route::get('/{producto}/colores',   [ProductoController::class, 'colores'])->name('colores');
        Route::post('/{producto}/colores',  [ProductoController::class, 'guardarColores'])->name('colores.guardar');
        Route::get('/{producto}/imagenes',  [ProductoController::class, 'imagenes'])->name('imagenes');
        Route::post('/{producto}/imagenes', [ProductoController::class, 'guardarImagenes'])->name('imagenes.guardar');

        Route::put('/{producto}',        [ProductoController::class, 'update'])->name('update');
        Route::delete('/{producto}',     [ProductoController::class, 'destroy'])->name('destroy');
        Route::patch('/{producto}/toggle-activo', [ProductoController::class, 'toggleActivo'])->name('toggleActivo');
    });

    // ============ CONTABILIDAD ============
    Route::prefix('contabilidad')->name('contabilidad.')->group(function () {

        // Libro de Ventas
        Route::get('/libro-ventas', [LibroVentaController::class, 'index'])->name('libro-ventas');

        Route::prefix('libro-ventas')->name('libro-ventas.')->group(function () {
            Route::get('/data',         [LibroVentaController::class, 'data'])->name('data');
            Route::post('/',            [LibroVentaController::class, 'store'])->name('store');
            Route::post('/bulk-delete', [LibroVentaController::class, 'bulkDelete'])->name('bulk-delete');
            Route::post('/reorder',     [LibroVentaController::class, 'reorder'])->name('reorder');
            Route::get('/resumen',      [LibroVentaController::class, 'resumen'])->name('resumen');

            // Notas
            Route::put('/notas/{nota}',    [NotaAjusteController::class, 'update'])->name('notas.update');
            Route::delete('/notas/{nota}', [NotaAjusteController::class, 'destroy'])->name('notas.destroy');

            // Factura
            Route::put('/{venta}',        [LibroVentaController::class, 'update'])->name('update');
            Route::delete('/{venta}',     [LibroVentaController::class, 'destroy'])->name('destroy');
            Route::post('/{venta}/notas', [NotaAjusteController::class, 'store'])->name('notas.store');
        });

        Route::post('/clientes', [ClienteController::class, 'store'])->name('clientes.store');

        // Otras (sin cambios)
        Route::get('/libro-compras',  fn () => inertia('Contabilidad/LibroCompras/comprasIndex'))->name('libro-compras');
        Route::get('/retencion-iva',  fn () => inertia('Contabilidad/RetencionIva/ivaIndex'))->name('retencion-iva');
        Route::get('/retencion-islr', fn () => inertia('Contabilidad/RetencionIslr/islrIndex'))->name('retencion-islr');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';