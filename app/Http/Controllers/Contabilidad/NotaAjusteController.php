<?php

namespace App\Http\Controllers\Contabilidad;

use App\Http\Controllers\Controller;
use App\Models\LibroVenta;
use App\Models\NotaAjuste;
use Illuminate\Http\Request;

class NotaAjusteController extends Controller
{
    /**
     * Crear nota de débito o crédito para una factura.
     * Validación: las notas de crédito no pueden superar el IVA de la factura.
     */
    public function store(Request $request, LibroVenta $venta)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $venta->empresa_id !== $empresa->id, 403);

        $data = $this->validateNota($request, $venta, null);

        // Orden: al final
        $data['libro_venta_id'] = $venta->id;
        $data['orden'] = (int) NotaAjuste::where('libro_venta_id', $venta->id)->max('orden') + 1;

        $nota = NotaAjuste::create($data);

        return response()->json(['nota' => $nota], 201);
    }

    /**
     * Actualizar nota.
     */
    public function update(Request $request, NotaAjuste $nota)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $nota->venta->empresa_id !== $empresa->id, 403);

        $data = $this->validateNota($request, $nota->venta, $nota->id);

        $nota->update($data);

        return response()->json(['nota' => $nota->fresh()]);
    }

    /**
     * Borrar nota.
     */
    public function destroy(Request $request, NotaAjuste $nota)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $nota->venta->empresa_id !== $empresa->id, 403);

        $nota->delete();

        return response()->json(['ok' => true]);
    }

    // ===================== Helpers =====================

    private function validateNota(Request $request, LibroVenta $venta, ?int $ignoreNotaId = null): array
    {
        $data = $request->validate([
            'tipo'          => 'required|in:debito,credito',
            'n_nota'        => [
                'required', 'string', 'max:30',
                function ($attr, $value, $fail) use ($request, $venta, $ignoreNotaId) {
                    $tipo = $request->input('tipo');
                    $q = NotaAjuste::where('libro_venta_id', $venta->id)
                        ->where('tipo', $tipo)
                        ->where('n_nota', $value);
                    if ($ignoreNotaId) $q->where('id', '!=', $ignoreNotaId);
                    if ($q->exists()) $fail('Ya existe una nota con ese número para esta factura y tipo.');
                },
            ],
            'fecha'         => 'required|date',
            'periodo_mes'   => 'required|integer|min:1|max:12',
            'periodo_anio'  => 'required|integer|min:2020|max:2100',
            'monto_base'    => 'required|numeric|min:0',
            'monto_iva'     => 'required|numeric|min:0',
            'concepto'      => 'nullable|string|max:255',
        ]);

        // Normalizar montos
        $data['monto_base'] = round((float) $data['monto_base'], 2);
        $data['monto_iva']  = round((float) $data['monto_iva'], 2);

        // Solo las notas de crédito tienen tope (no pueden superar el IVA de la factura)
        if ($data['tipo'] === 'credito') {
            $limiteIva = round((float) $venta->iva_16 + (float) $venta->iva_8, 2);

            $q = NotaAjuste::where('libro_venta_id', $venta->id)->where('tipo', 'credito');
            if ($ignoreNotaId) $q->where('id', '!=', $ignoreNotaId);
            $yaCredito = round((float) $q->sum('monto_iva'), 2);

            if (round($yaCredito + $data['monto_iva'], 2) > $limiteIva) {
                abort(422, 'La nota de crédito supera el IVA de la factura afectada.');
            }
        }

        return $data;
    }
}