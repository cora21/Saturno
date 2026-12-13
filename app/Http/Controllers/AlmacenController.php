<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Almacen;
use Inertia\Inertia;

class AlmacenController extends Controller{

    public function index(Request $request) {
        // Traemos todos los almacenes de la base de datos
        $almacenes = Almacen::all();

        // En vez de return view(), renderizamos el componente de React
        // que crearemos en: resources/js/Pages/Almacen/Index.tsx (o .jsx)
        return Inertia::render('Almacen/Index', [
            'almacenes' => $almacenes
        ]);
    }

public function store(Request $request)
{
    $validatedData = $request->validate([
        'nombre'        => 'required|max:255|unique:almacenes,nombre',
        'direccion'     => 'nullable|max:255',
        'observaciones' => 'nullable|max:1000',
        'activo'        => 'boolean',
    ], [
        'nombre.required' => 'El nombre es obligatorio.',
        'nombre.unique'   => 'Ya existe un almacén con ese nombre.',
        'nombre.max'      => 'El nombre no puede tener más de 255 caracteres.',
        'direccion.max'   => 'La dirección no puede tener más de 255 caracteres.',
        'observaciones.max' => 'Las observaciones no pueden tener más de 1000 caracteres.',
    ]);

    Almacen::create($validatedData);

    return redirect()->route('almacen.index')->with('success', 'Almacén registrado exitosamente.');
}
    public function show($id){
        $almacen = Almacen::find($id);
        return view('layouts.almacen.show', compact('almacen'));
    }




    public function edit($id){
        $almacen = Almacen::find($id);
        return view('layouts.almacen.edit', compact('almacen'));
    }


    public function update(Request $request, $id){
    $almacen = Almacen::findOrFail($id);

    $validatedData = $request->validate([
        'nombre'        => 'sometimes|required|max:255|unique:almacenes,nombre,' . $id,
        'direccion'     => 'sometimes|nullable|max:255',
        'observaciones' => 'sometimes|nullable|max:1000',
        'activo'        => 'sometimes|boolean',
    ], [
        'nombre.required' => 'Este campo es obligatorio.',
        'nombre.unique'   => 'Ya existe un almacén con ese nombre.',
        'nombre.max'      => 'El nombre no puede tener más de 255 caracteres.',
        'direccion.max'   => 'La dirección no puede tener más de 255 caracteres.',
        'observaciones.max' => 'Las observaciones no pueden tener más de 1000 caracteres.',
    ]);

    $almacen->update($validatedData);

    return redirect()->route('almacen.index')->with('success', 'Almacén actualizado exitosamente.');
}

    public function toggleActivo($id){
    $almacen = Almacen::findOrFail($id);
    $almacen->activo = !$almacen->activo;
    $almacen->save();

    return redirect()->route('almacen.index')->with(
        'success',
        $almacen->activo
            ? 'Almacén activado correctamente.'
            : 'Almacén desactivado correctamente.'
    );
}

public function destroy($id){
    $almacen = Almacen::findOrFail($id);
    $nombre = $almacen->nombre;
    $almacen->delete();

    return redirect()->route('almacen.index')->with(
        'success',
        "Almacén «{$nombre}» eliminado correctamente."
    );
}


}
