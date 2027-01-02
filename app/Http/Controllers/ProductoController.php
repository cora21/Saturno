<?php

namespace App\Http\Controllers;

use App\Models\Almacen;
use App\Models\Categoria;
use App\Models\Color;
use App\Models\Producto;
use App\Models\Proveedor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class ProductoController extends Controller
{
    // ============================================================
    // LISTADO PRINCIPAL
    // ============================================================
    public function index(Request $request)
    {
        $productos = Producto::with([
                'categoria:id,nombre',
                'proveedor:id,nombreProveedor',
                'almacen:id,nombre',
            ])
            ->orderBy('orden')
            ->orderBy('id')
            ->get()
            ->map(function ($p) {
                return [
                    'id'                        => $p->id,
                    'nombreProducto'            => $p->nombreProducto,
                    'marcaProducto'             => $p->marcaProducto,
                    'modeloProducto'            => $p->modeloProducto,
                    'descripcionProducto'       => $p->descripcionProducto,
                    'categoria_id'              => $p->categoria_id,
                    'categoria_nombre'          => $p->categoria?->nombre,
                    'proveedor_id'              => $p->proveedor_id,
                    'proveedor_nombre'          => $p->proveedor?->nombreProveedor,
                    'almacen_id'                => $p->almacen_id,
                    'almacen_nombre'            => $p->almacen?->nombre,
                    'cantidadDisponibleProducto'=> $p->cantidadDisponibleProducto,
                    'precioBaseProveedor'       => (float) $p->precioBaseProveedor,
                    'precioUnitarioProducto'    => (float) $p->precioUnitarioProducto,
                    'precioTotal'               => (float) $p->precioTotal,
                    'totalDescontable'          => $p->totalDescontable,
                    'activo'                    => $p->activo,
                    'orden'                     => $p->orden,
                ];
            });

        return Inertia::render('Productos/IndexProductos', [
            'productos'   => $productos,
            'categorias'  => Categoria::where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            'proveedores' => Proveedor::where('activo', true)->orderBy('nombreProveedor')->get(['id', 'nombreProveedor']),
            'almacenes'   => Almacen::where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            'colores'     => Color::orderBy('nombreColor')->get(),
        ]);
    }

    // ============================================================
    // CREAR
    // ============================================================
    public function store(Request $request)
    {
        $data = $request->validate($this->rules(), $this->messages());

        DB::transaction(function () use ($data) {
            // Orden al final
            $data['orden'] = (int) Producto::max('orden') + 1;
            $data['activo'] = true;

            // totalDescontable inicia igual a la cantidad disponible
            $data['totalDescontable'] = $data['cantidadDisponibleProducto'];

            // Si no mandan precioTotal, lo calculamos (cantidad * precio unitario)
            if (empty($data['precioTotal'])) {
                $data['precioTotal'] = round(
                    (float) $data['cantidadDisponibleProducto'] * (float) $data['precioUnitarioProducto'],
                    2
                );
            }

            $producto = Producto::create($data);

            // Relación con almacén (pivote producto_almacen)
            $producto->almacenes()->attach($data['almacen_id'], [
                'cantidad' => $data['cantidadDisponibleProducto'],
            ]);
        });

        return redirect()->route('producto.index')
            ->with('success', 'Producto creado exitosamente.');
    }

    // ============================================================
    // ACTUALIZAR
    // ============================================================
    public function update(Request $request, Producto $producto)
    {
        $data = $request->validate($this->rules($producto->id), $this->messages());

        DB::transaction(function () use ($data, $producto) {
            // totalDescontable = cantidad disponible (como en tu lógica original)
            $data['totalDescontable'] = $data['cantidadDisponibleProducto'];

            if (empty($data['precioTotal'])) {
                $data['precioTotal'] = round(
                    (float) $data['cantidadDisponibleProducto'] * (float) $data['precioUnitarioProducto'],
                    2
                );
            }

            $producto->update($data);

            // Sincronizar pivote: deja solo el almacén actual con su cantidad
            $producto->almacenes()->sync([
                $data['almacen_id'] => [
                    'cantidad' => $data['cantidadDisponibleProducto'],
                ],
            ]);
        });

        return redirect()->route('producto.index')
            ->with('success', 'Producto actualizado exitosamente.');
    }

    // ============================================================
    // ELIMINAR PRODUCTO
    // ============================================================
    public function destroy(Producto $producto)
    {
        $nombre = $producto->nombreProducto;

        // Borrar imágenes físicas si existen
        foreach ($producto->imagenes as $img) {
            $ruta = public_path($img->ruta);
            if (file_exists($ruta)) {
                @unlink($ruta);
            }
            $img->delete();
        }

        // Detach pivotes (aunque las FKs cascadeOnDelete lo harían, por seguridad)
        $producto->almacenes()->detach();
        $producto->colores()->detach();

        $producto->delete();

        return redirect()->route('producto.index')
            ->with('success', "Producto «{$nombre}» eliminado.");
    }

    // ============================================================
    // TOGGLE ACTIVO
    // ============================================================
    public function toggleActivo(Producto $producto)
    {
        $producto->activo = ! $producto->activo;
        $producto->save();

        return redirect()->route('producto.index')->with(
            'success',
            $producto->activo ? 'Producto activado.' : 'Producto desactivado.'
        );
    }

    // ============================================================
    // REORDENAR (drag & drop)
    // ============================================================
    public function reorder(Request $request)
    {
        $data = $request->validate([
            'items'         => 'required|array',
            'items.*.id'    => 'required|integer|exists:productos,id',
            'items.*.orden' => 'required|integer',
        ]);

        DB::transaction(function () use ($data) {
            foreach ($data['items'] as $item) {
                Producto::where('id', $item['id'])->update(['orden' => $item['orden']]);
            }
        });

        // Sin flash para no mostrar mensaje (como pediste en Proveedores)
        return redirect()->route('producto.index');
    }

    // ============================================================
    // BULK DELETE
    // ============================================================
    public function bulkDelete(Request $request)
    {
        $data = $request->validate([
            'ids'   => 'required|array',
            'ids.*' => 'integer|exists:productos,id',
        ]);

        Producto::whereIn('id', $data['ids'])->get()->each->delete();

        return redirect()->route('producto.index')
            ->with('success', 'Productos eliminados.');
    }

    // ============================================================
    // SUB-VISTAS: COLORES E IMÁGENES (para después)
    // ============================================================
    public function colores(Producto $producto)
    {
        $producto->load('colores', 'categoria:id,nombre', 'proveedor:id,nombreProveedor', 'almacen:id,nombre');

        return Inertia::render('Productos/ColoresProducto', [
            'producto' => $producto,
            'colores'  => Color::orderBy('nombreColor')->get(),
        ]);
    }

    public function guardarColores(Request $request, Producto $producto)
    {
        $validated = $request->validate([
            'color_id'                     => 'required|array',
            'color_id.*'                   => 'required|integer|exists:colores,id',
            'unidadesDisponibleProducto'   => 'required|array',
            'unidadesDisponibleProducto.*' => 'required|integer|min:1',
        ], [
            'color_id.required'                   => 'Debes seleccionar al menos un color.',
            'unidadesDisponibleProducto.required' => 'Debe contener por lo menos un producto.',
            'unidadesDisponibleProducto.*.min'    => 'Cada unidad debe ser al menos 1.',
        ]);

        $data = [];
        foreach ($validated['color_id'] as $i => $colorId) {
            $data[$colorId] = ['unidadesDisponibleProducto' => $validated['unidadesDisponibleProducto'][$i]];
        }

        $producto->colores()->syncWithoutDetaching($data);

        return redirect()->route('producto.colores', $producto->id)
            ->with('success', 'Colores asignados correctamente.');
    }

    public function imagenes(Producto $producto)
    {
        $producto->load('imagenes');

        return Inertia::render('Productos/ImagenesProducto', [
            'producto' => $producto,
        ]);
    }

    public function guardarImagenes(Request $request, Producto $producto)
    {
        $request->validate([
            'ruta.*' => 'image|max:4096',
        ], [
            'ruta.*.image' => 'Cada archivo debe ser una imagen válida.',
        ]);

        if ($request->hasFile('ruta')) {
            foreach ($request->file('ruta') as $file) {
                $path = $file->store('public/imagenes');
                $url  = Storage::url($path);

                $producto->imagenes()->create([
                    'ruta' => $url,
                ]);
            }
        }

        return redirect()->route('producto.imagenes', $producto->id)
            ->with('success', 'Imágenes registradas.');
    }

    // ============================================================
    // VALIDACIONES COMUNES
    // ============================================================
    private function rules(?int $ignoreId = null): array
    {
        return [
            'nombreProducto'             => 'required|string|max:255',
            'marcaProducto'              => 'required|string|max:255',
            'modeloProducto'             => 'nullable|string|max:255',
            'descripcionProducto'        => 'nullable|string|max:2000',
            'categoria_id'               => 'required|integer|exists:categorias,id',
            'proveedor_id'               => 'nullable|integer|exists:proveedores,id',
            'almacen_id'                 => 'required|integer|exists:almacenes,id',
            'cantidadDisponibleProducto' => 'required|integer|min:0',
            'precioBaseProveedor'        => 'required|numeric|min:0',
            'precioUnitarioProducto'     => 'required|numeric|min:0',
            'precioTotal'                => 'nullable|numeric|min:0',
        ];
    }

    private function messages(): array
    {
        return [
            'nombreProducto.required'             => 'El nombre es obligatorio.',
            'marcaProducto.required'              => 'La marca es obligatoria.',
            'categoria_id.required'               => 'La categoría es obligatoria.',
            'categoria_id.exists'                 => 'La categoría seleccionada no existe.',
            'almacen_id.required'                 => 'El almacén es obligatorio.',
            'almacen_id.exists'                   => 'El almacén seleccionado no existe.',
            'cantidadDisponibleProducto.required' => 'La cantidad disponible es obligatoria.',
            'cantidadDisponibleProducto.integer'  => 'La cantidad debe ser un número entero.',
            'precioBaseProveedor.required'        => 'El precio base es obligatorio.',
            'precioUnitarioProducto.required'     => 'El precio unitario es obligatorio.',
        ];
    }
}