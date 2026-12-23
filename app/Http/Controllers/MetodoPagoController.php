<?php

namespace App\Http\Controllers;

use App\Models\MetodoPago;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class MetodoPagoController extends Controller
{
    public function index(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403, 'El usuario no tiene empresa asignada.');

        $metodos = MetodoPago::where('empresa_id', $empresa->id)
            ->orderBy('id')
            ->get();

        return Inertia::render('MetodoPago/Index', [
            'metodos' => $metodos,
        ]);
    }

    public function store(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $data = $request->validate([
            'nombre'        => 'required|string|max:100|unique:metodo_pagos,nombre,NULL,id,empresa_id,' . $empresa->id,
            'observaciones' => 'nullable|string|max:255',
            'icono'         => 'nullable|string|max:30',
            'imagen'        => 'nullable|image|max:2048', // máx 2MB
        ]);

        $imagenPath = null;
        if ($request->hasFile('imagen')) {
            $imagenPath = $request->file('imagen')->store("metodos_pago/{$empresa->id}", 'public');
        }

        MetodoPago::create([
            'empresa_id'    => $empresa->id,
            'nombre'        => $data['nombre'],
            'observaciones' => $data['observaciones'] ?? null,
            'icono'         => $data['icono'] ?? null,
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

        $data = $request->validate([
            'nombre'        => 'required|string|max:100|unique:metodo_pagos,nombre,' . $metodoPago->id . ',id,empresa_id,' . $empresa->id,
            'observaciones' => 'nullable|string|max:255',
            'icono'         => 'nullable|string|max:30',
            'imagen'        => 'nullable|image|max:2048',
        ]);

        if ($request->hasFile('imagen')) {
            if ($metodoPago->imagen) {
                Storage::disk('public')->delete($metodoPago->imagen);
            }
            $data['imagen'] = $request->file('imagen')->store("metodos_pago/{$empresa->id}", 'public');
        }

        $metodoPago->update($data);

        return redirect()->route('metodoPago.index')
            ->with('success', 'Método de pago actualizado.');
    }

    public function destroy(Request $request, MetodoPago $metodoPago)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $metodoPago->empresa_id !== $empresa->id, 403);

        if ($metodoPago->imagen) {
            Storage::disk('public')->delete($metodoPago->imagen);
        }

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
}