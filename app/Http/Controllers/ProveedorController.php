<?php

namespace App\Http\Controllers;

use App\Models\Proveedor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ProveedorController extends Controller
{
    public function index(Request $request)
    {
        $proveedores = Proveedor::orderBy('orden')->orderBy('id')->get();

        return Inertia::render('Proveedor/IndexProveedor', [
            'proveedores' => $proveedores,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules(), $this->messages());

        $data['orden']  = (int) Proveedor::max('orden') + 1;
        $data['activo'] = true;

        Proveedor::create($data);

        return redirect()->route('proveedor.index')
            ->with('success', 'Proveedor registrado exitosamente.');
    }

    public function update(Request $request, Proveedor $proveedor)
    {
        $data = $request->validate($this->rules($proveedor->id), $this->messages());

        $proveedor->update($data);

        return redirect()->route('proveedor.index')
            ->with('success', 'Proveedor actualizado exitosamente.');
    }

    public function destroy(Proveedor $proveedor)
    {
        // Opcional: validar si tiene productos asociados
        if ($proveedor->productos()->exists()) {
            return redirect()->route('proveedor.index')
                ->with('error', 'No se puede eliminar: el proveedor tiene productos asociados.');
        }

        $nombre = $proveedor->nombreProveedor;
        $proveedor->delete();

        return redirect()->route('proveedor.index')
            ->with('success', "Proveedor «{$nombre}» eliminado.");
    }

    public function toggleActivo(Proveedor $proveedor)
    {
        $proveedor->activo = ! $proveedor->activo;
        $proveedor->save();

        return redirect()->route('proveedor.index')->with(
            'success',
            $proveedor->activo ? 'Proveedor activado.' : 'Proveedor desactivado.'
        );
    }

    public function reorder(Request $request)
    {
        $data = $request->validate([
            'items'      => 'required|array',
            'items.*.id' => 'required|integer|exists:proveedores,id',
            'items.*.orden' => 'required|integer',
        ]);

        DB::transaction(function () use ($data) {
            foreach ($data['items'] as $item) {
                Proveedor::where('id', $item['id'])->update(['orden' => $item['orden']]);
            }
        });

        return response()->json(['ok' => true]);
    }

    public function bulkDelete(Request $request)
    {
        $data = $request->validate([
            'ids'   => 'required|array',
            'ids.*' => 'integer|exists:proveedores,id',
        ]);

        // Solo borrar los que NO tienen productos
        $conProductos = Proveedor::whereIn('id', $data['ids'])
            ->whereHas('productos')
            ->pluck('id')
            ->toArray();

        $borrables = array_diff($data['ids'], $conProductos);

        if (empty($borrables)) {
            return response()->json(['ok' => false, 'message' => 'Ninguno se puede eliminar (todos tienen productos).'], 422);
        }

        Proveedor::whereIn('id', $borrables)->delete();

        return response()->json([
            'ok'       => true,
            'deleted'  => count($borrables),
            'skipped'  => count($conProductos),
        ]);
    }

    // ============ VALIDACIONES ============
    private function rules(?int $ignoreId = null): array
    {
        $uniqueRif = 'unique:proveedores,rif_cedula';
        if ($ignoreId) {
            $uniqueRif .= ',' . $ignoreId;
        }

        return [
            'nombreProveedor'     => 'required|string|max:255',
            'telefonoProveedor'   => 'required|string|max:20',
            'emailProveedor'      => 'nullable|email|max:255',
            'rif_cedula'          => 'required|string|max:30|' . $uniqueRif,
            'direccionProveedor'  => 'nullable|string|max:255',
            'nacionalidad'        => 'nullable|string|max:50',
        ];
    }

    private function messages(): array
    {
        return [
            'nombreProveedor.required'   => 'El nombre es obligatorio.',
            'telefonoProveedor.required' => 'El teléfono es obligatorio.',
            'emailProveedor.email'       => 'El email no es válido.',
            'rif_cedula.required'        => 'El RIF o Cédula es obligatorio.',
            'rif_cedula.unique'          => 'Ya existe un proveedor con ese RIF/Cédula.',
        ];
    }
}