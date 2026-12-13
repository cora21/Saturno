import React, { useState, useMemo, useRef, useEffect } from 'react';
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
    AlertTriangle,
    X,
    Eye,
    Trash2,
    Check,
} from 'lucide-react';

// ============ TIPOS ============
type DensityScale = 'normal' | 'compacto' | 'mini';

interface VentaRow {
    id: number;               // id estable (para drag & drop). El N° Op. se calcula por posición
    fecha: string;
    rif: string;
    nombre: string;
    nDoc: string;
    nControl: string;
    regMaquina: string;
    notaDebito: string;       // N° Nota de Débito
    notaCredito: string;      // N° Nota de Crédito
    tipoTransac: string;      // Tipo de Transacción
    nFactAfectada: string;

    cVentasConIva: number;
    cVentasNoGravadas: number;
    cBaseImponible: number;   // Base 16%
    cIvaDebito: number;       // IVA 16%
    cBase8: number;
    cIva8: number;
    ventasExportacion: number;
    ivaRetenido: number;
}

type DisplayRow = VentaRow & { opeN: number };

interface Column {
    key: keyof DisplayRow;
    label: React.ReactNode;
    plain: string;                      // nombre simple (placeholder del filtro)
    width: number;                      // ancho inicial en px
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

const DRAG_COL_WIDTH = 28;   // columna del "agarradero" de arrastre
const MIN_COL_WIDTH = 28;
const SELECT_COL_WIDTH = 30;  // columna de checkboxes
const STORAGE_KEY = 'libroVentas.layout.v1';
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ANIOS = [2023, 2024, 2025, 2026, 2027, 2028, 2029];

const defaultWidths = (): Record<string, number> =>
    Object.fromEntries(COLUMNS.map(c => [c.key as string, c.width]));

// ============ MOCK DATA (luego vendrá del modal) ============
const mockData: VentaRow[] = [
    {
        id: 1, fecha: '01/02/2025', rif: 'J-12345678-7', nombre: 'SERVICIOS INTEGRALES GLOBAL, C.A.',
        nDoc: '000136', nControl: '00-1232', regMaquina: 'Z-987654', notaDebito: '', notaCredito: '', tipoTransac: '', nFactAfectada: '',
        cVentasConIva: 133400000.00, cVentasNoGravadas: 0, cBaseImponible: 115000000.00, cIvaDebito: 18400000.00,
        cBase8: 0, cIva8: 0, ventasExportacion: 0, ivaRetenido: 0
    },
    {
        id: 2, fecha: '03/02/2025', rif: 'J-12345678-8', nombre: 'SERVICIOS INTEGRALES GLOBAL, C.A.',
        nDoc: '000137', nControl: '00-1233', regMaquina: 'Z-987654', notaDebito: '', notaCredito: '', tipoTransac: '', nFactAfectada: '',
        cVentasConIva: 580.00, cVentasNoGravadas: 0, cBaseImponible: 500.00, cIvaDebito: 80.00,
        cBase8: 0, cIva8: 0, ventasExportacion: 0, ivaRetenido: 0
    },
    {
        id: 3, fecha: '04/02/2025', rif: 'J-12345678-9', nombre: 'SERVICIOS INTEGRALES GLOBAL, C.A.',
        nDoc: '000138', nControl: '00-1234', regMaquina: 'Z-987654', notaDebito: '', notaCredito: '', tipoTransac: '', nFactAfectada: '',
        cVentasConIva: 900.00, cVentasNoGravadas: 0, cBaseImponible: 775.86, cIvaDebito: 124.14,
        cBase8: 0, cIva8: 0, ventasExportacion: 0, ivaRetenido: 0
    },
    {
        id: 4, fecha: '05/02/2025', rif: 'J-98765432-1', nombre: 'SERVICIOS INTEGRALES GLOBAL, C.A.',
        nDoc: '000139', nControl: '00-1235', regMaquina: 'Z-987654', notaDebito: '', notaCredito: '', tipoTransac: '', nFactAfectada: '000123',
        cVentasConIva: 0, cVentasNoGravadas: 0, cBaseImponible: 0, cIvaDebito: 0,
        cBase8: 100.00, cIva8: 8.00, ventasExportacion: 0, ivaRetenido: 0
    },
    {
        id: 5, fecha: '06/02/2025', rif: 'J-98765432-2', nombre: 'SERVICIOS INTEGRALES GLOBAL, C.A.',
        nDoc: '000140', nControl: '00-1236', regMaquina: 'Z-987654', notaDebito: '', notaCredito: '', tipoTransac: '', nFactAfectada: '',
        cVentasConIva: 900.00, cVentasNoGravadas: 0, cBaseImponible: 775.86, cIvaDebito: 124.14,
        cBase8: 0, cIva8: 0, ventasExportacion: 0, ivaRetenido: 0
    }
];

// ============ CONFIGURACIÓN DE ESCALAS (tipografía y padding) ============
const scaleConfig = {
    normal:  { text: 'text-[11px]', textXs: 'text-[10px]', padX: 'px-2',   padY: 'py-2' },
    compacto: { text: 'text-[10px]', textXs: 'text-[9px]',  padX: 'px-1.5', padY: 'py-1.5' },
    mini:    { text: 'text-[9px]',  textXs: 'text-[8px]',  padX: 'px-1',   padY: 'py-1' },
};

const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' };

// ============ PERSISTENCIA (anchos y alto de fila) ============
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

export default function VentasIndex() {
    // Mes/año reales (para avisar si estás viendo otro periodo)
    const hoy = new Date();
    const mesActual = String(hoy.getMonth() + 1).padStart(2, '0');
    const anioActual = String(hoy.getFullYear());

    const [scale, setScale] = useState<DensityScale>(() => loadLayout().scale);

    // Periodo (por defecto el mes actual)
    const [mes, setMes] = useState(mesActual);
    const [anio, setAnio] = useState(anioActual);

    // Modal de nuevo registro (por ahora solo de muestra)
    const [modalOpen, setModalOpen] = useState(false);

    // Columnas ocultas
    const [hiddenCols, setHiddenCols] = useState<string[]>(() => loadLayout().hidden);
    const [colMenuOpen, setColMenuOpen] = useState(false);
    const colMenuRef = useRef<HTMLDivElement>(null);

    // Selección / eliminación
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [confirmDelete, setConfirmDelete] = useState(false);

    // Edición en caliente (doble clic en una celda)
    const [editing, setEditing] = useState<{ id: number; key: keyof DisplayRow } | null>(null);
    const [draft, setDraft] = useState('');
    const cancelledRef = useRef(false);

    // Datos de la tabla
    const [rows, setRows] = useState<VentaRow[]>(mockData);

    // Layout controlado por el usuario
    const [widths, setWidths] = useState<Record<string, number>>(() => loadLayout().widths);
    const [rowHeight, setRowHeight] = useState<number>(() => loadLayout().rowHeight);

    // Filtros por columna
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<Record<string, string>>({});

    // Drag & drop de filas
    const [armedId, setArmedId] = useState<number | null>(null);   // fila "agarrada" por el handle
    const [draggingId, setDraggingId] = useState<number | null>(null);
    const [overId, setOverId] = useState<number | null>(null);

    const cfg = scaleConfig[scale];
    const visibleColumns = COLUMNS.filter(c => !hiddenCols.includes(c.key as string));

    // Guardar layout cuando cambie
    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ widths, rowHeight, scale, hidden: hiddenCols }));
        } catch { /* storage no disponible */ }
    }, [widths, rowHeight, scale, hiddenCols]);

    // Esc cierra los modales
    useEffect(() => {
        if (!modalOpen && !confirmDelete) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setModalOpen(false);
                setConfirmDelete(false);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [modalOpen, confirmDelete]);

    // Clic fuera cierra el menú de columnas
    useEffect(() => {
        if (!colMenuOpen) return;
        const onDown = (e: MouseEvent) => {
            if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) setColMenuOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [colMenuOpen]);

    // Formateador de moneda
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

    // N° Op. según la posición actual (así al arrastrar se renumera)
    const numbered: DisplayRow[] = useMemo(
        () => rows.map((r, i) => ({ ...r, opeN: i + 1 })),
        [rows]
    );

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

    // El reordenamiento solo tiene sentido sin filtros activos
    const canDrag = !(showFilters && hasActiveFilters);

    // Suma con redondeo a 2 decimales
    const sumBy = (list: DisplayRow[], key: keyof DisplayRow) =>
        Math.round(list.reduce((acc, r) => acc + Number(r[key] || 0), 0) * 100) / 100;

    const totalVentas = sumBy(numbered, 'cVentasConIva');
    const totalDebito = Math.round((sumBy(numbered, 'cIvaDebito') + sumBy(numbered, 'cIva8')) * 100) / 100;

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

    // ============ SELECCIÓN Y ELIMINACIÓN ============
    const visibleIds = visibleRows.map(r => r.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
    const someSelected = visibleIds.some(id => selectedIds.has(id));

    const toggleRow = (id: number) =>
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

    const deleteSelected = () => {
        setRows(prev => prev.filter(r => !selectedIds.has(r.id)));
        setSelectedIds(new Set());
        setConfirmDelete(false);
    };

    // ============ COLUMNAS VISIBLES ============
    const toggleColumn = (key: string) =>
        setHiddenCols(h => (h.includes(key) ? h.filter(k => k !== key) : [...h, key]));

    // ============ EDICIÓN EN CALIENTE ============
    // Acepta "1.234,56" o "1234.56". Devuelve null si no es válido.
    const parseMoney = (txt: string): number | null => {
        const t = txt.trim().replace(/\s/g, '');
        if (t === '') return 0;
        const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
        const n = Number(norm);
        return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
    };

    const validate = (col: Column, txt: string): string | number | null => {
        if (col.kind === 'money') return parseMoney(txt);
        const t = txt.trim();
        if (col.key === 'fecha' && !/^\d{2}\/\d{2}\/\d{4}$/.test(t)) return null;   // dd/mm/aaaa
        return t;
    };

    const startEdit = (row: DisplayRow, col: Column) => {
        if (col.key === 'opeN') return;   // el N° Op. se calcula solo
        cancelledRef.current = false;
        const v = row[col.key];
        setEditing({ id: row.id, key: col.key });
        setDraft(col.kind === 'money' ? (Number(v) ? String(v).replace('.', ',') : '') : String(v ?? ''));
    };

    const applyEdit = (id: number, col: Column): boolean => {
        const value = validate(col, draft);
        if (value === null) return false;
        setRows(prev => prev.map(r => (r.id === id ? ({ ...r, [col.key]: value } as VentaRow) : r)));
        return true;
    };

    // Siguiente (o anterior) celda editable, para navegar con Tab
    const moveFrom = (id: number, key: keyof DisplayRow, dir: 1 | -1) => {
        let r = visibleRows.findIndex(x => x.id === id);
        let c = visibleColumns.findIndex(x => x.key === key) + dir;
        while (true) {
            if (c >= visibleColumns.length) { r += 1; c = 0; }
            else if (c < 0) { r -= 1; c = visibleColumns.length - 1; }
            if (r < 0 || r >= visibleRows.length) return null;
            if (visibleColumns[c].key !== 'opeN') return { row: visibleRows[r], col: visibleColumns[c] };
            c += dir;
        }
    };

    // ============ DRAG & DROP DE FILAS ============
    const handleDrop = (targetId: number) => {
        if (draggingId === null || draggingId === targetId) return;
        setRows(prev => {
            const from = prev.findIndex(r => r.id === draggingId);
            const to = prev.findIndex(r => r.id === targetId);
            if (from < 0 || to < 0) return prev;
            const next = [...prev];
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            return next;
        });
    };

    const endDrag = () => {
        setArmedId(null);
        setDraggingId(null);
        setOverId(null);
    };

    return (
        <AppLayout>
            <div className="w-full max-w-full min-w-0 overflow-x-hidden bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-6 shadow-sm flex flex-col gap-6">

                {/* ================= ENCABEZADO ================= */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    {/* Izquierda: empresa y periodo */}
                    <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Razón Social</span>
                        <h1 className="text-lg font-bold text-slate-100 uppercase leading-snug">
                            Inversiones Los Leones del Zodiaco Siete, C.A.
                        </h1>
                        <span className="text-xs text-slate-400">RIF: J-12345678-9</span>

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

                    {/* Derecha: acción principal + resumen rápido */}
                    <div className="flex flex-col items-stretch lg:items-end gap-3">
                        <button
                            onClick={() => setModalOpen(true)}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Nuevo registro
                        </button>
                        <div className="flex flex-wrap gap-2 lg:justify-end">
                            <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-1.5">
                                <div className="text-[10px] text-slate-500">Ventas con IVA</div>
                                <div className="text-sm font-semibold text-slate-100 tabular-nums">{totalVentas ? formatCurrency(totalVentas) : '0,00'}</div>
                            </div>
                            <div className="bg-slate-800/60 border border-slate-700 rounded-lg px-3 py-1.5">
                                <div className="text-[10px] text-slate-500">Débito fiscal</div>
                                <div className="text-sm font-semibold text-indigo-300 tabular-nums">{totalDebito ? formatCurrency(totalDebito) : '0,00'}</div>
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
                        {!canDrag && ' · arrastre desactivado mientras hay filtros'}
                    </span>
                </div>

                {/* ================= TABLA PRINCIPAL ================= */}
                <div className="w-full max-w-full overflow-auto max-h-[65vh] border border-slate-700 rounded-lg bg-slate-900">
                    <table
                        className="border-collapse"
                        style={{ width: totalWidth, tableLayout: 'fixed' }}
                    >
                        <colgroup>
                            <col style={{ width: SELECT_COL_WIDTH }} />
                            <col style={{ width: DRAG_COL_WIDTH }} />
                            {visibleColumns.map(c => (
                                <col key={c.key as string} style={{ width: widths[c.key as string] }} />
                            ))}
                        </colgroup>

                        <thead className="sticky top-0 z-20 bg-slate-800 text-slate-300">
                            {/* Encabezados */}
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
                                        {/* El texto nunca se sale de su celda: si no cabe, baja de línea o se corta */}
                                        <div className="overflow-hidden [overflow-wrap:anywhere]">{col.label}</div>
                                        {/* Tirador de redimensionado */}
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

                            {/* Fila de filtros (activable) */}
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
                                            e.dataTransfer.setData('text/plain', String(row.id));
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
                                            selectedIds.has(row.id) ? 'bg-indigo-950/30' : ''
                                        } ${
                                            isDragging ? 'opacity-40' : ''
                                        } ${isOver ? 'bg-indigo-950/40 shadow-[inset_0_2px_0_0_rgb(99,102,241)]' : ''}`}
                                    >
                                        {/* Selección */}
                                        <td className="border-r border-slate-800 text-center align-middle p-0">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(row.id)}
                                                onChange={() => toggleRow(row.id)}
                                                className="w-3.5 h-3.5 accent-indigo-500 cursor-pointer align-middle"
                                            />
                                        </td>

                                        {/* Agarradero de arrastre */}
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
                                                    } ${col.accent ? 'font-medium text-indigo-300 bg-slate-800/20' : ''}`}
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

                            {visibleRows.length === 0 && (
                                <tr>
                                    <td colSpan={visibleColumns.length + 2} className="py-8 text-center text-slate-500 text-xs">
                                        Ningún registro coincide con los filtros.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                        {/* Totales de lo que se ve en pantalla (respeta filtros) */}
                        <tfoot className="sticky bottom-0 z-10">
                            <tr className={`bg-slate-800 border-t border-slate-600 font-bold ${cfg.text} tabular-nums text-slate-100`}>
                                <td colSpan={visibleColumns.filter(c => c.kind !== 'money').length + 2} className={`${cfg.padX} py-2 text-right text-slate-300`}>
                                    Totales{showFilters && hasActiveFilters ? ' (filtrados)' : ''}
                                </td>
                                {/* Las columnas de dinero son las últimas de la tabla */}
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
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Ventas internas no gravadas</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right text-slate-500`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right text-slate-500`}>0.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Ventas de exportación</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right font-medium text-slate-200`}>2,500.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right text-slate-500`}>0.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Ventas internas gravadas alicuota general</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right font-medium text-slate-200`}>1,850.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right font-medium text-indigo-300`}>296.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30 text-slate-500 italic">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Ventas internas alicuota general más adicional</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>0.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30 text-slate-500 italic">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Ventas internas gravadas por alicuota reducida</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>0.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-slate-400`}>Menos: ventas a entes públicos no cobradas</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>0.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-slate-400`}>Más: ventas a entes públicos cobradas de per. ant.</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>0.00</td>
                            </tr>
                            <tr className="bg-slate-800/40 hover:bg-slate-800/60 font-bold">
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-slate-100`}>Total Ventas y Débitos Fiscales</td>
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-right text-slate-100`}>4,350.00</td>
                                <td className={`${cfg.padX} py-2 text-right text-indigo-400`}>296.00</td>
                            </tr>

                            {/* Ajustes */}
                            <tr>
                                <td colSpan={3} className={`${cfg.padX} py-2 bg-slate-800/20 font-semibold text-slate-300 border-b border-slate-800 text-[0.9em]`}>
                                    Ajustes a los Débitos Fiscales períodos anteriores:
                                </td>
                            </tr>
                            <tr className="hover:bg-slate-800/30 text-slate-400">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Notas de Débito</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>0.00</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30 text-slate-400">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800`}>Notas de Crédito</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>(0.00)</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>(0.00)</td>
                            </tr>
                            <tr className="hover:bg-slate-800/30">
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-slate-300`}>Total ajustes Débitos Fiscales de periodos anteriores:</td>
                                <td className={`${cfg.padX} py-1.5 border-r border-slate-800 text-right`}>0.00</td>
                                <td className={`${cfg.padX} py-1.5 text-right`}>0.00</td>
                            </tr>
                            <tr className="bg-slate-800/60 hover:bg-slate-800/80 font-bold">
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-slate-100`}>Total Débitos Fiscales</td>
                                <td className={`${cfg.padX} py-2 border-r border-slate-700 text-right text-slate-100`}>4,350.00</td>
                                <td className={`${cfg.padX} py-2 text-right text-indigo-400`}>296.00</td>
                            </tr>
                            <tr className="bg-slate-950 hover:bg-slate-900 font-bold">
                                <td className={`${cfg.padX} py-2 border-r border-slate-800 text-indigo-300`}>Total retenciones del período</td>
                                <td className={`${cfg.padX} py-2 border-r border-slate-800 text-right text-slate-500`}>-</td>
                                <td className={`${cfg.padX} py-2 text-right text-indigo-300`}>0.00</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>

            {/* ================= CONFIRMAR ELIMINACIÓN ================= */}
            {confirmDelete && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                    onClick={() => setConfirmDelete(false)}
                >
                    <div
                        className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className="text-base font-semibold text-slate-100 mb-2">
                            ¿Eliminar {selectedIds.size} registro{selectedIds.size > 1 ? 's' : ''}?
                        </h2>
                        <p className="text-sm text-slate-400 mb-5">
                            Esta acción quita {selectedIds.size > 1 ? 'los registros seleccionados' : 'el registro seleccionado'} del libro y los N° Op. se renumeran.
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setConfirmDelete(false)}
                                className="px-3 py-1.5 text-xs font-medium rounded-lg border bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={deleteSelected}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ================= MODAL (de muestra) ================= */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                    onClick={() => setModalOpen(false)}
                >
                    <div
                        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-semibold text-slate-100">Nuevo registro de venta</h2>
                            <button
                                onClick={() => setModalOpen(false)}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                                title="Cerrar"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <p className="text-sm text-slate-400">Aquí irá el formulario del registro. Lo construimos en el siguiente paso.</p>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}