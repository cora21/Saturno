import React, { useState, useMemo, useCallback, useEffect } from 'react';
import AppLayout from '../../layouts2/AppLayout';
import ModalBase from '../../components/ModalBase';
import TablaBase, { Column } from '../../components/TablaBase';
import { useForm, usePage, router } from '@inertiajs/react';
import { Trash2, Download, Edit, Eye, Loader2 } from 'lucide-react';
// Si usas Ziggy global (window.route), comenta la siguiente línea.
// Si no, descoméntala:
// import { route } from 'ziggy-js';

// ============ TIPOS ============
interface Almacen {
    id: number;
    nombre: string;
    direccion?: string;
    observaciones?: string;
    orden?: number;
    activo: boolean;
}

interface Props {
    almacenes: Almacen[];
}

interface FlashProps {
    flash?: { success?: string };
}

// ============ TOGGLE ESTADO ============
function EstadoToggle({ almacenId, activo }: { almacenId: number; activo: boolean }) {
    const [loading, setLoading] = useState(false);

    const handleToggle = useCallback(() => {
        if (loading) return;
        setLoading(true);
        router.patch(
            route('almacen.toggleActivo', almacenId),
            {},
            {
                preserveScroll: true,
                onFinish: () => setLoading(false),
            }
        );
    }, [almacenId, loading]);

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
export default function Index({ almacenes }: Props) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [showFlash, setShowFlash] = useState(true);
    const { flash } = usePage<FlashProps>().props;

    // ============ FORMULARIO ============
    const { data, setData, post, processing, errors, reset } = useForm({
        nombre: '',
        direccion: '',
        observaciones: '',
        activo: true,  
    });

    // Reset del banner cuando llega un nuevo flash
    useEffect(() => {
        if (flash?.success) setShowFlash(true);
    }, [flash?.success]);

    // ============ HANDLERS (declarados ANTES de columns) ============

    const handleDelete = useCallback((id: number) => {
        if (!confirm('¿Eliminar este almacén?')) return;
        // Cuando tengas la ruta destroy, descomenta:
        // router.delete(route('almacen.destroy', id), { preserveScroll: true });
        console.log('Eliminar', id);
    }, []);

    const handleView = useCallback((id: number) => {
        console.log('Ver', id);
        // router.get(route('almacen.show', id));
    }, []);

    const handleEdit = useCallback((id: number) => {
        console.log('Editar', id);
        // router.get(route('almacen.edit', id));
    }, []);

    const handleReorder = useCallback((newData: Almacen[]) => {
        const ordenActualizado = newData.map((item, index) => ({
            id: item.id,
            orden: index + 1,
        }));
        console.log('Nuevo orden:', ordenActualizado);
        // router.put(route('almacen.reorder'), { orden: ordenActualizado }, { preserveScroll: true });
    }, []);

    const handleCellEdit = useCallback((rowId: number, key: string, newValue: any) => {
    router.put(
        route('almacen.update', rowId),
        { [key]: newValue },
        {
            preserveScroll: true,
            preserveState: true,
            onError: (errs) => {
                console.error('Error al editar:', errs);
                // Aquí podrías mostrar un toast de error
            },
        }
    );
}, []);

    // ============ COLUMNAS (useMemo para no recrear en cada render) ============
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
                    <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4 text-indigo-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                        <span className="font-medium text-slate-200">{value}</span>
                    </div>
                ),
            },
            {
                key: 'direccion',
                label: 'Dirección',
                editable: true,
                filterable: true,
                render: (value) => (
                    <div className="flex items-start space-x-2">
                        <svg className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="text-slate-400">
                            {value || <span className="italic text-slate-600">Sin dirección</span>}
                        </span>
                    </div>
                ),
            },
            {
                key: 'observaciones',
                label: 'Observaciones',
                filterable: true,
                render: (value) => (
                    <p className="truncate max-w-xs text-slate-400" title={value}>
                        {value || <span className="italic text-slate-600">Sin observaciones</span>}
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
                    const isActive = value === true || value === 1 || (value as any) === '1';
                    return <EstadoToggle almacenId={row.id} activo={isActive} />;
                },
            },
            {
                key: 'acciones',
                label: 'Acciones',
                width: 'w-32',
                align: 'center',
                fixed: 'right',
                render: (_value, row) => (
                    <div className="flex justify-center space-x-1">
                        <button
                            className="p-1.5 rounded-md hover:bg-indigo-900/50 text-indigo-400 transition-colors"
                            title="Ver detalles"
                            onClick={() => handleView(row.id)}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                        <button
                            className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400 transition-colors"
                            title="Editar"
                            onClick={() => handleEdit(row.id)}
                        >
                            <Edit className="w-4 h-4" />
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
        [handleDelete, handleView, handleEdit]
    );

    // ============ ACCIONES MASIVAS ============
    const bulkActions = useMemo(
        () => [
            {
                label: 'Exportar',
                icon: <Download className="w-3 h-3" />,
                onClick: (selectedIds: number[]) => {
                    console.log('Exportar IDs:', selectedIds);
                    alert(`Exportando ${selectedIds.length} almacenes`);
                },
            },
            {
                label: 'Eliminar',
                icon: <Trash2 className="w-3 h-3" />,
                variant: 'danger' as const,
                onClick: (selectedIds: number[]) => {
                    if (!confirm(`¿Eliminar ${selectedIds.length} almacenes?`)) return;
                    console.log('Eliminar IDs:', selectedIds);
                    // router.delete(route('almacen.bulkDelete'), { data: { ids: selectedIds }, preserveScroll: true });
                },
            },
        ],
        []
    );

    // ============ SUBMIT CREAR ============
    const handleSubmit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            post(route('almacen.store'), {
                preserveScroll: true,
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        },
        [post, reset]
    );

    // ============ RENDER ============
    return (
        <AppLayout>
            {/* Flash success */}
            {showFlash && flash?.success && (
                <div className="mb-4 p-4 bg-green-900/50 border border-green-700 rounded-lg text-green-200 flex items-center justify-between">
                    <span>{flash.success}</span>
                    <button
                        onClick={() => setShowFlash(false)}
                        className="text-green-400 hover:text-green-200 text-xl leading-none"
                        aria-label="Cerrar"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Encabezado */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-indigo-400">Gestión de Almacenes</h1>
                    <p className="text-slate-400 mt-1 text-sm">Administra todos tus almacenes registrados.</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium shadow-lg shadow-indigo-900/50"
                >
                    + Nuevo Almacén
                </button>
            </div>

            {/* Tabla */}
            <TablaBase
                columns={columns}
                data={almacenes}
                keyField="id"
                title="Almacenes Registrados"
                icon={
                    <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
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
                emptyMessage="No hay almacenes registrados. ¡Crea el primero!"
                searchPlaceholder="Buscar por nombre, dirección..."
                defaultDensity="compact"
            />

            {/* Modal crear */}
            <ModalBase
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    reset();
                }}
                title="Crear Nuevo Almacén"
                headerBgColor="bg-indigo-900"
                size="max-w-3xl"
                submitLabel={processing ? 'Guardando...' : 'Registrar Almacén'}
                onSubmit={handleSubmit}
            >
                {/* ⚠️ Quita el <form> interno si ModalBase ya envuelve en <form>.
                    Aquí lo dejo SIN <form> para evitar doble submit. */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <div>
                            <label className="block text-slate-900 text-base font-bold mb-1">
                                Nombre: <span className="text-red-500 text-lg">*</span>
                            </label>
                            <input
                                type="text"
                                value={data.nombre}
                                onChange={(e) => setData('nombre', e.target.value)}
                                className={`w-full p-3 text-base border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.nombre ? 'border-red-500' : 'border-slate-300'}`}
                            />
                            {errors.nombre && <p className="mt-1 text-sm text-red-600 font-semibold">{errors.nombre}</p>}
                        </div>
                        <div>
                            <label className="block text-slate-900 text-base font-bold mb-1">Dirección:</label>
                            <input
                                type="text"
                                value={data.direccion}
                                onChange={(e) => setData('direccion', e.target.value)}
                                className="w-full p-3 text-base border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col">
                        <label className="block text-slate-900 text-base font-bold mb-1">Observaciones:</label>
                        <textarea
                            value={data.observaciones}
                            onChange={(e) => setData('observaciones', e.target.value)}
                            className="flex-1 w-full p-3 text-base border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none min-h-[200px]"
                        />
                    </div>
                    {/* Switch Activo */}
                    <div className="md:col-span-2">
                        <label className="flex items-center space-x-3 cursor-pointer select-none">
                            <button
                                type="button"
                                role="switch"
                                aria-checked={data.activo}
                                onClick={() => setData('activo', !data.activo)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                    data.activo ? 'bg-green-600' : 'bg-slate-600'
                                }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                        data.activo ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                            <span className="text-slate-900 text-base font-bold">
                                {data.activo ? 'Almacén activo' : 'Almacén inactivo'}
                            </span>
                        </label>
                        <p className="mt-1 text-xs text-slate-500 ml-14">
                            Los almacenes inactivos no aparecerán en los selectores de otros módulos.
                        </p>
                    </div>
                </div>
            </ModalBase>
        </AppLayout>
    );
}