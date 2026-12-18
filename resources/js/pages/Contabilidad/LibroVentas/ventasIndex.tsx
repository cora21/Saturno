import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import AppLayout from '@/layouts2/AppLayout';
import {
    Calendar,
    Download,
    Printer,
    Maximize2,
    Minimize2,
    Settings2,
    GripVertical,
    Filter,
    FilterX,
    RotateCcw,
    Plus,
    Pencil,
    AlertTriangle,
    X,
    Eye,
    Trash2,
    Check,
    Loader2,
} from 'lucide-react';
import ModalLibroVentas, { ModalNotaAjuste, API, r2 } from './ModalLibroVentas';
import type { ClienteOpt, VentaEdit, FacturaOpt } from './ModalLibroVentas';

// ============ TIPOS ============
type DensityScale = 'normal' | 'compacto' | 'mini';

interface Props {
    empresa: { id: number; rif: string; razon_social: string };
    periodo: { mes: number; anio: number };
    clientes: ClienteOpt[];
}

// Fila tal como la manda LibroVentaController::data()
interface ApiRow {
    id: string;
    tipo_fila: 'factura' | 'nota';
    venta_id?: number;
    nota_id?: number;
    venta_afectada_id?: number;
    cliente_id: number;
    rif: string | null;
    nombre: string | null;
    fecha: string | null;
    n_factura: string | null;
    n_control: string | null;
    reg_maquina: string | null;
    nota_debito: string | null;
    nota_credito: string | null;
    tipo_transac: string | null;
    n_fact_afectada: string | null;
    c_ventas_con_iva: number;
    c_ventas_no_gravadas: number;
    c_base_imponible: number;
    c_iva_debito: number;
    c_base8: number;
    c_iva8: number;
    ventas_exportacion: number;
    iva_retenido: number;
    porcentaje_retencion: number;
}

interface VentaRow {
    id: string;                       // 'v-12' (factura) o 'n-3' (nota)
    tipoFila: 'factura' | 'nota';
    ventaId: number | null;
    notaId: number | null;
    ventaAfectadaId: number | null;
    clienteId: number;
    fecha: string;                    // dd/mm/aaaa
    rif: string;
    nombre: string;
    nDoc: string;
    nControl: string;
    regMaquina: string;
    notaDebito: string;
    notaCredito: string;
    tipoTransac: string;
    nFactAfectada: string;
    cVentasConIva: number;
    cVentasNoGravadas: number;
    cBaseImponible: number;           // Base 16%
    cIvaDebito: number;               // IVA 16%
    cBase8: number;
    cIva8: number;
    ventasExportacion: number;
    ivaRetenido: number;
    pctRet: number;
}

type DisplayRow = VentaRow & { opeN: number };

interface Resumen {
    ventas_con_iva: number; ventas_no_gravadas: number; base_16: number; iva_16: number;
    base_8: number; iva_8: number; ventas_exportacion: number; iva_retenido: number;
    notas_debito_base: number; notas_debito_iva: number; notas_credito_base: number; notas_credito_iva: number;
    debito_fiscal_base: number; debito_fiscal_ajustes: number; total_debito_fiscal: number;
}

const ZERO: Resumen = {
    ventas_con_iva: 0, ventas_no_gravadas: 0, base_16: 0, iva_16: 0, base_8: 0, iva_8: 0, ventas_exportacion: 0, iva_retenido: 0,
    notas_debito_base: 0, notas_debito_iva: 0, notas_credito_base: 0, notas_credito_iva: 0,
    debito_fiscal_base: 0, debito_fiscal_ajustes: 0, total_debito_fiscal: 0,
};

// Las notas de crédito restan: se muestran en negativo para que los totales cuadren solos
const toRow = (f: ApiRow): VentaRow => {
    const sign = f.nota_credito ? -1 : 1;
    return {
        id: f.id,
        tipoFila: f.tipo_fila,
        ventaId: f.venta_id ?? null,
        notaId: f.nota_id ?? null,
        ventaAfectadaId: f.venta_afectada_id ?? null,
        clienteId: f.cliente_id,
        fecha: f.fecha ?? '',
        rif: f.rif ?? '',
        nombre: f.nombre ?? '',
        nDoc: f.n_factura ?? '',
        nControl: f.n_control ?? '',
        regMaquina: f.reg_maquina ?? '',
        notaDebito: f.nota_debito ?? '',
        notaCredito: f.nota_credito ?? '',
        tipoTransac: f.tipo_transac ?? '',
        nFactAfectada: f.n_fact_afectada ?? '',
        cVentasConIva: f.c_ventas_con_iva,
        cVentasNoGravadas: f.c_ventas_no_gravadas,
        cBaseImponible: sign * f.c_base_imponible,
        cIvaDebito: sign * f.c_iva_debito,
        cBase8: f.c_base8,
        cIva8: f.c_iva8,
        ventasExportacion: f.ventas_exportacion,
        ivaRetenido: f.iva_retenido,
        pctRet: f.porcentaje_retencion ?? 0,
    };
};

interface Column {
    key: keyof DisplayRow;
    label: React.ReactNode;
    plain: string;
    width: number;
    align: 'left' | 'center' | 'right';
    kind: 'text' | 'mono' | 'money';
    accent?: boolean;
}

// ============ COLUMNAS ============
const COLUMNS: Column[] = [
    { key: 'opeN',              label: <>N°<br />Op.</>,                 plain: 'N° Op.',        width: 34,  align: 'center', kind: 'text' },
    { key: 'fecha',             label: 'Fecha',                          plain: 'Fecha',         width: 90,  align: 'center', kind: 'text' },
    { key: 'rif',               label: 'N° RIF',                         plain: 'RIF',           width: 115, align: 'center', kind: 'mono' },
    { key: 'nombre',            label: 'Nombre o Razón Social',          plain: 'Razón social',  width: 230, align: 'left',   kind: 'text' },
    { key: 'nDoc',              label: <>N°<br />Factura</>,             plain: 'Factura',       width: 80,  align: 'center', kind: 'mono' },
    { key: 'nControl',          label: <>N°<br />Control</>,             plain: 'Control',       width: 80,  align: 'center', kind: 'mono' },
    { key: 'regMaquina',        label: <>Reg.<br />Máquina</>,           plain: 'Reg. Máquina',  width: 90,  align: 'center', kind: 'mono' },
    { key: 'notaDebito',        label: <>N° Nota<br />de Débito</>,      plain: 'N. Débito',     width: 75,  align: 'center', kind: 'mono' },
    { key: 'notaCredito',       label: <>N° Nota<br />de Crédito</>,     plain: 'N. Crédito',    width: 75,  align: 'center', kind: 'mono' },
    { key: 'tipoTransac',       label: <>Tipo de<br />Transac.</>,       plain: 'Tipo',          width: 75,  align: 'center', kind: 'text' },
    { key: 'nFactAfectada',     label: <>N° Fact.<br />Afec.</>,         plain: 'Fact. Afec.',   width: 80,  align: 'center', kind: 'mono' },
    { key: 'cVentasConIva',     label: <>Ventas<br />con IVA</>,         plain: 'Ventas c/IVA',  width: 125, align: 'right',  kind: 'money' },
    { key: 'cVentasNoGravadas', label: <>Ventas<br />No Gravadas</>,     plain: 'No gravadas',   width: 105, align: 'right',  kind: 'money' },
    { key: 'cBaseImponible',    label: <>Base<br />16%</>,               plain: 'Base 16%',      width: 125, align: 'right',  kind: 'money' },
    { key: 'cIvaDebito',        label: <>IVA<br />16%</>,                plain: 'IVA 16%',       width: 115, align: 'right',  kind: 'money', accent: true },
    { key: 'cBase8',            label: <>Base<br />8%</>,                plain: 'Base 8%',       width: 90,  align: 'right',  kind: 'money' },
    { key: 'cIva8',             label: <>IVA<br />8%</>,                 plain: 'IVA 8%',        width: 80,  align: 'right',  kind: 'money', accent: true },
    { key: 'ventasExportacion', label: 'Exportac.',                      plain: 'Exportac.',     width: 90,  align: 'right',  kind: 'money' },
    { key: 'ivaRetenido',       label: <>IVA Ret.<br />(Compr.)</>,      plain: 'IVA Ret.',      width: 100, align: 'right',  kind: 'money' },
];

// Lo que se puede editar directo en la tabla (solo filas de factura).
// El IVA, "Ventas con IVA" y la retención los calcula el servidor.
const EDITABLE_KEYS: (keyof DisplayRow)[] = [
    'fecha', 'nDoc', 'nControl', 'regMaquina', 'cVentasNoGravadas', 'cBaseImponible', 'cBase8', 'ventasExportacion',
];

const DRAG_COL_WIDTH = 28;
const SELECT_COL_WIDTH = 30;
const MIN_COL_WIDTH = 28;
const STORAGE_KEY = 'libroVentas.layout.v1';
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ANIOS = [2023, 2024, 2025, 2026, 2027, 2028, 2029];

const defaultWidths = (): Record<string, number> =>
    Object.fromEntries(COLUMNS.map(c => [c.key as string, c.width]));

// ============ ESCALAS ============
const scaleConfig = {
    normal:   { text: 'text-[11px]', textXs: 'text-[10px]', padX: 'px-2',   padY: 'py-2' },
    compacto: { text: 'text-[10px]', textXs: 'text-[9px]',  padX: 'px-1.5', padY: 'py-1.5' },
    mini:     { text: 'text-[9px]',  textXs: 'text-[8px]',  padX: 'px-1',   padY: 'py-1' },
};
const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' };

// ============ PERSISTENCIA (solo preferencias de la vista) ============
const loadLayout = (): { widths: Record<string, number>; rowHeight: number; scale: DensityScale; hidden: string[] } => {
    const base = { widths: defaultWidths(), rowHeight: 44, scale: 'compacto' as DensityScale, hidden: [] as string[] };
    try {
        const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        return {
            widths: { ...base.widths, ...(parsed.widths ?? {}) },
            rowHeight: typeof parsed.rowHeight === 'number' ? parsed.rowHeight : base.rowHeight,
            scale: ['normal', 'compacto', 'mini'].includes(parsed.scale) ? parsed.scale : base.scale,
            hidden: Array.isArray(parsed.hidden) ? parsed.hidden : [],
        };
    } catch {
        return base;
    }
};

const apiError = (e: any): string => {
    const errs = e?.response?.data?.errors;
    if (errs) {
        const first = Object.values(errs)[0] as string[];
        if (first?.[0]) return first[0];
    }
    return e?.response?.data?.message ?? (e?.response ? 'No se pudo completar la acción.' : 'No hay conexión con el servidor.');
};

const money2 = (n: number) =>
    new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const ddmmToIso = (s: string) => {
    const [d, m, y] = s.split('/');
    return y && m && d ? `${y}-${m}-${d}` : '';
};

export default function VentasIndex({ empresa, periodo, clientes: clientesIniciales }: Props) {
    // Mes/año reales (para avisar si estás viendo otro periodo)
    const hoy = new Date();
    const mesActual = String(hoy.getMonth() + 1).padStart(2, '0');
    const anioActual = String(hoy.getFullYear());

    const [scale, setScale] = useState<DensityScale>(() => loadLayout().scale);

    // Periodo que se está viendo (arranca con el que manda el servidor)
    const [mes, setMes] = useState(String(periodo.mes).padStart(2, '0'));
    const [anio, setAnio] = useState(String(periodo.anio));

    // Datos
    const [rows, setRows] = useState<VentaRow[]>([]);
    const [resumen, setResumen] = useState<Resumen>(ZERO);
    const [clientes, setClientes] = useState<ClienteOpt[]>(clientesIniciales);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // Modales
    const [facturaModal, setFacturaModal] = useState<{ venta: VentaEdit | null } | null>(null);
    const [notaModal, setNotaModal] = useState<{ ventaId: number | null } | null>(null);

    // Aviso flotante
    const [toast, setToast] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const showToast = (kind: 'ok' | 'err', msg: string) => {
        setToast({ kind, msg });
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 4000);
    };

    // Layout controlado por el usuario
    const [widths, setWidths] = useState<Record<string, number>>(() => loadLayout().widths);
    const [rowHeight, setRowHeight] = useState<number>(() => loadLayout().rowHeight);
    const [hiddenCols, setHiddenCols] = useState<string[]>(() => loadLayout().hidden);
    const [colMenuOpen, setColMenuOpen] = useState(false);
    const colMenuRef = useRef<HTMLDivElement>(null);

    // Filtros por columna
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<Record<string, string>>({});

    // Selección / eliminación
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Edición en caliente
    const [editing, setEditing] = useState<{ id: string; key: keyof DisplayRow } | null>(null);
    const [draft, setDraft] = useState('');
    const cancelledRef = useRef(false);
    const lastApplied = useRef('');

    // Drag & drop
    const [armedId, setArmedId] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [overId, setOverId] = useState<string | null>(null);

    const cfg = scaleConfig[scale];
    const visibleColumns = COLUMNS.filter(c => !hiddenCols.includes(c.key as string));

    // ============ CARGA DE DATOS ============
    const reload = useCallback(async () => {
        try {
            const params = { mes: Number(mes), anio: Number(anio) };
            const [d, r] = await Promise.all([
                axios.get(API.data, { params }),
                axios.get(API.resumen, { params }),
            ]);
            setRows((d.data.rows as ApiRow[]).map(toRow));
            setResumen({ ...ZERO, ...r.data });
            setLoadError('');
        } catch (e) {
            setLoadError(apiError(e));
        } finally {
            setLoading(false);
        }
    }, [mes, anio]);

    useEffect(() => {
        setLoading(true);
        setSelectedIds(new Set());
        setEditing(null);
        reload();
    }, [reload]);

    // Guardar preferencias de la vista
    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ widths, rowHeight, scale, hidden: hiddenCols }));
        } catch { /* storage no disponible */ }
    }, [widths, rowHeight, scale, hiddenCols]);

    useEffect(() => {
        if (!confirmDelete) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setConfirmDelete(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [confirmDelete]);

    useEffect(() => {
        if (!colMenuOpen) return;
        const onDown = (e: MouseEvent) => {
            if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) setColMenuOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [colMenuOpen]);

    // ============ FORMATO ============
    const formatCurrency = (val: number) => {
        if (!val) return '-';
        return new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
    };

    const cellText = (row: DisplayRow, col: Column): string => {
        const v = row[col.key];
        if (col.kind === 'money') return formatCurrency(Number(v));
        const s = String(v ?? '');
        return s === '' ? '-' : s;
    };

    // N° Op. según la posición actual
    const numbered: DisplayRow[] = useMemo(() => rows.map((r, i) => ({ ...r, opeN: i + 1 })), [rows]);

    const activeFilters = Object.entries(filters).filter(
        ([k, v]) => v.trim() !== '' && visibleColumns.some(c => c.key === k)
    );
    const hasActiveFilters = activeFilters.length > 0;

    const visibleRows = useMemo(() => {
        if (!showFilters || !hasActiveFilters) return numbered;
        return numbered.filter(row =>
            activeFilters.every(([key, term]) => {
                const col = COLUMNS.find(c => c.key === key);
                if (!col) return true;
                return cellText(row, col).toLowerCase().includes(term.trim().toLowerCase());
            })
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [numbered, filters, showFilters, hiddenCols]);

    const canDrag = !(showFilters && hasActiveFilters) && !loading;

    const sumBy = (list: DisplayRow[], key: keyof DisplayRow) =>
        Math.round(list.reduce((acc, r) => acc + Number(r[key] || 0), 0) * 100) / 100;

    const ultimoDia = new Date(Number(anio), Number(mes), 0).getDate();
    const periodoDistinto = mes !== mesActual || anio !== anioActual;

    const totalWidth = DRAG_COL_WIDTH + SELECT_COL_WIDTH + visibleColumns.reduce((acc, c) => acc + (widths[c.key as string] ?? c.width), 0);

    // ============ REDIMENSIONAR COLUMNAS ============
    const startResize = (e: React.PointerEvent, key: string) => {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startW = widths[key];
        const onMove = (ev: PointerEvent) => {
            const next = Math.max(MIN_COL_WIDTH, startW + (ev.clientX - startX));
            setWidths(w => ({ ...w, [key]: next }));
        };
        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    };

    const resetColumn = (key: string) => {
        const col = COLUMNS.find(c => c.key === key);
        if (col) setWidths(w => ({ ...w, [key]: col.width }));
    };

    const resetLayout = () => {
        setWidths(defaultWidths());
        setRowHeight(44);
    };

    const toggleColumn = (key: string) =>
        setHiddenCols(h => (h.includes(key) ? h.filter(k => k !== key) : [...h, key]));

    // ============ SELECCIÓN Y ELIMINACIÓN ============
    const visibleIds = visibleRows.map(r => r.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
    const someSelected = visibleIds.some(id => selectedIds.has(id));

    const toggleRow = (id: string) =>
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const toggleAll = () =>
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (allSelected) visibleIds.forEach(id => next.delete(id));
            else visibleIds.forEach(id => next.add(id));
            return next;
        });

    const selectedRows = rows.filter(r => selectedIds.has(r.id));
    const selectedFacturas = selectedRows.filter(r => r.tipoFila === 'factura');
    const selectedNotas = selectedRows.filter(r => r.tipoFila === 'nota');

    const deleteSelected = async () => {
        setDeleting(true);
        try {
            // Primero las notas: al borrar una factura sus notas se borran en cascada
            await Promise.all(selectedNotas.map(n => axios.delete(API.nota(n.notaId!))));
            if (selectedFacturas.length) {
                await axios.post(API.bulkDelete, { ids: selectedFacturas.map(f => f.ventaId) });
            }
            showToast('ok', `${selectedRows.length} registro${selectedRows.length > 1 ? 's eliminados' : ' eliminado'}`);
        } catch (e) {
            showToast('err', apiError(e));
        } finally {
            setDeleting(false);
            setConfirmDelete(false);
            setSelectedIds(new Set());
            reload();
        }
    };

    // ============ ABRIR MODALES ============
    const openEditar = () => {
        const r = selectedFacturas[0];
        if (!r || r.ventaId == null) return;
        setFacturaModal({
            venta: {
                ventaId: r.ventaId,
                clienteId: r.clienteId,
                fecha: ddmmToIso(r.fecha),
                nFactura: r.nDoc,
                nControl: r.nControl,
                regMaquina: r.regMaquina,
                base16: r.cBaseImponible,
                base8: r.cBase8,
                noGrav: r.cVentasNoGravadas,
                expo: r.ventasExportacion,
                pct: r.pctRet,
            },
        });
    };

    const facturasOpt: FacturaOpt[] = rows
        .filter(r => r.tipoFila === 'factura' && r.ventaId != null)
        .map(r => ({
            ventaId: r.ventaId!,
            label: `${r.nDoc} · ${r.nombre} · ${r.fecha}`,
            iva: r2(r.cIvaDebito + r.cIva8),
        }));

    // ============ EDICIÓN EN CALIENTE ============
    const parseMoney = (txt: string): number | null => {
        const t = txt.trim().replace(/\s/g, '');
        if (t === '') return 0;
        const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
        const n = Number(norm);
        return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
    };

    const validate = (col: Column, txt: string): string | number | null => {
        if (col.kind === 'money') return parseMoney(txt);
        const t = txt.trim();
        if (col.key === 'fecha' && !/^\d{2}\/\d{2}\/\d{4}$/.test(t)) return null;   // dd/mm/aaaa
        if (col.key === 'nDoc' && t === '') return null;
        return t;
    };

    const canEdit = (row: DisplayRow, col: Column) => row.tipoFila === 'factura' && EDITABLE_KEYS.includes(col.key);

    const startEdit = (row: DisplayRow, col: Column) => {
        if (!canEdit(row, col)) return;
        cancelledRef.current = false;
        lastApplied.current = '';
        const v = row[col.key];
        setEditing({ id: row.id, key: col.key });
        setDraft(col.kind === 'money' ? (Number(v) ? String(v).replace('.', ',') : '') : String(v ?? ''));
    };

    const saveInline = async (row: VentaRow, key: keyof VentaRow, value: string | number) => {
        if (row.tipoFila !== 'factura' || row.ventaId == null) return;
        const next = { ...row, [key]: value } as VentaRow;
        const b16 = next.cBaseImponible;
        const b8 = next.cBase8;
        const payload = {
            cliente_id: next.clienteId,
            periodo_mes: Number(mes),
            periodo_anio: Number(anio),
            fecha: ddmmToIso(next.fecha),
            n_factura: next.nDoc,
            n_control: next.nControl || null,
            reg_maquina: next.regMaquina || null,
            ventas_con_iva: r2(b16 + r2(b16 * 0.16) + b8 + r2(b8 * 0.08)),
            ventas_no_gravadas: next.cVentasNoGravadas,
            base_16: b16,
            base_8: b8,
            ventas_exportacion: next.ventasExportacion,
            porcentaje_retencion: next.pctRet,
        };
        try {
            await axios.put(API.venta(row.ventaId), payload);
            showToast('ok', 'Cambio guardado');
        } catch (e) {
            showToast('err', apiError(e));
        } finally {
            reload();   // trae los montos recalculados por el servidor (o revierte si falló)
        }
    };

    const applyEdit = (id: string, col: Column): boolean => {
        const value = validate(col, draft);
        if (value === null) return false;
        const sig = `${id}|${String(col.key)}|${value}`;
        if (lastApplied.current === sig) return true;       // evita guardar dos veces (Enter + blur)
        lastApplied.current = sig;
        const row = rows.find(r => r.id === id);
        if (!row || row[col.key as keyof VentaRow] === value) return true;
        setRows(prev => prev.map(r => (r.id === id ? ({ ...r, [col.key]: value } as VentaRow) : r)));
        saveInline(row, col.key as keyof VentaRow, value);
        return true;
    };

    // Siguiente (o anterior) celda editable, para navegar con Tab
    const moveFrom = (id: string, key: keyof DisplayRow, dir: 1 | -1) => {
        let r = visibleRows.findIndex(x => x.id === id);
        let c = visibleColumns.findIndex(x => x.key === key) + dir;
        while (true) {
            if (c >= visibleColumns.length) { r += 1; c = 0; }
            else if (c < 0) { r -= 1; c = visibleColumns.length - 1; }
            if (r < 0 || r >= visibleRows.length) return null;
            if (canEdit(visibleRows[r], visibleColumns[c])) return { row: visibleRows[r], col: visibleColumns[c] };
            c += dir;
        }
    };

    // ============ DRAG & DROP DE FILAS ============
    const handleDrop = (targetId: string) => {
        if (draggingId === null || draggingId === targetId) return;
        const from = rows.findIndex(r => r.id === draggingId);
        const to = rows.findIndex(r => r.id === targetId);
        if (from < 0 || to < 0) return;
        const next = [...rows];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        setRows(next);
        axios.post(API.reorder, { items: next.map(r => ({ id: r.id })) }).catch(() => {
            showToast('err', 'No se pudo guardar el nuevo orden');
            reload();
        });
    };

    const endDrag = () => {
        setArmedId(null);
        setDraggingId(null);
        setOverId(null);
    };

    // ============ RESUMEN (viene del servidor) ============
    const R = resumen;
    const totalBase = r2(R.ventas_no_gravadas + R.ventas_exportacion + R.base_16 + R.base_8);
    const ajusteBase = r2(R.notas_debito_base - R.notas_credito_base);
    const lineasResumen: { label: string; base: number; deb: number; muted?: boolean }[] = [
        { label: 'Ventas internas no gravadas', base: R.ventas_no_gravadas, deb: 0 },
        { label: 'Ventas de exportación', base: R.ventas_exportacion, deb: 0 },
        { label: 'Ventas internas gravadas alicuota general', base: R.base_16, deb: R.iva_16 },
        { label: 'Ventas internas alicuota general más adicional', base: 0, deb: 0, muted: true },
        { label: 'Ventas internas gravadas por alicuota reducida', base: R.base_8, deb: R.iva_8 },
        { label: 'Menos: ventas a entes públicos no cobradas', base: 0, deb: 0, muted: true },
        { label: 'Más: ventas a entes públicos cobradas de per. ant.', base: 0, deb: 0, muted: true },
    ];

    return (
        <AppLayout>
            <div className="w-full max-w-full min-w-0 overflow-x-hidden bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-6 shadow-sm flex flex-col gap-6">

                {/* ================= ENCABEZADO ================= */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Razón Social</span>
                        <h1 className="text-lg font-bold text-slate-100 uppercase leading-snug">{empresa.razon_social}</h1>
                        <span className="text-xs text-slate-400">RIF: {empresa.rif}</span>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
                            <span className="font-bold text-indigo-400 uppercase tracking-widest text-sm">Libro de Ventas</span>
                            <span className="text-base font-semibold text-slate-100">
                                Periodo: Del 01-{mes}-{anio} al {ultimoDia}-{mes}-{anio}
                            </span>
                            {periodoDistinto ? (
                                <span className="inline-flex items-center gap-2 text-xs font-medium text-amber-300 bg-amber-950/40 border border-amber-700/50 rounded-md pl-2 pr-1 py-1">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Estás viendo {MESES[Number(mes) - 1]} {anio} · Mes actual: {MESES[Number(mesActual) - 1]} {anioActual}
                                    <button
                                        onClick={() => { setMes(mesActual); setAnio(anioActual); }}
                                        className="px-2 py-0.5 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-100 transition-colors"
                                    >
                                        Ir al mes actual
                                    </button>
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 bg-emerald-950/40 border border-emerald-700/50 rounded-md px-2 py-1">
                                    <Check className="w-3.5 h-3.5" />
                                    Mes actual
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col items-stretch lg:items-end gap-3">
                        <div className="flex flex-wrap gap-2 lg:justify-end">
                            <button
                                onClick={() => setNotaModal({ ventaId: selectedFacturas.length === 1 ? selectedFacturas[0].ventaId : null })}
                                className="inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                Nueva nota
                            </button>
                            <button
                                onClick={() => setFacturaModal({ venta: null })}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                Nuevo registro
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2 lg:justify-end">
                            <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-1.5">
                                <div className="text-[10px] text-slate-500">Ventas con IVA</div>
                                <div className="text-sm font-semibold text-slate-100 tabular-nums">{money2(R.ventas_con_iva)}</div>
                            </div>
                            <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-1.5">
                                <div className="text-[10px] text-slate-500">Débito fiscal</div>
                                <div className="text-sm font-semibold text-indigo-300 tabular-nums">{money2(R.total_debito_fiscal)}</div>
                            </div>
                            <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-1.5">
                                <div className="text-[10px] text-slate-500">Registros</div>
                                <div className="text-sm font-semibold text-slate-100 tabular-nums">{rows.length}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ================= HERRAMIENTAS DE LA TABLA ================= */}
                <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4 -mb-2">
                    {/* Selección: aparece al marcar filas */}
                    {selectedIds.size > 0 && (
                        <div className="flex items-center gap-2 bg-red-950/40 border border-red-800/60 rounded-lg pl-3 pr-1 py-1">
                            <span className="text-xs text-red-200">
                                {selectedIds.size} seleccionado{selectedIds.size > 1 ? 's' : ''}
                            </span>
                            {selectedIds.size === 1 && selectedFacturas.length === 1 && (
                                <button
                                    onClick={openEditar}
                                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-700 hover:bg-slate-600 text-slate-100 transition-colors"
                                    title="Editar toda la factura (cliente, periodo, retención…)"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                    Editar
                                </button>
                            )}
                            <button
                                onClick={() => setConfirmDelete(true)}
                                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-red-600 hover:bg-red-500 text-white transition-colors"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Eliminar
                            </button>
                            <button
                                onClick={() => setSelectedIds(new Set())}
                                className="p-1 text-red-300 hover:text-white transition-colors"
                                title="Quitar selección"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}

                    {/* Selector de Periodo */}
                    <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                        <Calendar className="w-4 h-4 text-slate-400 ml-2" />
                        <select
                            value={mes}
                            onChange={e => setMes(e.target.value)}
                            className="bg-transparent text-xs text-slate-200 border-none focus:ring-0 cursor-pointer py-1 pl-2 pr-6"
                        >
                            {MESES.map((m, i) => (
                                <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>
                            ))}
                        </select>
                        <select
                            value={anio}
                            onChange={e => setAnio(e.target.value)}
                            className="bg-transparent text-xs text-slate-200 border-none focus:ring-0 cursor-pointer py-1 pl-2 pr-6 border-l border-slate-700"
                        >
                            {ANIOS.map(y => (
                                <option key={y} value={String(y)}>{y}</option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={() => setShowFilters(f => !f)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            showFilters
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                        <Filter className="w-3.5 h-3.5" />
                        Filtros
                    </button>

                    {showFilters && hasActiveFilters && (
                        <button
                            onClick={() => setFilters({})}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors"
                        >
                            <FilterX className="w-3.5 h-3.5" />
                            Limpiar
                        </button>
                    )}

                    <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5">
                        <span className="text-xs text-slate-400">Alto de fila</span>
                        <input
                            type="range"
                            min={24}
                            max={120}
                            step={2}
                            value={rowHeight}
                            onChange={e => setRowHeight(Number(e.target.value))}
                            className="w-28 accent-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs text-slate-300 tabular-nums w-10 text-right">{rowHeight}px</span>
                    </div>

                    <button
                        onClick={resetLayout}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors"
                        title="Restablecer anchos de columna y alto de fila"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restablecer tamaños
                    </button>

                    {/* Mostrar / ocultar columnas */}
                    <div className="relative" ref={colMenuRef}>
                        <button
                            onClick={() => setColMenuOpen(o => !o)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                                colMenuOpen || hiddenCols.length > 0
                                    ? 'bg-slate-700 border-slate-600 text-slate-100'
                                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                            }`}
                        >
                            <Eye className="w-3.5 h-3.5" />
                            Columnas{hiddenCols.length > 0 && ` (${hiddenCols.length} ocultas)`}
                        </button>
                        {colMenuOpen && (
                            <div className="absolute left-0 top-full mt-2 z-40 w-56 max-h-80 overflow-auto bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-2">
                                <button
                                    onClick={() => setHiddenCols([])}
                                    className="w-full text-left px-2 py-1.5 mb-1 text-xs text-indigo-300 hover:bg-slate-800 rounded-md transition-colors"
                                >
                                    Mostrar todas
                                </button>
                                {COLUMNS.map(col => (
                                    <label
                                        key={col.key as string}
                                        className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-300 hover:bg-slate-800 rounded-md cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={!hiddenCols.includes(col.key as string)}
                                            onChange={() => toggleColumn(col.key as string)}
                                            className="w-3.5 h-3.5 accent-indigo-500"
                                        />
                                        {col.plain}
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Selector de Escala */}
                    <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
                        <button
                            onClick={() => setScale('normal')}
                            className={`px-2 py-1 text-xs font-medium rounded-md transition-colors ${scale === 'normal' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                            title="Tamaño Normal"
                        >
                            <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setScale('compacto')}
                            className={`px-2 py-1 text-xs font-medium rounded-md transition-colors ${scale === 'compacto' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                            title="Tamaño Compacto"
                        >
                            <Settings2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setScale('mini')}
                            className={`px-2 py-1 text-xs font-medium rounded-md transition-colors ${scale === 'mini' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                            title="Tamaño Mini"
                        >
                            <Minimize2 className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {/* Imprimir / Exportar */}
                    <button className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors border border-slate-700" title="Imprimir">
                        <Printer className="w-4 h-4" />
                    </button>
                    <button className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors border border-slate-700" title="Exportar">
                        <Download className="w-4 h-4" />
                    </button>

                    <span className="text-xs text-slate-500 ml-auto">
                        {visibleRows.length} de {rows.length} registros
                        {!canDrag && !loading && ' · arrastre desactivado mientras hay filtros'}
                        {' · doble clic en una celda de factura para editar'}
                    </span>
                </div>

                {/* ================= TABLA PRINCIPAL ================= */}
                <div className="w-full max-w-full overflow-auto max-h-[65vh] border border-slate-700 rounded-lg bg-slate-900">
                    <table className="border-collapse" style={{ width: totalWidth, tableLayout: 'fixed' }}>
                        <colgroup>
                            <col style={{ width: SELECT_COL_WIDTH }} />
                            <col style={{ width: DRAG_COL_WIDTH }} />
                            {visibleColumns.map(c => (
                                <col key={c.key as string} style={{ width: widths[c.key as string] }} />
                            ))}
                        </colgroup>

                        <thead className="sticky top-0 z-20 bg-slate-800 text-slate-300">
                            <tr className={`${cfg.textXs} font-semibold text-slate-300`}>
                                <th className="border-r border-b border-slate-700 text-center align-middle">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        ref={el => { if (el) el.indeterminate = someSelected && !allSelected; }}
                                        onChange={toggleAll}
                                        title="Seleccionar todo lo visible"
                                        className="w-3.5 h-3.5 accent-indigo-500 cursor-pointer align-middle"
                                    />
                                </th>
                                <th className="border-r border-b border-slate-700" />
                                {visibleColumns.map(col => (
                                    <th
                                        key={col.key as string}
                                        title={col.plain}
                                        className={`relative ${col.key === 'opeN' ? 'px-0.5' : cfg.padX} py-2 border-r border-b border-slate-700 text-center align-middle leading-tight font-bold select-none last:border-r-0 ${col.accent ? 'text-indigo-400' : ''}`}
                                    >
                                        <div className="overflow-hidden [overflow-wrap:anywhere]">{col.label}</div>
                                        <div
                                            onPointerDown={e => startResize(e, col.key as string)}
                                            onDoubleClick={() => resetColumn(col.key as string)}
                                            title="Arrastra para cambiar el ancho · doble clic para restablecer"
                                            className="absolute top-0 -right-[3px] z-10 h-full w-[7px] cursor-col-resize touch-none group"
                                        >
                                            <div className="mx-auto h-full w-[2px] bg-transparent group-hover:bg-indigo-500 group-active:bg-indigo-400 transition-colors" />
                                        </div>
                                    </th>
                                ))}
                            </tr>

                            {showFilters && (
                                <tr className="bg-slate-900">
                                    <th className="border-r border-b border-slate-700" />
                                    <th className="border-r border-b border-slate-700" />
                                    {visibleColumns.map(col => (
                                        <th
                                            key={`f-${col.key as string}`}
                                            className="p-1 border-r border-b border-slate-700 last:border-r-0 font-normal"
                                        >
                                            <input
                                                type="text"
                                                value={filters[col.key as string] ?? ''}
                                                onChange={e => setFilters(f => ({ ...f, [col.key as string]: e.target.value }))}
                                                placeholder={col.plain}
                                                className={`w-full min-w-0 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 ${cfg.textXs} text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500`}
                                            />
                                        </th>
                                    ))}
                                </tr>
                            )}
                        </thead>

                        <tbody className={`${cfg.text} text-slate-300 tabular-nums`}>
                            {visibleRows.map(row => {
                                const isOver = overId === row.id && draggingId !== null && draggingId !== row.id;
                                const isDragging = draggingId === row.id;
                                return (
                                    <tr
                                        key={row.id}
                                        draggable={canDrag && armedId === row.id}
                                        onDragStart={e => {
                                            setDraggingId(row.id);
                                            e.dataTransfer.effectAllowed = 'move';
                                            e.dataTransfer.setData('text/plain', row.id);
                                        }}
                                        onDragOver={e => {
                                            if (draggingId === null) return;
                                            e.preventDefault();
                                            e.dataTransfer.dropEffect = 'move';
                                            if (overId !== row.id) setOverId(row.id);
                                        }}
                                        onDrop={e => {
                                            e.preventDefault();
                                            handleDrop(row.id);
                                            endDrag();
                                        }}
                                        onDragEnd={endDrag}
                                        style={{ height: rowHeight }}
                                        className={`border-b border-slate-800/60 transition-colors hover:bg-slate-800/30 ${
                                            row.tipoFila === 'nota' ? 'bg-amber-950/10' : ''
                                        } ${selectedIds.has(row.id) ? 'bg-indigo-950/30' : ''} ${isDragging ? 'opacity-40' : ''} ${
                                            isOver ? 'bg-indigo-950/40 shadow-[inset_0_2px_0_0_rgb(99,102,241)]' : ''
                                        }`}
                                    >
                                        <td className="border-r border-slate-800 text-center align-middle p-0">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(row.id)}
                                                onChange={() => toggleRow(row.id)}
                                                className="w-3.5 h-3.5 accent-indigo-500 cursor-pointer align-middle"
                                            />
                                        </td>

                                        <td
                                            className="border-r border-slate-800 text-center align-middle p-0"
                                            onMouseDown={() => canDrag && setArmedId(row.id)}
                                            onMouseUp={() => setArmedId(null)}
                                        >
                                            <GripVertical
                                                className={`w-4 h-4 mx-auto ${
                                                    canDrag ? 'text-slate-500 hover:text-indigo-400 cursor-grab active:cursor-grabbing' : 'text-slate-700 cursor-not-allowed'
                                                }`}
                                            />
                                        </td>

                                        {visibleColumns.map(col => {
                                            const isName = col.key === 'nombre';
                                            const isEditing = editing?.id === row.id && editing.key === col.key;
                                            return (
                                                <td
                                                    key={col.key as string}
                                                    title={cellText(row, col)}
                                                    onDoubleClick={() => startEdit(row, col)}
                                                    className={`${col.key === 'opeN' ? 'px-0.5' : cfg.padX} ${cfg.padY} border-r border-slate-800 align-middle overflow-hidden last:border-r-0 ${alignClass[col.align]} ${
                                                        col.kind === 'mono' ? 'font-mono' : ''
                                                    } ${isName ? 'whitespace-normal break-words leading-tight' : 'whitespace-nowrap text-ellipsis'} ${
                                                        col.key === 'opeN' ? 'font-bold text-slate-500' : ''
                                                    } ${col.accent ? 'font-medium text-indigo-300 bg-slate-800/20' : ''} ${
                                                        row.tipoFila === 'nota' && col.key === 'tipoTransac' ? 'font-semibold text-amber-300' : ''
                                                    }`}
                                                >
                                                    {isEditing ? (
                                                        <input
                                                            autoFocus
                                                            value={draft}
                                                            onChange={e => setDraft(e.target.value)}
                                                            onFocus={e => e.target.select()}
                                                            onKeyDown={e => {
                                                                if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    if (applyEdit(row.id, col)) setEditing(null);
                                                                } else if (e.key === 'Escape') {
                                                                    cancelledRef.current = true;
                                                                    setEditing(null);
                                                                } else if (e.key === 'Tab') {
                                                                    e.preventDefault();
                                                                    if (!applyEdit(row.id, col)) return;
                                                                    const next = moveFrom(row.id, col.key, e.shiftKey ? -1 : 1);
                                                                    if (next) startEdit(next.row, next.col);
                                                                    else setEditing(null);
                                                                }
                                                            }}
                                                            onBlur={() => {
                                                                if (cancelledRef.current) { cancelledRef.current = false; return; }
                                                                applyEdit(row.id, col);
                                                                setEditing(cur => (cur && cur.id === row.id && cur.key === col.key ? null : cur));
                                                            }}
                                                            placeholder={col.kind === 'money' ? '0,00' : col.key === 'fecha' ? 'dd/mm/aaaa' : ''}
                                                            className={`w-full min-w-0 bg-slate-950 border rounded px-1 py-0.5 outline-none ${alignClass[col.align]} ${
                                                                validate(col, draft) === null ? 'border-red-500' : 'border-indigo-500'
                                                            } ${col.kind === 'mono' ? 'font-mono' : ''}`}
                                                        />
                                                    ) : (
                                                        cellText(row, col)
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}

                            {loading && (
                                <tr>
                                    <td colSpan={visibleColumns.length + 2} className="py-10 text-center text-slate-500 text-xs">
                                        <Loader2 className="w-4 h-4 animate-spin inline-block mr-2 align-middle" />
                                        Cargando registros…
                                    </td>
                                </tr>
                            )}

                            {!loading && loadError && (
                                <tr>
                                    <td colSpan={visibleColumns.length + 2} className="py-10 text-center text-xs text-red-400">
                                        {loadError}{' '}
                                        <button onClick={() => { setLoading(true); reload(); }} className="underline text-red-300 hover:text-white">
                                            Reintentar
                                        </button>
                                    </td>
                                </tr>
                            )}

                            {!loading && !loadError && rows.length === 0 && (
                                <tr>
                                    <td colSpan={visibleColumns.length + 2} className="py-10 text-center text-slate-500 text-xs">
                                        No hay registros en {MESES[Number(mes) - 1]} {anio}. Pulsa «Nuevo registro» para empezar.
                                    </td>
                                </tr>
                            )}

                            {!loading && !loadError && rows.length > 0 && visibleRows.length === 0 && (
                                <tr>
                                    <td colSpan={visibleColumns.length + 2} className="py-8 text-center text-slate-500 text-xs">
                                        Ningún registro coincide con los filtros.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                        {/* Totales de lo que se ve en pantalla (las notas de crédito restan) */}
                        <tfoot className="sticky bottom-0 z-10">
                            <tr className={`bg-slate-800 border-t border-slate-600 font-bold ${cfg.text} tabular-nums text-slate-100`}>
                                <td colSpan={visibleColumns.filter(c => c.kind !== 'money').length + 2} className={`${cfg.padX} py-2 text-right text-slate-300`}>
                                    Totales{showFilters && hasActiveFilters ? ' (filtrados)' : ''}
                                </td>
                                {visibleColumns.filter(c => c.kind === 'money').map(col => {
                                    const total = formatCurrency(sumBy(visibleRows, col.key));
                                    return (
                                        <td
                                            key={`t-${col.key as string}`}
                                            title={total}
                                            className={`${cfg.padX} py-2 border-l border-slate-700 text-right overflow-hidden whitespace-nowrap text-ellipsis ${col.accent ? 'text-indigo-300' : ''}`}
                                        >
                                            {total}
                                        </td>
                                    );
                                })}
                            </tr>
                        </tfoot>
                    </table>
                </div>

                {/* ================= RESUMEN LIBRO DE VENTAS ================= */}
                <div className="w-full md:w-2/3 lg:w-1/2 border border-slate-700 rounded-lg overflow-hidden bg-slate-900">
                    <div className="bg-slate-800/80 px-4 py-2 border-b border-slate-700">
                        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Resumen Libro de Ventas</h3>
                    </div>
                    <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                            <tr className={`bg-slate-800/30 text-slate-400 ${cfg.textXs} uppercase tracking-wider`}>
                                <th className={`${cfg.padX} py-2 border-r border-b border-slate-700 w-1/2`}>Concepto</th>
                                <th className={`${cfg.padX} py-2 border-r border-b border-slate-700 text-right w-1/4`}>Base Imponible</th>
                                <th className={`${cfg.padX} py-2 border-b border-slate-700 text-right w-1/4`}>Débito Fiscal</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y divide-slate-800/50 ${cfg.text} text-slate-300 tabular-nums`}>
                            {lineasResumen.map(l => (
                                <tr key={l.label} className={`hover:bg-slate-800/30 ${l.muted ? 'text-slate-500 italic' : ''}`}>
                                    <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>{l.label}</td>
                                    <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right ${!l.muted && l.base ? 'font-medium text-slate-200' : ''}`}>{money2(l.base)}</td>
                                    <td className={`${cfg.padX} py-1.5 text-right ${!l.muted && l.deb ? 'font-medium text-indigo-300' : ''}`}>{money2(l.deb)}</td>
                                </tr>
                            ))}
                            <tr className="bg-slate-800/40 hover:bg-slate-800/60 font-bold">
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-slate-100`}>Total Ventas y Débitos Fiscales</td>
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-right text-slate-100`}>{money2(totalBase)}</td>
                                <td className={`${cfg.padX} py-2 text-right text-indigo-400`}>{money2(R.debito_fiscal_base)}</td>
                            </tr>

                            <tr>
                                <td colSpan={3} className={`${cfg.padX} py-2 bg-slate-800/20 font-semibold text-slate-300 border-b border-slate-800 text-[0.9em]`}>
                                    Ajustes a los Débitos Fiscales (notas del periodo):
                                </td>
                            </tr>
                            <tr className="hover:bg-slate-800/30 text-slate-400">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Notas de Débito</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>{money2(R.notas_debito_base)}</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>{money2(R.notas_debito_iva)}</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30 text-slate-400">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Notas de Crédito</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>({money2(R.notas_credito_base)})</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>({money2(R.notas_credito_iva)})</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-slate-300`}>Total ajustes Débitos Fiscales:</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>{money2(ajusteBase)}</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>{money2(R.debito_fiscal_ajustes)}</td>
                            </tr>
                            <tr className="bg-slate-800/60 hover:bg-slate-800/80 font-bold">
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-slate-100`}>Total Débitos Fiscales</td>
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-right text-slate-100`}>{money2(r2(totalBase + ajusteBase))}</td>
                                <td className={`${cfg.padX} py-2 text-right text-indigo-400`}>{money2(R.total_debito_fiscal)}</td>
                            </tr>
                            <tr className="bg-slate-950 hover:bg-slate-900 font-bold">
                                <td className={`${cfg.padX} py-2 border-r border-slate-800 text-indigo-300`}>Total retenciones del período</td>
                                <td className={`${cfg.padX} py-2 border-r border-slate-800 text-right text-slate-500`}>-</td>
                                <td className={`${cfg.padX} py-2 text-right text-indigo-300`}>{money2(R.iva_retenido)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ================= MODALES ================= */}
            {facturaModal && (
                <ModalLibroVentas
                    mes={mes}
                    anio={anio}
                    clientes={clientes}
                    venta={facturaModal.venta}
                    onClose={() => setFacturaModal(null)}
                    onSaved={msg => { showToast('ok', msg); setSelectedIds(new Set()); reload(); }}
                    onClienteCreated={c =>
                        setClientes(prev => [...prev, c].sort((a, b) => a.razon_social.localeCompare(b.razon_social)))
                    }
                />
            )}

            {notaModal && (
                <ModalNotaAjuste
                    mes={mes}
                    anio={anio}
                    facturas={facturasOpt}
                    ventaIdInicial={notaModal.ventaId}
                    onClose={() => setNotaModal(null)}
                    onSaved={msg => { showToast('ok', msg); setSelectedIds(new Set()); reload(); }}
                />
            )}

            {confirmDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => !deleting && setConfirmDelete(false)}>
                    <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl" onClick={e => e.stopPropagation()}>
                        <h2 className="text-base font-semibold text-slate-100 mb-2">
                            ¿Eliminar {selectedIds.size} registro{selectedIds.size > 1 ? 's' : ''}?
                        </h2>
                        <p className="text-sm text-slate-400 mb-5">
                            Los N° Op. se renumeran.
                            {selectedFacturas.length > 0 && ' Al eliminar una factura también se eliminan sus notas de débito y crédito.'}
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setConfirmDelete(false)}
                                disabled={deleting}
                                className="px-3 py-1.5 text-xs font-medium rounded-lg border bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={deleteSelected}
                                disabled={deleting}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors disabled:opacity-60"
                            >
                                {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div
                    className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm shadow-lg ${
                        toast.kind === 'ok'
                            ? 'bg-emerald-950 border-emerald-700 text-emerald-200'
                            : 'bg-red-950 border-red-700 text-red-200'
                    }`}
                >
                    {toast.kind === 'ok' ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    {toast.msg}
                </div>
            )}
        </AppLayout>
    );
}