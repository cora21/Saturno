<?php

namespace App\Http\Controllers\Contabilidad;

use App\Http\Controllers\Controller;
use App\Models\Cliente;
use App\Models\LibroVenta;
use App\Models\NotaAjuste;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class LibroVentaController extends Controller
{
    /**
     * Vista Inertia (React).
     * Devuelve la empresa del usuario, el período seleccionado y los clientes
     * para que el modal pueda popular el select de clientes sin otro request.
     */
    public function index(Request $request)
    {
        $empresa = $request->user()->empresa;

        abort_if(! $empresa, 403, 'El usuario no tiene una empresa asignada.');

        $mes  = (int) $request->input('mes', now()->month);
        $anio = (int) $request->input('anio', now()->year);

        return Inertia::render('Contabilidad/LibroVentas/ventasIndex', [
            'empresa' => [
                'id'           => $empresa->id,
                'rif'          => $empresa->rif,
                'razon_social' => $empresa->razon_social,
            ],
            'periodo' => [
                'mes'  => $mes,
                'anio' => $anio,
            ],
            'clientes' => Cliente::where('empresa_id', $empresa->id)
                ->orderBy('razon_social')
                ->get(['id', 'rif', 'razon_social', 'porcentaje_retencion']),
        ]);
    }

    /**
     * Listado JSON: facturas + notas como filas planas, con N° Op. por posición.
     * Las notas van como filas propias (Camino A). La factura NO muestra los números
     * de las notas; el impacto se ve en los totales.
     */
    public function data(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $mes  = (int) $request->input('mes', now()->month);
        $anio = (int) $request->input('anio', now()->year);

        $ventas = LibroVenta::with([
                'cliente:id,rif,razon_social',
                'notas' => fn ($q) => $q->orderBy('orden')->orderBy('fecha')->orderBy('id'),
            ])
            ->where('empresa_id', $empresa->id)
            ->where('periodo_anio', $anio)
            ->where('periodo_mes', $mes)
            ->orderBy('orden')
            ->orderBy('fecha')
            ->orderBy('id')
            ->get();

        $filas = [];

        foreach ($ventas as $v) {
            // Fila de la factura
            $filas[] = [
                'id'                    => 'v-' . $v->id,
                'tipo_fila'             => 'factura',
                'venta_id'              => $v->id,
                'cliente_id'            => $v->cliente_id,
                'rif'                   => $v->cliente?->rif,
                'nombre'                => $v->cliente?->razon_social,
                'fecha'                 => $v->fecha?->format('d/m/Y'),
                'n_factura'             => $v->n_factura,
                'n_control'             => $v->n_control,
                'reg_maquina'           => $v->reg_maquina,
                'nota_debito'           => null,
                'nota_credito'          => null,
                'tipo_transac'          => null,
                'n_fact_afectada'       => null,
                'c_ventas_con_iva'      => (float) $v->ventas_con_iva,
                'c_ventas_no_gravadas'  => (float) $v->ventas_no_gravadas,
                'c_base_imponible'      => (float) $v->base_16,
                'c_iva_debito'          => (float) $v->iva_16,
                'c_base8'               => (float) $v->base_8,
                'c_iva8'                => (float) $v->iva_8,
                'ventas_exportacion'    => (float) $v->ventas_exportacion,
                'iva_retenido'          => (float) $v->iva_retenido,
                'porcentaje_retencion'  => $v->porcentaje_retencion,
            ];

            // Filas de las notas de esta factura
            foreach ($v->notas as $n) {
                $filas[] = [
                    'id'                    => 'n-' . $n->id,
                    'tipo_fila'             => 'nota',
                    'nota_id'               => $n->id,
                    'venta_afectada_id'     => $v->id,
                    'cliente_id'            => $v->cliente_id,
                    'rif'                   => $v->cliente?->rif,
                    'nombre'                => $v->cliente?->razon_social,
                    'fecha'                 => $n->fecha?->format('d/m/Y'),
                    'n_factura'             => null,
                    'n_control'             => null,
                    'reg_maquina'           => null,
                    'nota_debito'           => $n->tipo === 'debito'  ? $n->n_nota : null,
                    'nota_credito'          => $n->tipo === 'credito' ? $n->n_nota : null,
                    'tipo_transac'          => $n->tipo === 'debito' ? 'Débito' : 'Crédito',
                    'n_fact_afectada'       => $v->n_factura,
                    'c_ventas_con_iva'      => 0,
                    'c_ventas_no_gravadas'  => 0,
                    'c_base_imponible'      => (float) $n->monto_base,
                    'c_iva_debito'          => (float) $n->monto_iva,
                    'c_base8'               => 0,
                    'c_iva8'                => 0,
                    'ventas_exportacion'    => 0,
                    'iva_retenido'          => 0,
                    'porcentaje_retencion'  => 0,
                ];
            }
        }

        // N° Op. por posición
        foreach ($filas as $i => $f) {
            $filas[$i]['opeN'] = $i + 1;
        }

        return response()->json(['rows' => $filas]);
    }

    /**
     * Crear factura. El IVA se recalcula en backend (doble cálculo).
     */
    public function store(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $data = $this->validateVenta($request, $empresa->id);

        // Verificar que el cliente pertenezca a la empresa
        $cliente = Cliente::where('empresa_id', $empresa->id)
            ->findOrFail($data['cliente_id']);

        $payload = $this->recalcularMontos($data, $cliente);
        $payload['empresa_id'] = $empresa->id;

        // Orden: al final (para que el N° Op. sea el último)
        $payload['orden'] = (int) LibroVenta::where('empresa_id', $empresa->id)
            ->where('periodo_anio', $data['periodo_anio'])
            ->where('periodo_mes', $data['periodo_mes'])
            ->max('orden') + 1;

        $venta = LibroVenta::create($payload);

        return response()->json(['venta' => $venta->load('cliente:id,rif,razon_social')], 201);
    }

    /**
     * Actualizar factura. Recalcula IVA y retención.
     */
    public function update(Request $request, LibroVenta $venta)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $venta->empresa_id !== $empresa->id, 403);

        $data = $this->validateVenta($request, $empresa->id, $venta->id);

        $cliente = Cliente::where('empresa_id', $empresa->id)
            ->findOrFail($data['cliente_id']);

        $payload = $this->recalcularMontos($data, $cliente);

        $venta->update($payload);

        return response()->json(['venta' => $venta->fresh('cliente:id,rif,razon_social')]);
    }

    /**
     * Borrar factura (cascade borra notas).
     */
    public function destroy(Request $request, LibroVenta $venta)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa || $venta->empresa_id !== $empresa->id, 403);

        $venta->delete();

        return response()->json(['ok' => true]);
    }

    /**
     * Borrar varias facturas (y sus notas en cascada).
     */
    public function bulkDelete(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $ids = $request->validate([
            'ids'   => 'required|array',
            'ids.*' => 'integer|exists:libro_ventas,id',
        ])['ids'];

        // Solo las de esta empresa
        $del = LibroVenta::where('empresa_id', $empresa->id)
            ->whereIn('id', $ids)
            ->delete();

        return response()->json(['ok' => true, 'deleted' => $del]);
    }

    /**
     * Reordenar (drag & drop). Recibe el orden de filas visibles (facturas y notas
     * mezcladas). Actualiza 'orden' en cada entidad y renumera por posición.
     */
    public function reorder(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $data = $request->validate([
            'items'          => 'required|array',
            'items.*.id'     => 'required|string', // "v-12" o "n-34"
        ]);

        DB::transaction(function () use ($data, $empresa) {
            $pos = 1;
            foreach ($data['items'] as $item) {
                [$tipo, $id] = explode('-', $item['id']);
                $id = (int) $id;

                if ($tipo === 'v') {
                    LibroVenta::where('empresa_id', $empresa->id)
                        ->where('id', $id)
                        ->update(['orden' => $pos]);
                } elseif ($tipo === 'n') {
                    // Solo notas cuya factura pertenezca a la empresa
                    NotaAjuste::where('id', $id)
                        ->whereHas('venta', fn ($q) => $q->where('empresa_id', $empresa->id))
                        ->update(['orden' => $pos]);
                }
                $pos++;
            }
        });

        return response()->json(['ok' => true]);
    }

    /**
     * Resumen del período (totales del libro + ajustes de notas).
     */
    public function resumen(Request $request)
    {
        $empresa = $request->user()->empresa;
        abort_if(! $empresa, 403);

        $mes  = (int) $request->input('mes', now()->month);
        $anio = (int) $request->input('anio', now()->year);

        $v = LibroVenta::where('empresa_id', $empresa->id)
            ->where('periodo_anio', $anio)
            ->where('periodo_mes', $mes)
            ->selectRaw('
                COALESCE(SUM(ventas_con_iva), 0)        AS c_ventas,
                COALESCE(SUM(ventas_no_gravadas), 0)    AS c_nograv,
                COALESCE(SUM(base_16), 0)               AS s_base16,
                COALESCE(SUM(iva_16), 0)                AS s_iva16,
                COALESCE(SUM(base_8), 0)                AS s_base8,
                COALESCE(SUM(iva_8), 0)                 AS s_iva8,
                COALESCE(SUM(ventas_exportacion), 0)    AS s_exp,
                COALESCE(SUM(iva_retenido), 0)          AS s_ret
            ')
            ->first();

        // Notas imputadas a este período (por período de la nota, no de la factura)
        $notas = NotaAjuste::whereHas('venta', fn ($q) => $q->where('empresa_id', $empresa->id))
            ->where('periodo_anio', $anio)
            ->where('periodo_mes', $mes)
            ->selectRaw("
                COALESCE(SUM(CASE WHEN tipo = 'debito'  THEN monto_base ELSE 0 END), 0) AS deb_base,
                COALESCE(SUM(CASE WHEN tipo = 'debito'  THEN monto_iva  ELSE 0 END), 0) AS deb_iva,
                COALESCE(SUM(CASE WHEN tipo = 'credito' THEN monto_base ELSE 0 END), 0) AS cred_base,
                COALESCE(SUM(CASE WHEN tipo = 'credito' THEN monto_iva  ELSE 0 END), 0) AS cred_iva
            ")
            ->first();

        $debitoBase   = round((float) $v->s_iva16 + (float) $v->s_iva8, 2);
        $debitoAjuste = round((float) $notas->deb_iva - (float) $notas->cred_iva, 2);
        $totalDebito  = round($debitoBase + $debitoAjuste, 2);

        return response()->json([
            'ventas_con_iva'        => (float) $v->c_ventas,
            'ventas_no_gravadas'    => (float) $v->c_nograv,
            'base_16'               => (float) $v->s_base16,
            'iva_16'                => (float) $v->s_iva16,
            'base_8'                => (float) $v->s_base8,
            'iva_8'                 => (float) $v->s_iva8,
            'ventas_exportacion'    => (float) $v->s_exp,
            'iva_retenido'          => (float) $v->s_ret,

            'notas_debito_base'     => (float) $notas->deb_base,
            'notas_debito_iva'      => (float) $notas->deb_iva,
            'notas_credito_base'    => (float) $notas->cred_base,
            'notas_credito_iva'     => (float) $notas->cred_iva,

            'debito_fiscal_base'    => $debitoBase,
            'debito_fiscal_ajustes' => $debitoAjuste,
            'total_debito_fiscal'   => $totalDebito,
        ]);
    }

    // ===================== Helpers =====================

    /**
     * Valida el payload de factura. No valida iva_16 / iva_8 / iva_retenido
     * (se recalculan en backend).
     */
    private function validateVenta(Request $request, int $empresaId, ?int $ignoreVentaId = null): array
    {
        return $request->validate([
            'cliente_id'            => [
                'required', 'integer',
                // que el cliente sea de esta empresa
                function ($attr, $value, $fail) use ($empresaId) {
                    if (! Cliente::where('empresa_id', $empresaId)->where('id', $value)->exists()) {
                        $fail('El cliente seleccionado no pertenece a tu empresa.');
                    }
                },
            ],
            'periodo_mes'           => 'required|integer|min:1|max:12',
            'periodo_anio'          => 'required|integer|min:2020|max:2100',
            'fecha'                 => 'required|date',
            'n_factura'             => [
                'required', 'string', 'max:30',
                // único por empresa
                function ($attr, $value, $fail) use ($empresaId, $ignoreVentaId) {
                    $q = LibroVenta::where('empresa_id', $empresaId)->where('n_factura', $value);
                    if ($ignoreVentaId) $q->where('id', '!=', $ignoreVentaId);
                    if ($q->exists()) $fail('Ya existe una factura con ese número en tu empresa.');
                },
            ],
            'n_control'             => 'nullable|string|max:30',
            'reg_maquina'           => 'nullable|string|max:30',
            'ventas_con_iva'        => 'required|numeric|min:0',
            'ventas_no_gravadas'    => 'nullable|numeric|min:0',
            'base_16'               => 'nullable|numeric|min:0',
            'base_8'                => 'nullable|numeric|min:0',
            'ventas_exportacion'    => 'nullable|numeric|min:0',
            'porcentaje_retencion'  => 'required|integer|in:0,75,100',
        ]);
    }

    /**
     * Normaliza y recalcula IVA (16% y 8%) y retención en backend.
     * Ignora lo que venga en iva_16 / iva_8 / iva_retenido del front.
     */
    private function recalcularMontos(array $data, Cliente $cliente): array
    {
        $base16 = round((float) ($data['base_16'] ?? 0), 2);
        $base8  = round((float) ($data['base_8']  ?? 0), 2);

        $iva16 = round($base16 * 0.16, 2);
        $iva8  = round($base8  * 0.08, 2);

        // Retención: % sobre el IVA 16% (las notas y base 8 no suelen retenerse;
        // si tu caso incluye base 8, cambia aquí a ($iva16 + $iva8)).
        $pct = (int) ($data['porcentaje_retencion'] ?? 0);
        $retenido = round($iva16 * ($pct / 100), 2);

        return [
            'cliente_id'            => $data['cliente_id'],
            'periodo_mes'           => (int) $data['periodo_mes'],
            'periodo_anio'          => (int) $data['periodo_anio'],
            'fecha'                 => $data['fecha'],
            'n_factura'             => $data['n_factura'],
            'n_control'             => $data['n_control'] ?? null,
            'reg_maquina'           => $data['reg_maquina'] ?? null,
            'ventas_con_iva'        => round((float) $data['ventas_con_iva'], 2),
            'ventas_no_gravadas'    => round((float) ($data['ventas_no_gravadas'] ?? 0), 2),
            'base_16'               => $base16,
            'iva_16'                => $iva16,
            'base_8'                => $base8,
            'iva_8'                 => $iva8,
            'ventas_exportacion'    => round((float) ($data['ventas_exportacion'] ?? 0), 2),
            'porcentaje_retencion'  => $pct,
            'iva_retenido'          => $retenido,
        ];
    }
}