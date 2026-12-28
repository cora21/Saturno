import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Head, usePage, router, useForm, type PageProps } from '@inertiajs/react';
import AppLayout from '@/layouts2/AppLayout';
import ModalBase from '@/components/ModalBase';
import TablaBase, { Column } from '@/components/TablaBase';
import { Pencil, Trash2, Loader2 } from 'lucide-react';

// ============ TIPOS ============
interface Categoria {
    id: number;
    nombre: string | null;
    descripcion: string | null;
    activo: boolean;
    orden: number;
}

interface Props {
    categorias: Categoria[];
}

interface FlashProps extends PageProps {
    flash?: { success?: string };
}

// ============ TOGGLE ACTIVO ============
function EstadoToggle({ categoriaId, activo }: { categoriaId: number; activo: boolean }) {
    const [loading, setLoading] = useState(false);

    const handleToggle = useCallback(() => {
        if (loading) return;
        setLoading(true);
        router.patch(
            route('categoria.toggleActivo', categoriaId),
            {},
            { preserveScroll: true, preserveState: true, onFinish: () => setLoading(false) }
        );
    }, [categoriaId, loading]);

    return (
        <button
            type="button"
            onClick={handleToggle}
            disabled={loading}
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-all ${
                activo
                    ? 'bg-green-900/40 text-green-300 border border-green-700/50 hover:bg-green-900/60'
                    : 'bg-red-900/40 text-red-300 border border-red-700/50 hover:bg-red-900/60'
            } ${loading ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
            title={activo ? 'Clic para desactivar' : 'Clic para activar'}
        >
            {loading ? (
                <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
            ) : (
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${activo ? 'bg-green-400' : 'bg-red-400'}`} />
            )}
            {activo ? 'Activo' : 'Inactivo'}
        </button>
    );
}

// ============ COMPONENTE PRINCIPAL ============
export default function Index({ categorias }: Props) {
    const { flash } = usePage<FlashProps>().props;
    const [showFlash, setShowFlash] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState<Categoria | null>(null);

    const { data, setData, post, put, processing, errors, reset } = useForm<{
        nombre: string;
        descripcion: string;
    }>({
        nombre: '',
        descripcion: '',
    });

    useEffect(() => {
        if (flash?.success) setShowFlash(true);
    }, [flash?.success]);

    // ============ HANDLERS ============
    const openCreate = useCallback(() => {
        setEditing(null);
        reset();
        setIsModalOpen(true);
    }, [reset]);

    const openEdit = useCallback((c: Categoria) => {
        setEditing(c);
        setData({
            nombre: c.nombre ?? '',
            descripcion: c.descripcion ?? '',
        });
        setIsModalOpen(true);
    }, [setData]);

    const closeModal = useCallback(() => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
    }, [reset]);

    const handleSubmit = useCallback(() => {
        if (editing) {
            put(route('categoria.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('categoria.store'), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        }
    }, [editing, post, put, closeModal]);

    const handleDelete = useCallback((id: number) => {
        if (!confirm('¿Eliminar esta categoría?')) return;
        router.delete(route('categoria.destroy', id), { preserveScroll: true });
    }, []);

    const handleReorder = useCallback((newData: Categoria[]) => {
        const items = newData.map((item, index) => ({
            id: item.id,
            orden: index + 1,
        }));
        router.post(route('categoria.reorder'), { items }, {
            preserveScroll: true,
            preserveState: true,
        });
    }, []);

    const handleCellEdit = useCallback((rowId: number, key: string, newValue: unknown) => {
        router.put(
            route('categoria.update', rowId),
            { [key]: newValue as string },
            {
                preserveScroll: true,
                preserveState: true,
                onError: (errs: Record<string, string>) => {
                    alert(Object.values(errs).flat().join('\n'));
                },
            }
        );
    }, []);

    // ============ COLUMNAS ============
    const columns: Column[] = useMemo(
        () => [
            {
                key: 'id',
                label: 'ID',
                width: 'w-20',
                align: 'center',
                fixed: 'left',
                sortable: true,
                render: (value) => (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-indigo-900/40 text-indigo-300 text-xs font-bold border border-indigo-800/50">
                        {value}
                    </span>
                ),
            },
            {
                key: 'nombre',
                label: 'Nombre',
                editable: true,
                sortable: true,
                filterable: true,
                render: (value) => (
                    <span className="font-medium text-slate-200">{value || 'Sin nombre'}</span>
                ),
            },
            {
                key: 'descripcion',
                label: 'Descripción',
                editable: true,
                filterable: true,
                render: (value) => (
                    <p className="truncate max-w-xs text-slate-400" title={value}>
                        {value || <span className="italic text-slate-600">Sin descripción</span>}
                    </p>
                ),
            },
            {
                key: 'activo',
                label: 'Estado',
                width: 'w-32',
                align: 'center',
                sortable: true,
                filterable: false,
                render: (value, row) => {
                    const isActive = value === true || value === 1 || (value as unknown) === '1';
                    return <EstadoToggle categoriaId={row.id} activo={isActive} />;
                },
            },
            {
                key: 'acciones',
                label: 'Acciones',
                width: 'w-28',
                align: 'center',
                fixed: 'right',
                render: (_value, row) => (
                    <div className="flex justify-center space-x-1">
                        <button
                            className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400 transition-colors"
                            title="Editar"
                            onClick={() => openEdit(row)}
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button
                            className="p-1.5 rounded-md hover:bg-red-900/50 text-red-400 transition-colors"
                            title="Eliminar"
                            onClick={() => handleDelete(row.id)}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [handleDelete, openEdit]
    );

    // ============ BULK ACTIONS ============
    const bulkActions = useMemo(
        () => [
            {
                label: 'Eliminar',
                icon: <Trash2 className="w-3 h-3" />,
                variant: 'danger' as const,
                onClick: (selectedIds: number[]) => {
                    if (!confirm(`¿Eliminar ${selectedIds.length} categoría(s)?`)) return;
                    router.post(route('categoria.bulkDelete'), { ids: selectedIds }, { preserveScroll: true });
                },
            },
        ],
        []
    );

    // ============ RENDER ============
    return (
        <AppLayout>
            <Head title="Categorías" />

            {showFlash && flash?.success && (
                <div className="mb-4 p-4 bg-green-900/50 border border-green-700 rounded-lg text-green-200 flex items-center justify-between">
                    <span>{flash.success}</span>
                    <button onClick={() => setShowFlash(false)} className="text-green-400 hover:text-green-200 text-xl leading-none">×</button>
                </div>
            )}

            {/* Encabezado */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-indigo-400">Gestión de Categorías</h1>
                    <p className="text-slate-400 mt-1 text-sm">Administra las categorías de productos del sistema.</p>
                </div>
                <button
                    onClick={openCreate}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium shadow-lg shadow-indigo-900/50"
                >
                    + Nueva Categoría
                </button>
            </div>

            {/* Tabla */}
            <TablaBase
                columns={columns}
                data={categorias}
                keyField="id"
                title="Categorías Registradas"
                icon={
                    <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                    </svg>
                }
                enableDrag={true}
                enableBulkActions={true}
                enableSearch={true}
                enableExport={true}
                enableDensity={true}
                enableColumnSelector={true}
                enableFilters={true}
                onReorder={handleReorder}
                onCellEdit={handleCellEdit}
                bulkActions={bulkActions}
                emptyMessage="No hay categorías registradas. ¡Crea la primera!"
                searchPlaceholder="Buscar por nombre o descripción..."
                defaultDensity="normal"
            />

            {/* Modal Crear/Editar */}
            <ModalBase
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editing ? 'Editar Categoría' : 'Nueva Categoría'}
                headerBgColor="bg-indigo-900"
                size="max-w-lg"
                submitLabel={processing ? 'Guardando...' : editing ? 'Actualizar' : 'Crear Categoría'}
                onSubmit={handleSubmit}
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">
                            Nombre <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.nombre}
                            onChange={(e) => setData('nombre', e.target.value)}
                            placeholder="Ej: Electrónica"
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.nombre ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.nombre && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.nombre}</p>}
                    </div>
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">Descripción</label>
                        <textarea
                            value={data.descripcion}
                            onChange={(e) => setData('descripcion', e.target.value)}
                            placeholder="Describe brevemente esta categoría..."
                            rows={4}
                            className="w-full p-2.5 text-sm border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                        />
                        {errors.descripcion && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.descripcion}</p>}
                    </div>
                </div>
            </ModalBase>
        </AppLayout>
    );
}