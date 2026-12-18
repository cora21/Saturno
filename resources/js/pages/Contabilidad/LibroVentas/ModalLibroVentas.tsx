import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { X, Plus, Check, AlertTriangle, Loader2 } from 'lucide-react';

// ============ RUTAS DEL BACKEND (ajústalas aquí si las tuyas son otras) ============
const BASE = '/contabilidad/libro-ventas';
export const API = {
    data: `${BASE}/data`,                                  // GET  ?mes&anio
    resumen: `${BASE}/resumen`,                            // GET  ?mes&anio
    ventas: BASE,                                          // POST crear factura
    venta: (id: number) => `${BASE}/${id}`,                // PUT editar · DELETE eliminar
    bulkDelete: `${BASE}/bulk-delete`,                     // POST { ids }
    reorder: `${BASE}/reorder`,                            // POST { items: [{ id: 'v-1' | 'n-2' }] }
    notasDe: (ventaId: number) => `${BASE}/${ventaId}/notas`, // POST crear nota de una factura
    nota: (id: number) => `${BASE}/notas/${id}`,           // PUT editar · DELETE eliminar
    clientes: '/contabilidad/clientes',                    // POST crear cliente (ver parches del backend)
};

// ============ TIPOS ============
export interface ClienteOpt {
    id: number;
    rif: string;
    razon_social: string;
    porcentaje_retencion: number;
}

export interface VentaEdit {
    ventaId: number;
    clienteId: number;
    fecha: string;           // yyyy-mm-dd
    nFactura: string;
    nControl: string;
    regMaquina: string;
    base16: number;
    base8: number;
    noGrav: number;
    expo: number;
    pct: number;
}

export interface FacturaOpt {
    ventaId: number;
    label: string;
    iva: number;            // IVA total de la factura (16% + 8%)
}

// ============ UTILIDADES ============
export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// Acepta "1.234,56" o "1234.56". Vacío = 0. Inválido = null.
export const parseMonto = (txt: string): number | null => {
    const t = txt.trim().replace(/\s/g, '');
    if (t === '') return 0;
    const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
    const n = Number(norm);
    return Number.isFinite(n) ? r2(n) : null;
};

export const fmtMonto = (n: number) =>
    new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const toField = (n: number) => (n ? String(n).replace('.', ',') : '');

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ANIOS = [2023, 2024, 2025, 2026, 2027, 2028, 2029];

const errorMsg = (e: any): string =>
    e?.response?.data?.message ?? (e?.response ? 'No se pudo guardar.' : 'No hay conexión con el servidor.');

const fieldErrors = (e: any): Record<string, string> => {
    const out: Record<string, string> = {};
    const errs = e?.response?.data?.errors;
    if (errs) Object.keys(errs).forEach(k => { out[k] = errs[k][0]; });
    return out;
};

const hoyIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Fecha por defecto: hoy si estás en el mes actual; si no, el día 1 del periodo
const defaultFecha = (mes: string, anio: string) => {
    const h = hoyIso();
    return h.slice(0, 7) === `${anio}-${mes}` ? h : `${anio}-${mes}-01`;
};

const inputCls = (err?: boolean) =>
    `w-full bg-slate-800 border rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 ${
        err ? 'border-red-500 focus:ring-red-500' : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500'
    }`;

// ============ PIEZAS COMUNES ============
function Field({ label, error, hint, className = '', children }: {
    label: string; error?: string; hint?: string; className?: string; children: React.ReactNode;
}) {
    return (
        <label className={`flex flex-col gap-1 ${className}`}>
            <span className="text-xs font-medium text-slate-400">{label}</span>
            {children}
            {error ? <span className="text-xs text-red-400">{error}</span> : hint ? <span className="text-[11px] text-slate-500">{hint}</span> : null}
        </label>
    );
}

function ModalShell({ title, subtitle, onClose, footer, children, wide }: {
    title: string; subtitle?: string; onClose: () => void; footer: React.ReactNode; children: React.ReactNode; wide?: boolean;
}) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    // No se cierra al hacer clic afuera, para no perder lo que ya escribiste
    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
            <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} my-8 bg-slate-900 border border-slate-700 rounded-xl shadow-xl`}>
                <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-800">
                    <div>
                        <h2 className="text-base font-semibold text-slate-100">{title}</h2>
                        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
                    </div>
                    <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800" title="Cerrar (Esc)">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <div className="px-6 py-5 flex flex-col gap-5">{children}</div>
                <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4 border-t border-slate-800">{footer}</div>
            </div>
        </div>
    );
}

const btnGhost = 'px-3 py-2 text-xs font-medium rounded-lg border bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors';
const btnPrimary = 'inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

function Preview({ label, value, tone }: { label: string; value: number; tone?: 'accent' | 'total' }) {
    return (
        <div className={`rounded-lg border px-3 py-2 ${tone === 'total' ? 'bg-indigo-950/40 border-indigo-800/60' : 'bg-slate-800/50 border-slate-700'}`}>
            <div className="text-[10px] text-slate-500">{label}</div>
            <div className={`text-sm font-semibold tabular-nums ${tone === 'accent' ? 'text-indigo-300' : tone === 'total' ? 'text-indigo-200' : 'text-slate-100'}`}>
                {fmtMonto(value)}
            </div>
        </div>
    );
}

// =====================================================================
//  MODAL DE FACTURA (crear / editar)
// =====================================================================
interface FormState {
    fecha: string; nFactura: string; nControl: string; regMaquina: string;
    base16: string; base8: string; noGrav: string; expo: string;
    pct: number; pm: string; pa: string;
}

interface ModalProps {
    mes: string;
    anio: string;
    clientes: ClienteOpt[];
    venta?: VentaEdit | null;               // si viene, es edición
    onClose: () => void;
    onSaved: (msg: string) => void;          // el padre recarga la tabla
    onClienteCreated: (c: ClienteOpt) => void;
}

export default function ModalLibroVentas({ mes, anio, clientes, venta, onClose, onSaved, onClienteCreated }: ModalProps) {
    const isEdit = !!venta;

    const blank = (): FormState => ({
        fecha: defaultFecha(mes, anio), nFactura: '', nControl: '', regMaquina: '',
        base16: '', base8: '', noGrav: '', expo: '', pct: 0, pm: mes, pa: anio,
    });

    const [f, setF] = useState<FormState>(() =>
        venta
            ? {
                  fecha: venta.fecha, nFactura: venta.nFactura, nControl: venta.nControl, regMaquina: venta.regMaquina,
                  base16: toField(venta.base16), base8: toField(venta.base8), noGrav: toField(venta.noGrav), expo: toField(venta.expo),
                  pct: venta.pct, pm: mes, pa: anio,
              }
            : blank()
    );
    const [clienteId, setClienteId] = useState<number | null>(venta?.clienteId ?? null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [general, setGeneral] = useState('');
    const [saving, setSaving] = useState(false);

    // Combobox de cliente
    const [query, setQuery] = useState('');
    const [listOpen, setListOpen] = useState(false);
    const cliRef = useRef<HTMLInputElement>(null);
    const selected = clientes.find(c => c.id === clienteId) ?? null;
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return clientes.filter(c => !q || c.rif.toLowerCase().includes(q) || c.razon_social.toLowerCase().includes(q)).slice(0, 50);
    }, [clientes, query]);

    // Cliente nuevo (rápido)
    const [newCli, setNewCli] = useState(false);
    const [nc, setNc] = useState({ rif: '', razon_social: '', porcentaje_retencion: 0 });
    const [ncErr, setNcErr] = useState('');
    const [ncSaving, setNcSaving] = useState(false);

    useEffect(() => { if (!isEdit) cliRef.current?.focus(); }, [isEdit]);

    const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setF(p => ({ ...p, [k]: e.target.value }));
        setErrors(p => ({ ...p, ...(k === 'nFactura' ? { n_factura: '' } : {}) }));
    };

    const pickCliente = (c: ClienteOpt) => {
        setClienteId(c.id);
        setF(p => ({ ...p, pct: c.porcentaje_retencion }));   // sugiere su % de retención
        setListOpen(false);
        setQuery('');
        setErrors(p => ({ ...p, cliente_id: '' }));
    };

    // ---- Cálculo en vivo (el backend recalcula y es quien manda) ----
    const n16 = parseMonto(f.base16), n8 = parseMonto(f.base8), nNo = parseMonto(f.noGrav), nEx = parseMonto(f.expo);
    const montosInvalidos = [n16, n8, nNo, nEx].some(v => v === null);
    const b16 = n16 ?? 0, b8 = n8 ?? 0;
    const iva16 = r2(b16 * 0.16);
    const iva8 = r2(b8 * 0.08);
    const conIva = r2(b16 + iva16 + b8 + iva8);
    const retenido = r2((iva16 + iva8) * (f.pct / 100));

    const fueraDePeriodo = f.fecha && f.fecha.slice(0, 7) !== `${f.pa}-${f.pm}`;

    const saveCliente = async () => {
        setNcErr('');
        if (!nc.rif.trim() || !nc.razon_social.trim()) { setNcErr('Indica RIF y razón social.'); return; }
        setNcSaving(true);
        try {
            const { data } = await axios.post(API.clientes, nc);
            const c: ClienteOpt = data.cliente;
            onClienteCreated(c);
            pickCliente(c);
            setNewCli(false);
            setNc({ rif: '', razon_social: '', porcentaje_retencion: 0 });
        } catch (e) {
            setNcErr(fieldErrors(e).rif || fieldErrors(e).razon_social || errorMsg(e));
        } finally {
            setNcSaving(false);
        }
    };

    const save = async (andNew: boolean) => {
        const errs: Record<string, string> = {};
        if (!clienteId) errs.cliente_id = 'Selecciona un cliente.';
        if (!f.fecha) errs.fecha = 'Indica la fecha.';
        if (!f.nFactura.trim()) errs.n_factura = 'Indica el N° de factura.';
        if (montosInvalidos) errs.montos = 'Hay montos con formato inválido.';
        else if (!b16 && !b8 && !(nNo ?? 0) && !(nEx ?? 0)) errs.montos = 'Ingresa al menos un monto.';
        setErrors(errs);
        setGeneral('');
        if (Object.keys(errs).length) return;

        const payload = {
            cliente_id: clienteId,
            periodo_mes: Number(f.pm),
            periodo_anio: Number(f.pa),
            fecha: f.fecha,
            n_factura: f.nFactura.trim(),
            n_control: f.nControl.trim() || null,
            reg_maquina: f.regMaquina.trim() || null,
            ventas_con_iva: conIva,
            ventas_no_gravadas: nNo ?? 0,
            base_16: b16,
            base_8: b8,
            ventas_exportacion: nEx ?? 0,
            porcentaje_retencion: f.pct,
        };

        setSaving(true);
        try {
            if (venta) await axios.put(API.venta(venta.ventaId), payload);
            else await axios.post(API.ventas, payload);
            onSaved(isEdit ? 'Factura actualizada' : 'Factura registrada');
            if (andNew && !isEdit) {
                // Conserva fecha y periodo; limpia lo demás para cargar la siguiente
                setF(p => ({ ...blank(), fecha: p.fecha, pm: p.pm, pa: p.pa }));
                setClienteId(null);
                setErrors({});
                cliRef.current?.focus();
            } else {
                onClose();
            }
        } catch (e) {
            const fe = fieldErrors(e);
            setErrors({
                ...fe,
                ...(fe.base_16 || fe.base_8 || fe.ventas_no_gravadas || fe.ventas_exportacion
                    ? { montos: fe.base_16 || fe.base_8 || fe.ventas_no_gravadas || fe.ventas_exportacion }
                    : {}),
            });
            setGeneral(Object.keys(fe).length ? 'Revisa los campos marcados.' : errorMsg(e));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalShell
            wide
            title={isEdit ? 'Editar factura' : 'Nuevo registro de venta'}
            subtitle={`Periodo ${MESES[Number(mes) - 1]} ${anio}`}
            onClose={onClose}
            footer={
                <>
                    {general && <span className="mr-auto text-xs text-red-400">{general}</span>}
                    <button type="button" onClick={onClose} className={btnGhost}>Cancelar</button>
                    {!isEdit && (
                        <button type="button" disabled={saving} onClick={() => save(true)} className={`${btnGhost} disabled:opacity-60`}>
                            Guardar y agregar otra
                        </button>
                    )}
                    <button type="button" disabled={saving} onClick={() => save(false)} className={btnPrimary}>
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        {isEdit ? 'Guardar cambios' : 'Guardar'}
                    </button>
                </>
            }
        >
            {/* ---------- Cliente ---------- */}
            <section className="flex flex-col gap-3">
                <div className="flex items-end gap-2">
                    <Field label="Cliente" error={errors.cliente_id} className="flex-1 relative">
                        <input
                            ref={cliRef}
                            value={listOpen ? query : selected ? `${selected.rif} · ${selected.razon_social}` : ''}
                            onChange={e => { setQuery(e.target.value); setListOpen(true); }}
                            onFocus={() => { setListOpen(true); setQuery(''); }}
                            onBlur={() => setListOpen(false)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') { e.preventDefault(); if (filtered[0]) pickCliente(filtered[0]); }
                            }}
                            placeholder="Busca por RIF o razón social…"
                            className={inputCls(!!errors.cliente_id)}
                            autoComplete="off"
                        />
                        {listOpen && (
                            <div className="absolute left-0 right-0 top-full mt-1 z-10 max-h-56 overflow-auto bg-slate-900 border border-slate-700 rounded-lg shadow-xl">
                                {filtered.length === 0 && (
                                    <div className="px-3 py-2 text-xs text-slate-500">
                                        Sin resultados. Usa «Nuevo cliente» para crearlo.
                                    </div>
                                )}
                                {filtered.map(c => (
                                    <button
                                        type="button"
                                        key={c.id}
                                        onMouseDown={e => { e.preventDefault(); pickCliente(c); }}
                                        className="w-full text-left px-3 py-2 text-xs hover:bg-slate-800 flex gap-3"
                                    >
                                        <span className="font-mono text-slate-400 shrink-0">{c.rif}</span>
                                        <span className="text-slate-200 truncate">{c.razon_social}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </Field>
                    <button type="button" onClick={() => setNewCli(o => !o)} className={`${btnGhost} inline-flex items-center gap-1.5 whitespace-nowrap`}>
                        <Plus className="w-3.5 h-3.5" /> Nuevo cliente
                    </button>
                </div>

                {newCli && (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 rounded-lg border border-slate-700 bg-slate-800/40">
                        <Field label="RIF" className="sm:col-span-3">
                            <input value={nc.rif} onChange={e => setNc(p => ({ ...p, rif: e.target.value.toUpperCase() }))} placeholder="J-12345678-9" className={`${inputCls()} font-mono`} />
                        </Field>
                        <Field label="Razón social" className="sm:col-span-5">
                            <input value={nc.razon_social} onChange={e => setNc(p => ({ ...p, razon_social: e.target.value.toUpperCase() }))} className={inputCls()} />
                        </Field>
                        <Field label="Retención" className="sm:col-span-2">
                            <select value={nc.porcentaje_retencion} onChange={e => setNc(p => ({ ...p, porcentaje_retencion: Number(e.target.value) }))} className={inputCls()}>
                                <option value={0}>0%</option><option value={75}>75%</option><option value={100}>100%</option>
                            </select>
                        </Field>
                        <div className="sm:col-span-2 flex items-end">
                            <button type="button" onClick={saveCliente} disabled={ncSaving} className={`${btnPrimary} w-full justify-center`}>
                                {ncSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Crear'}
                            </button>
                        </div>
                        {ncErr && <span className="sm:col-span-12 text-xs text-red-400">{ncErr}</span>}
                    </div>
                )}
            </section>

            {/* ---------- Documento ---------- */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Fecha" error={errors.fecha}>
                    <input type="date" value={f.fecha} onChange={set('fecha')} className={inputCls(!!errors.fecha)} />
                </Field>
                <Field label="N° Factura" error={errors.n_factura}>
                    <input value={f.nFactura} onChange={set('nFactura')} placeholder="000136" className={`${inputCls(!!errors.n_factura)} font-mono`} />
                </Field>
                <Field label="N° Control (opcional)" error={errors.n_control}>
                    <input value={f.nControl} onChange={set('nControl')} placeholder="00-1232" className={`${inputCls(!!errors.n_control)} font-mono`} />
                </Field>
                <Field label="Reg. Máquina (opcional)" error={errors.reg_maquina}>
                    <input value={f.regMaquina} onChange={set('regMaquina')} placeholder="Z-987654" className={`${inputCls(!!errors.reg_maquina)} font-mono`} />
                </Field>

                <Field label="Periodo (mes)" className="col-span-1">
                    <select value={f.pm} onChange={set('pm')} className={inputCls()}>
                        {MESES.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
                    </select>
                </Field>
                <Field label="Periodo (año)" className="col-span-1">
                    <select value={f.pa} onChange={set('pa')} className={inputCls()}>
                        {ANIOS.map(y => <option key={y} value={String(y)}>{y}</option>)}
                    </select>
                </Field>
                {fueraDePeriodo && (
                    <div className="col-span-2 flex items-center gap-2 text-xs text-amber-300 bg-amber-950/40 border border-amber-700/50 rounded-lg px-3">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        La fecha no corresponde al periodo elegido.
                    </div>
                )}
            </section>

            {/* ---------- Montos ---------- */}
            <section className="flex flex-col gap-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {([
                        ['base16', 'Base imponible 16%'],
                        ['base8', 'Base imponible 8%'],
                        ['noGrav', 'Ventas no gravadas'],
                        ['expo', 'Exportaciones'],
                    ] as const).map(([k, label]) => (
                        <Field key={k} label={label}>
                            <input
                                inputMode="decimal"
                                value={f[k]}
                                onChange={set(k)}
                                placeholder="0,00"
                                className={`${inputCls(parseMonto(f[k]) === null)} text-right tabular-nums`}
                            />
                        </Field>
                    ))}
                </div>
                {errors.montos && <span className="text-xs text-red-400 -mt-1">{errors.montos}</span>}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Preview label="IVA 16%" value={iva16} tone="accent" />
                    <Preview label="IVA 8%" value={iva8} tone="accent" />
                    <Preview label="Ventas con IVA" value={conIva} tone="total" />
                    <Preview label="IVA retenido" value={retenido} />
                </div>

                <Field label="Retención que te hace el cliente" hint="Se calcula sobre el IVA (16% + 8%). El débito fiscal no cambia." className="sm:w-1/2">
                    <select value={f.pct} onChange={e => setF(p => ({ ...p, pct: Number(e.target.value) }))} className={inputCls()}>
                        <option value={0}>Sin retención (0%)</option>
                        <option value={75}>75%</option>
                        <option value={100}>100%</option>
                    </select>
                </Field>
                <p className="text-[11px] text-slate-500">Los cálculos son una vista previa; el sistema los recalcula al guardar.</p>
            </section>
        </ModalShell>
    );
}

// =====================================================================
//  MODAL DE NOTA DE DÉBITO / CRÉDITO
// =====================================================================
interface NotaProps {
    mes: string;
    anio: string;
    facturas: FacturaOpt[];          // facturas del periodo que se está viendo
    ventaIdInicial?: number | null;
    onClose: () => void;
    onSaved: (msg: string) => void;
}

export function ModalNotaAjuste({ mes, anio, facturas, ventaIdInicial, onClose, onSaved }: NotaProps) {
    const [ventaId, setVentaId] = useState<number | ''>(ventaIdInicial ?? '');
    const [tipo, setTipo] = useState<'debito' | 'credito'>('credito');
    const [nNota, setNNota] = useState('');
    const [fecha, setFecha] = useState(defaultFecha(mes, anio));
    const [pm, setPm] = useState(mes);
    const [pa, setPa] = useState(anio);
    const [base, setBase] = useState('');
    const [concepto, setConcepto] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [general, setGeneral] = useState('');
    const [saving, setSaving] = useState(false);

    const factura = facturas.find(x => x.ventaId === ventaId) ?? null;
    const nBase = parseMonto(base);
    const iva = r2((nBase ?? 0) * 0.16);
    const fueraDePeriodo = fecha && fecha.slice(0, 7) !== `${pa}-${pm}`;

    const save = async () => {
        const errs: Record<string, string> = {};
        if (!ventaId) errs.libro_venta_id = 'Selecciona la factura afectada.';
        if (!nNota.trim()) errs.n_nota = 'Indica el N° de la nota.';
        if (!fecha) errs.fecha = 'Indica la fecha.';
        if (nBase === null || nBase <= 0) errs.monto_base = 'Ingresa una base mayor a 0.';
        else if (tipo === 'credito' && factura && iva > factura.iva) errs.monto_base = 'El IVA de la nota supera el IVA de la factura.';
        setErrors(errs);
        setGeneral('');
        if (Object.keys(errs).length) return;

        setSaving(true);
        try {
            await axios.post(API.notasDe(Number(ventaId)), {
                tipo,
                n_nota: nNota.trim(),
                fecha,
                periodo_mes: Number(pm),
                periodo_anio: Number(pa),
                monto_base: nBase,
                monto_iva: iva,
                concepto: concepto.trim() || null,
            });
            onSaved(tipo === 'debito' ? 'Nota de débito registrada' : 'Nota de crédito registrada');
            onClose();
        } catch (e) {
            const fe = fieldErrors(e);
            setErrors(fe);
            setGeneral(Object.keys(fe).length ? 'Revisa los campos marcados.' : errorMsg(e));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalShell
            title="Nueva nota de débito / crédito"
            subtitle="Las notas siempre se calculan al 16%"
            onClose={onClose}
            footer={
                <>
                    {general && <span className="mr-auto text-xs text-red-400">{general}</span>}
                    <button type="button" onClick={onClose} className={btnGhost}>Cancelar</button>
                    <button type="button" disabled={saving} onClick={save} className={btnPrimary}>
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        Guardar nota
                    </button>
                </>
            }
        >
            <div className="flex gap-2">
                {(['credito', 'debito'] as const).map(t => (
                    <button
                        key={t}
                        type="button"
                        onClick={() => setTipo(t)}
                        className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                            tipo === t ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                        {t === 'credito' ? 'Nota de crédito (resta)' : 'Nota de débito (suma)'}
                    </button>
                ))}
            </div>

            <Field label="Factura afectada" error={errors.libro_venta_id} hint={facturas.length === 0 ? 'No hay facturas en el periodo que estás viendo.' : undefined}>
                <select value={ventaId} onChange={e => setVentaId(e.target.value ? Number(e.target.value) : '')} className={inputCls(!!errors.libro_venta_id)}>
                    <option value="">Selecciona…</option>
                    {facturas.map(x => <option key={x.ventaId} value={x.ventaId}>{x.label}</option>)}
                </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
                <Field label="N° de nota" error={errors.n_nota}>
                    <input value={nNota} onChange={e => setNNota(e.target.value)} className={`${inputCls(!!errors.n_nota)} font-mono`} />
                </Field>
                <Field label="Fecha" error={errors.fecha}>
                    <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} className={inputCls(!!errors.fecha)} />
                </Field>
                <Field label="Imputa al mes">
                    <select value={pm} onChange={e => setPm(e.target.value)} className={inputCls()}>
                        {MESES.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
                    </select>
                </Field>
                <Field label="Imputa al año">
                    <select value={pa} onChange={e => setPa(e.target.value)} className={inputCls()}>
                        {ANIOS.map(y => <option key={y} value={String(y)}>{y}</option>)}
                    </select>
                </Field>
            </div>
            {fueraDePeriodo && (
                <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-950/40 border border-amber-700/50 rounded-lg px-3 py-2 -mt-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    La fecha de la nota es de otro periodo al que imputa. Es válido (por ejemplo, una anulación).
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <Field label="Base imponible" error={errors.monto_base}>
                    <input inputMode="decimal" value={base} onChange={e => setBase(e.target.value)} placeholder="0,00" className={`${inputCls(!!errors.monto_base || nBase === null)} text-right tabular-nums`} />
                </Field>
                <Preview label="IVA 16%" value={iva} tone="accent" />
            </div>
            {tipo === 'credito' && factura && (
                <p className="text-[11px] text-slate-500 -mt-3">IVA de la factura afectada: {fmtMonto(factura.iva)}</p>
            )}

            <Field label="Concepto (opcional)" error={errors.concepto}>
                <input value={concepto} onChange={e => setConcepto(e.target.value)} className={inputCls(!!errors.concepto)} />
            </Field>
        </ModalShell>
    );
}