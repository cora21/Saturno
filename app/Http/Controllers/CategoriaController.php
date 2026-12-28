<?php

namespace App\Http\Controllers;

use App\Models\Categoria;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CategoriaController extends Controller
{
    public function index(Request $request)
    {
        $categorias = Categoria::orderBy('orden')->orderBy('id')->get();

        return Inertia::render('Categoria/Index', [
            'categorias' => $categorias,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre'      => 'required|string|max:255|unique:categorias,nombre',
            'descripcion' => 'nullable|string|max:1000',
        ], [
            'nombre.required' => 'El nombre es obligatorio.',
            'nombre.unique'   => 'Ya existe una categoría con ese nombre.',
        ]);

        $data['orden']  = (int) Categoria::max('orden') + 1;
        $data['activo'] = true;

        Categoria::create($data);

        return redirect()->route('categoria.index')
            ->with('success', 'Categoría creada correctamente.');
    }

    public function update(Request $request, Categoria $categoria)
    {
        $data = $request->validate([
            'nombre'      => 'sometimes|required|string|max:255|unique:categorias,nombre,' . $categoria->id,
            'descripcion' => 'sometimes|nullable|string|max:1000',
            'activo'      => 'sometimes|boolean',
        ], [
            'nombre.required' => 'El nombre es obligatorio.',
            'nombre.unique'   => 'Ya existe una categoría con ese nombre.',
        ]);

        $categoria->update($data);

        return redirect()->route('categoria.index')
            ->with('success', 'Categoría actualizada.');
    }

    public function destroy(Categoria $categoria)
    {
        $nombre = $categoria->nombre;
        $categoria->delete();

        return redirect()->route('categoria.index')
            ->with('success', "Categoría «{$nombre}» eliminada.");
    }

    public function toggleActivo(Categoria $categoria)
    {
        $categoria->activo = ! $categoria->activo;
        $categoria->save();

        return redirect()->route('categoria.index')->with(
            'success',
            $categoria->activo ? 'Categoría activada.' : 'Categoría desactivada.'
        );
    }

    public function reorder(Request $request)
    {
        $data = $request->validate([
            'items'      => 'required|array',
            'items.*.id' => 'required|integer|exists:categorias,id',
        ]);

        DB::transaction(function () use ($data) {
            foreach ($data['items'] as $item) {
                Categoria::where('id', $item['id'])->update(['orden' => $item['orden']]);
            }
        });

        return response()->json(['ok' => true]);
    }

    public function bulkDelete(Request $request)
    {
        $data = $request->validate([
            'ids'   => 'required|array',
            'ids.*' => 'integer|exists:categorias,id',
        ]);

        Categoria::whereIn('id', $data['ids'])->delete();

        return response()->json(['ok' => true, 'deleted' => count($data['ids'])]);
    }
}