<?php

namespace App\Http\Controllers;

use App\Models\MetodoPago;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MetodoPagoController extends Controller
{
    private const ICONOS = ['efectivo', 'pago_movil', 'tarjeta_credito', 'tarjeta_debito', 'otro'];

    public function index(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403, 'El usuario no tiene empresa asignada.');

        $metodos = MetodoPago::where('empresa_id', $empresa->id)
            ->orderBy('nombre')
            ->get(['id', 'nombre', 'observaciones', 'icono', 'imagen', 'activo']);

        // El texto debe coincidir con la ruta de tu archivo: resources/js/pages/MetodoPago/Index.tsx
        return Inertia::render('MetodoPago/Index', [
            'metodos' => $metodos,
        ]);
    }

    public function store(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $data = $request->validate($this->rules($empresa->id));

        $imagenPath = $request->hasFile('imagen')
            ? $request->file('imagen')->store("metodos_pago/{$empresa->id}", 'public')
            : null;

        MetodoPago::create([
            'empresa_id'    => $empresa->id,
            'nombre'        => trim($data['nombre']),
            'observaciones' => $data['observaciones'] ?? null,
            'icono'         => $data['icono'] ?? 'otro',
            'imagen'        => $imagenPath,
            'activo'        => true,
        ]);

        return redirect()->route('metodoPago.index')
            ->with('success', 'Método de pago creado correctamente.');
    }

    public function update(Request $request, MetodoPago $metodoPago)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $metodoPago->empresa_id !== $empresa->id, 403);

        $data = $request->validate($this->rules($empresa->id, $metodoPago->id));

        $campos = [
            'nombre'        => trim($data['nombre']),
            'observaciones' => $data['observaciones'] ?? null,
            'icono'         => $data['icono'] ?? 'otro',
        ];

        // La imagen SOLO se toca si suben una nueva o piden quitarla.
        // (Antes, al editar sin elegir archivo, llegaba imagen = null y se borraba la que ya tenía.)
        if ($request->hasFile('imagen')) {
            $this->borrarImagen($metodoPago);
            $campos['imagen'] = $request->file('imagen')->store("metodos_pago/{$empresa->id}", 'public');
        } elseif ($request->boolean('quitar_imagen')) {
            $this->borrarImagen($metodoPago);
            $campos['imagen'] = null;
        }

        $metodoPago->update($campos);

        return redirect()->route('metodoPago.index')
            ->with('success', 'Método de pago actualizado.');
    }

    public function destroy(Request $request, MetodoPago $metodoPago)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $metodoPago->empresa_id !== $empresa->id, 403);

        $this->borrarImagen($metodoPago);

        $nombre = $metodoPago->nombre;
        $metodoPago->delete();

        return redirect()->route('metodoPago.index')
            ->with('success', "Método «{$nombre}» eliminado.");
    }

    public function toggleActivo(Request $request, MetodoPago $metodoPago)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $metodoPago->empresa_id !== $empresa->id, 403);

        $metodoPago->activo = ! $metodoPago->activo;
        $metodoPago->save();

        return redirect()->route('metodoPago.index')->with(
            'success',
            $metodoPago->activo ? 'Método activado.' : 'Método desactivado.'
        );
    }

    // ---------------------------------------------------------------

    private function rules(int $empresaId, ?int $ignoreId = null): array
    {
        return [
            'nombre' => [
                'required', 'string', 'max:100',
                Rule::unique((new MetodoPago)->getTable(), 'nombre')
                    ->where('empresa_id', $empresaId)
                    ->ignore($ignoreId),
            ],
            'observaciones' => ['nullable', 'string', 'max:255'],
            'icono'         => ['nullable', Rule::in(self::ICONOS)],
            'imagen'        => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'], // 2 MB
            'quitar_imagen' => ['nullable', 'boolean'],
        ];
    }

    private function borrarImagen(MetodoPago $metodoPago): void
    {
        if ($metodoPago->imagen) {
            Storage::disk('public')->delete($metodoPago->imagen);
        }
    }
}