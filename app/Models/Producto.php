<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Producto extends Model
{
    use HasFactory;

    protected $table = 'productos';

    protected $fillable = [
        'nombreProducto',
        'marcaProducto',
        'modeloProducto',
        'descripcionProducto',
        'categoria_id',
        'proveedor_id',
        'almacen_id',
        'cantidadDisponibleProducto',
        'precioUnitarioProducto',
        'precioTotal',
        'precioBaseProveedor',
        'totalDescontable',
        'orden',
        'activo',
    ];

    protected $casts = [
        'cantidadDisponibleProducto' => 'integer',
        'precioUnitarioProducto'     => 'decimal:2',
        'precioTotal'                => 'decimal:2',
        'precioBaseProveedor'        => 'decimal:2',
        'totalDescontable'           => 'integer',
        'orden'                      => 'integer',
        'activo'                     => 'boolean',
    ];

    public function categoria()
    {
        return $this->belongsTo(Categoria::class, 'categoria_id');
    }

    public function proveedor()
    {
        return $this->belongsTo(Proveedor::class, 'proveedor_id');
    }

    public function almacen()
    {
        return $this->belongsTo(Almacen::class, 'almacen_id');
    }

    public function almacenes()
    {
        return $this->belongsToMany(Almacen::class, 'producto_almacen')
                    ->withPivot('cantidad')
                    ->withTimestamps();
    }

    public function colores()
    {
        return $this->belongsToMany(Color::class, 'productos_colores')
                    ->withPivot('unidadesDisponibleProducto')
                    ->withTimestamps();
    }

    public function imagenes()
    {
        return $this->hasMany(Imagen::class);
    }
}