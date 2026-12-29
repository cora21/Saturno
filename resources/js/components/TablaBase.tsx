import React, { useState, useMemo, ReactNode } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    GripVertical,
    Search,
    Columns3,
    Download,
    ChevronUp,
    ChevronDown,
    ChevronsUpDown,
    Check,
    X,
    Filter,
    Maximize2,
    Minus,
    MinusSquare,
    Save,
} from 'lucide-react';

// ============ TIPOS ============

export type Density = 'compact' | 'normal' | 'comfortable';
export type SortDirection = 'asc' | 'desc' | null;

export interface Column {
    key: string;                          // Nombre del campo en los datos
    label: string;                        // Título visible en el header
    type?: 'text' | 'number' | 'email';   // Tipo de input al editar inline
    editable?: boolean;                   // ¿Se puede editar inline?
    sortable?: boolean;                   // ¿Se puede ordenar?
    filterable?: boolean;                 // ¿Se puede filtrar?
    fixed?: 'left' | 'right';             // Columna fija al hacer scroll
    width?: string;                       // Ancho (ej: 'w-32', 'min-w-[200px]')
    align?: 'left' | 'center' | 'right';
    hidden?: boolean;                     // Oculta por defecto (se puede mostrar desde el selector)
    render?: (value: any, row: any) => ReactNode;  // Render personalizado
    tooltip?: string;                     // Texto de ayuda en el header
}

export interface SavedFilter {
    id: string;
    name: string;
    columnKey: string;
    value: string;
}

interface TablaBaseProps {
    columns: Column[];
    data: any[];
    keyField?: string;
    title?: string;
    icon?: ReactNode;
    enableDrag?: boolean;
    enableBulkActions?: boolean;
    enableSearch?: boolean;
    enableExport?: boolean;
    enableDensity?: boolean;
    enableColumnSelector?: boolean;
    enableFilters?: boolean;
    bulkActions?: { label: string; icon?: ReactNode; onClick: (selectedIds: any[]) => void; variant?: 'default' | 'danger' }[];
    onReorder?: (newData: any[]) => void;
    onCellEdit?: (rowId: any, key: string, newValue: any) => void;
    emptyMessage?: string;
    searchPlaceholder?: string;
    defaultDensity?: Density;
}

// ============ FILA ORDENABLE ============

function SortableRow({ id, enableDrag, enableBulkActions, isSelected, onSelect, children }: any) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <tr
            ref={setNodeRef}
            style={style}
            className={`hover:bg-slate-800/30 transition-colors group ${isSelected ? 'bg-indigo-900/20' : ''}`}
        >
            {enableBulkActions && (
                <td className="px-3 py-2 w-10 sticky left-0 bg-inherit z-10">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={onSelect}
                        className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500"
                    />
                </td>
            )}
            {enableDrag && (
                <td className="px-2 py-2 w-8 sticky left-0 bg-inherit z-10 cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-400">
                    <div {...attributes} {...listeners} className="flex items-center justify-center">
                        <GripVertical className="w-4 h-4" />
                    </div>
                </td>
            )}
            {children}
        </tr>
    );
}

// ============ CELDA EDITABLE ============

function EditableCell({ value, type, onSave, onCancel }: any) {
    const [tempValue, setTempValue] = useState(value || '');
    const inputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);

    const handleSave = () => {
        if (tempValue !== value) onSave(tempValue);
        else onCancel();
    };

    return (
        <div className="flex items-center space-x-1">
            <input
                ref={inputRef}
                type={type}
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                    if (e.key === 'Escape') onCancel();
                }}
                className="flex-1 px-2 py-1 bg-indigo-900/30 border border-indigo-500 rounded text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                onClick={(e) => e.stopPropagation()}
            />
            <button onClick={handleSave} className="p-1 text-green-400 hover:bg-green-900/30 rounded">
                <Check className="w-3 h-3" />
            </button>
            <button onClick={onCancel} className="p-1 text-red-400 hover:bg-red-900/30 rounded">
                <X className="w-3 h-3" />
            </button>
        </div>
    );
}

// ============ COMPONENTE PRINCIPAL ============

export default function TablaBase({
    columns,
    data,
    keyField = 'id',
    title,
    icon,
    enableDrag = false,
    enableBulkActions = false,
    enableSearch = true,
    enableExport = true,
    enableDensity = true,
    enableColumnSelector = true,
    enableFilters = true,
    bulkActions = [],
    onReorder,
    onCellEdit,
    emptyMessage = 'No hay registros para mostrar.',
    searchPlaceholder = 'Buscar...',
    defaultDensity = 'normal',
}: TablaBaseProps) {
    // Estados
    const [items, setItems] = useState(data);
    const [searchTerm, setSearchTerm] = useState('');
    const [density, setDensity] = useState<Density>(defaultDensity);
    const [hiddenColumns, setHiddenColumns] = useState<string[]>(() => {
    try {
        const saved = localStorage.getItem('tabla-hidden-columns');
        return saved ? JSON.parse(saved) : columns.filter((c) => c.hidden).map((c) => c.key);
    } catch {
        return columns.filter((c) => c.hidden).map((c) => c.key);
    }
});
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: SortDirection } | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<any>>(new Set());
    const [editingCell, setEditingCell] = useState<{ rowId: any; columnKey: string } | null>(null);
    const [showColumnSelector, setShowColumnSelector] = useState(false);
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
    const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
    const [showFilterMenu, setShowFilterMenu] = useState<string | null>(null);

    // Sensores para drag
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    // Actualizar items si cambian las props
    React.useEffect(() => {
        setItems(data);
    }, [data]);

    // Columnas visibles (las que no están ocultas)
    const visibleColumns = useMemo(() => {
        return columns.filter((col) => !hiddenColumns.includes(col.key));
    }, [columns, hiddenColumns]);

    // Datos filtrados, buscados y ordenados
    const processedData = useMemo(() => {
        let result = [...items];

        // 1. Búsqueda global
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter((row) =>
                visibleColumns.some((col) => {
                    const val = row[col.key];
                    return val !== null && val !== undefined && String(val).toLowerCase().includes(term);
                })
            );
        }

        // 2. Filtros por columna
        Object.entries(columnFilters).forEach(([key, value]) => {
            if (value) {
                result = result.filter((row) => {
                    const val = row[key];
                    return val !== null && val !== undefined && String(val).toLowerCase().includes(value.toLowerCase());
                });
            }
        });

        // 3. Ordenamiento
        if (sortConfig && sortConfig.direction) {
            result.sort((a, b) => {
                const aVal = a[sortConfig.key];
                const bVal = b[sortConfig.key];
                if (aVal === bVal) return 0;
                if (aVal === null || aVal === undefined) return 1;
                if (bVal === null || bVal === undefined) return -1;
                const comparison = aVal < bVal ? -1 : 1;
                return sortConfig.direction === 'asc' ? comparison : -comparison;
            });
        }

        return result;
    }, [items, searchTerm, columnFilters, sortConfig, visibleColumns]);

    // Handlers
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const oldIndex = items.findIndex((item) => item[keyField] === active.id);
            const newIndex = items.findIndex((item) => item[keyField] === over.id);
            const newItems = arrayMove(items, oldIndex, newIndex);
            setItems(newItems);
            onReorder?.(newItems);
        }
    };

    const handleCellEdit = (rowId: any, columnKey: string, newValue: any) => {
        setEditingCell(null);
        onCellEdit?.(rowId, columnKey, newValue);
    };

    const handleSort = (key: string) => {
        setSortConfig((prev) => {
            if (prev?.key === key) {
                if (prev.direction === 'asc') return { key, direction: 'desc' };
                if (prev.direction === 'desc') return null;
            }
            return { key, direction: 'asc' };
        });
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === processedData.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(processedData.map((item) => item[keyField])));
        }
    };

    const toggleSelect = (id: any) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedIds(newSet);
    };

    const toggleColumn = (key: string) => {
    setHiddenColumns((prev) => {
        const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
        try {
            localStorage.setItem('tabla-hidden-columns', JSON.stringify(next));
        } catch {}
        return next;
    });
};

    const exportToCSV = () => {
        const headers = visibleColumns.map((c) => c.label);
        const rows = processedData.map((row) =>
            visibleColumns.map((col) => {
                const val = row[col.key];
                return val !== null && val !== undefined ? `"${String(val).replace(/"/g, '""')}"` : '""';
            })
        );
        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${title || 'tabla'}.csv`;
        link.click();
    };

    const saveFilter = (columnKey: string) => {
        const value = columnFilters[columnKey];
        if (!value) return;
        const newFilter: SavedFilter = {
            id: Date.now().toString(),
            name: `${columnKey}: ${value}`,
            columnKey,
            value,
        };
        setSavedFilters([...savedFilters, newFilter]);
        setShowFilterMenu(null);
    };

    const removeSavedFilter = (id: string) => {
        const filter = savedFilters.find((f) => f.id === id);
        if (filter) {
            const newFilters = { ...columnFilters };
            delete newFilters[filter.columnKey];
            setColumnFilters(newFilters);
        }
        setSavedFilters(savedFilters.filter((f) => f.id !== id));
    };

    // Densidad: padding de celdas
    const densityClasses = {
        compact: 'px-2 py-1 text-xs',
        normal: 'px-4 py-3 text-sm',
        comfortable: 'px-6 py-4 text-base',
    };

    const getAlignClass = (align?: string) => {
        switch (align) {
            case 'center': return 'text-center';
            case 'right': return 'text-right';
            default: return 'text-left';
        }
    };

    const getSortIcon = (key: string) => {
        if (sortConfig?.key !== key) return <ChevronsUpDown className="w-3 h-3 text-slate-600" />;
        if (sortConfig.direction === 'asc') return <ChevronUp className="w-3 h-3 text-indigo-400" />;
        return <ChevronDown className="w-3 h-3 text-indigo-400" />;
    };

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-sm">
            
            {/* ENCABEZADO: Título + Controles */}
            <div className="p-4 border-b border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Título */}
                    {title && (
                        <div className="flex items-center space-x-3">
                            {icon && <div className="p-2 bg-indigo-900/50 rounded-lg">{icon}</div>}
                            <div>
                                <h2 className="text-lg font-bold text-slate-200">{title}</h2>
                                <p className="text-xs text-slate-500">
                                    Mostrando <span className="text-indigo-400 font-semibold">{processedData.length}</span>
                                    {processedData.length !== items.length && (
                                        <> de <span className="text-slate-400">{items.length}</span></>
                                    )} registro(s)
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Controles */}
                    <div className="flex items-center space-x-2">
                        {/* Densidad */}
                        {enableDensity && (
                            <div className="flex items-center bg-slate-800 rounded-md p-0.5">
                                <button
                                    onClick={() => setDensity('compact')}
                                    className={`p-1.5 rounded ${density === 'compact' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                    title="Compacto"
                                >
                                    <Minus className="w-3 h-3" />
                                </button>
                                <button
                                    onClick={() => setDensity('normal')}
                                    className={`p-1.5 rounded ${density === 'normal' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                    title="Normal"
                                >
                                    <MinusSquare className="w-3 h-3" />
                                </button>
                                <button
                                    onClick={() => setDensity('comfortable')}
                                    className={`p-1.5 rounded ${density === 'comfortable' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                    title="Cómodo"
                                >
                                    <Maximize2 className="w-3 h-3" />
                                </button>
                            </div>
                        )}

                        {/* Selector de columnas */}
                        {enableColumnSelector && (
                            <div className="relative">
                                <button
                                    onClick={() => setShowColumnSelector(!showColumnSelector)}
                                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-md transition-colors"
                                    title="Mostrar/ocultar columnas"
                                >
                                    <Columns3 className="w-4 h-4" />
                                </button>
                                {showColumnSelector && (
                                    <>
                                        <div className="fixed inset-0 z-30" onClick={() => setShowColumnSelector(false)} />
                                        <div className="absolute right-0 mt-2 w-56 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-40 p-2">
                                            <p className="text-xs text-slate-500 font-semibold uppercase px-2 py-1">Columnas</p>
                                            {columns.map((col) => (
                                                <label
                                                    key={col.key}
                                                    className="flex items-center space-x-2 px-2 py-1.5 hover:bg-slate-700 rounded cursor-pointer"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={!hiddenColumns.includes(col.key)}
                                                        onChange={() => toggleColumn(col.key)}
                                                        className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-900 text-indigo-500"
                                                    />
                                                    <span className="text-sm text-slate-300">{col.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* Exportar */}
                        {enableExport && (
                            <button
                                onClick={exportToCSV}
                                className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-md transition-colors"
                                title="Exportar a CSV"
                            >
                                <Download className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Barra de búsqueda */}
                {enableSearch && (
                    <div className="mt-3 flex items-center space-x-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg">
                        <Search className="w-4 h-4 text-slate-500" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="flex-1 bg-transparent text-sm text-slate-300 placeholder-slate-500 focus:outline-none"
                        />
                        {searchTerm && (
                            <button onClick={() => setSearchTerm('')} className="text-slate-500 hover:text-white">
                                <X className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                )}

                {/* Filtros guardados */}
                {savedFilters.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                        {savedFilters.map((f) => (
                            <span
                                key={f.id}
                                className="inline-flex items-center space-x-1 px-2 py-1 bg-indigo-900/40 border border-indigo-700/50 rounded text-xs text-indigo-200"
                            >
                                <Filter className="w-3 h-3" />
                                <span>{f.name}</span>
                                <button onClick={() => removeSavedFilter(f.id)} className="hover:text-white">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* BARRA DE ACCIONES MASIVAS */}
            {enableBulkActions && selectedIds.size > 0 && (
                <div className="px-4 py-2 bg-indigo-900/30 border-b border-indigo-800/50 flex items-center justify-between">
                    <span className="text-sm text-indigo-200">
                        <span className="font-bold">{selectedIds.size}</span> seleccionado(s)
                    </span>
                    <div className="flex items-center space-x-2">
                        {bulkActions.map((action, i) => (
                            <button
                                key={i}
                                onClick={() => action.onClick(Array.from(selectedIds))}
                                className={`inline-flex items-center space-x-1 px-3 py-1 rounded text-xs font-medium transition-colors ${
                                    action.variant === 'danger'
                                        ? 'bg-red-600 hover:bg-red-500 text-white'
                                        : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                                }`}
                            >
                                {action.icon}
                                <span>{action.label}</span>
                            </button>
                        ))}
                        <button
                            onClick={() => setSelectedIds(new Set())}
                            className="px-3 py-1 text-xs text-slate-400 hover:text-white"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            {/* TABLA */}
            {processedData.length > 0 ? (
                <div className="overflow-x-auto relative">
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                        <table className="w-full">
                            <thead>
                                <tr className="bg-slate-800/50 text-left">
                                    {enableBulkActions && (
                                        <th className="px-3 py-3 w-10 sticky left-0 bg-slate-800/50 z-20">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.size === processedData.length && processedData.length > 0}
                                                onChange={toggleSelectAll}
                                                className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-indigo-500"
                                            />
                                        </th>
                                    )}
                                    {enableDrag && <th className="px-2 py-3 w-8 sticky left-0 bg-slate-800/50 z-20"></th>}
                                    {visibleColumns.map((col) => (
                                        <th
                                            key={col.key}
                                            className={`px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider ${col.width || ''} ${getAlignClass(col.align)} ${
                                                col.fixed ? `sticky ${col.fixed === 'left' ? 'left-0' : 'right-0'} bg-slate-800/50 z-10` : ''
                                            }`}
                                            title={col.tooltip}
                                        >
                                            <div className="flex items-center space-x-1">
                                                <span>{col.label}</span>
                                                {col.sortable && (
                                                    <button onClick={() => handleSort(col.key)} className="hover:text-white">
                                                        {getSortIcon(col.key)}
                                                    </button>
                                                )}
                                                {col.filterable && (
                                                    <div className="relative">
                                                        <button
                                                            onClick={() => setShowFilterMenu(showFilterMenu === col.key ? null : col.key)}
                                                            className={`hover:text-white ${columnFilters[col.key] ? 'text-indigo-400' : ''}`}
                                                        >
                                                            <Filter className="w-3 h-3" />
                                                        </button>
                                                        {showFilterMenu === col.key && (
                                                            <>
                                                                <div className="fixed inset-0 z-30" onClick={() => setShowFilterMenu(null)} />
                                                                <div className="absolute top-full mt-2 right-0 w-56 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-40 p-2">
                                                                    <p className="text-xs text-slate-500 font-semibold uppercase px-2 py-1">
                                                                        Filtrar por {col.label}
                                                                    </p>
                                                                    <input
                                                                        type="text"
                                                                        value={columnFilters[col.key] || ''}
                                                                        onChange={(e) => setColumnFilters({ ...columnFilters, [col.key]: e.target.value })}
                                                                        placeholder="Escribe para filtrar..."
                                                                        className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                                                                        autoFocus
                                                                    />
                                                                    <div className="flex justify-end space-x-1 mt-2">
                                                                        <button
                                                                            onClick={() => saveFilter(col.key)}
                                                                            className="px-2 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded"
                                                                        >
                                                                            Guardar
                                                                        </button>
                                                                        <button
                                                                            onClick={() => {
                                                                                const newFilters = { ...columnFilters };
                                                                                delete newFilters[col.key];
                                                                                setColumnFilters(newFilters);
                                                                                setShowFilterMenu(null);
                                                                            }}
                                                                            className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 rounded"
                                                                        >
                                                                            Limpiar
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                <SortableContext items={processedData.map((item) => item[keyField])} strategy={verticalListSortingStrategy}>
                                    {processedData.map((row) => (
                                        <SortableRow
                                            key={row[keyField]}
                                            id={row[keyField]}
                                            enableDrag={enableDrag}
                                            enableBulkActions={enableBulkActions}
                                            isSelected={selectedIds.has(row[keyField])}
                                            onSelect={() => toggleSelect(row[keyField])}
                                        >
                                            {visibleColumns.map((col) => {
                                                const value = row[col.key];
                                                const isEditing = editingCell?.rowId === row[keyField] && editingCell?.columnKey === col.key;
                                                const fixedClass = col.fixed ? `sticky ${col.fixed === 'left' ? (enableBulkActions || enableDrag ? 'left-20' : 'left-0') : 'right-0'} bg-inherit z-10` : '';

                                                return (
                                                    <td
                                                        key={col.key}
                                                        className={`${densityClasses[density]} text-slate-300 ${col.width || ''} ${getAlignClass(col.align)} ${fixedClass}`}
                                                    >
                                                        {isEditing ? (
                                                            <EditableCell
                                                                value={value}
                                                                type={col.type || 'text'}
                                                                onSave={(newValue) => handleCellEdit(row[keyField], col.key, newValue)}
                                                                onCancel={() => setEditingCell(null)}
                                                            />
                                                        ) : col.render ? (
                                                            col.render(value, row)
                                                        ) : (
                                                            <span
                                                                onClick={() => {
                                                                    if (col.editable && onCellEdit) {
                                                                        setEditingCell({ rowId: row[keyField], columnKey: col.key });
                                                                    }
                                                                }}
                                                                className={col.editable ? 'cursor-text hover:bg-slate-800 px-2 py-1 rounded transition-colors' : ''}
                                                                title={col.editable ? 'Clic para editar' : undefined}
                                                            >
                                                                {value !== null && value !== undefined && value !== ''
                                                                    ? value
                                                                    : <span className="italic text-slate-600">—</span>}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </SortableRow>
                                    ))}
                                </SortableContext>
                            </tbody>
                        </table>
                    </DndContext>
                </div>
            ) : (
                <div className="p-12 text-center">
                    <p className="text-slate-500 text-sm italic">{emptyMessage}</p>
                </div>
            )}
        </div>
    );
}