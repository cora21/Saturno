import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Head, usePage, router, useForm, type PageProps } from '@inertiajs/react';
import AppLayout from '@/layouts2/AppLayout';
import ModalBase from '@/components/ModalBase';
import TablaBase, { Column } from '@/components/TablaBase';
import { Pencil, Trash2, Loader2, Truck } from 'lucide-react';

// ============ TIPOS ============
interface Proveedor {
    id: number;
    nombreProveedor: string;
    telefonoProveedor: string;
    emailProveedor: string | null;
    rif_cedula: string;
    direccionProveedor: string | null;
    nacionalidad: string | null;
    activo: boolean;
    orden: number;
}

interface Props {
    proveedores: Proveedor[];
}

interface FlashProps extends PageProps {
    flash?: { success?: string; error?: string };
}

// ============ TOGGLE ACTIVO ============
function EstadoToggle({ proveedorId, activo }: { proveedorId: number; activo: boolean }) {
    const [loading, setLoading] = useState(false);

    const handleToggle = useCallback(() => {
        if (loading) return;
        setLoading(true);
        router.patch(
            route('proveedor.toggleActivo', proveedorId),
            {},
            { preserveScroll: true, preserveState: true, onFinish: () => setLoading(false) }
        );
    }, [proveedorId, loading]);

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
export default function IndexProveedor({ proveedores }: Props) {
    const { flash } = usePage<FlashProps>().props;
    const [showFlash, setShowFlash] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState<Proveedor | null>(null);

    const { data, setData, post, put, processing, errors, reset } = useForm<{
        nombreProveedor: string;
        telefonoProveedor: string;
        emailProveedor: string;
        rif_cedula: string;
        direccionProveedor: string;
        nacionalidad: string;
    }>({
        nombreProveedor: '',
        telefonoProveedor: '',
        emailProveedor: '',
        rif_cedula: '',
        direccionProveedor: '',
        nacionalidad: '',
    });

    useEffect(() => {
        if (flash?.success || flash?.error) setShowFlash(true);
    }, [flash?.success, flash?.error]);

    // ============ HANDLERS ============
    const openCreate = useCallback(() => {
        setEditing(null);
        reset();
        setIsModalOpen(true);
    }, [reset]);

    const openEdit = useCallback((p: Proveedor) => {
        setEditing(p);
        setData({
            nombreProveedor:    p.nombreProveedor ?? '',
            telefonoProveedor:  p.telefonoProveedor ?? '',
            emailProveedor:     p.emailProveedor ?? '',
            rif_cedula:         p.rif_cedula ?? '',
            direccionProveedor: p.direccionProveedor ?? '',
            nacionalidad:       p.nacionalidad ?? '',
        });
        setIsModalOpen(true);
    }, [setData]);

    const closeModal = useCallback(() => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
    }, [reset]);

    const handleSubmit = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(route('proveedor.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('proveedor.store'), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        }
    }, [editing, post, put, closeModal]);

    const handleDelete = useCallback((id: number) => {
        if (!confirm('¿Eliminar este proveedor?')) return;
        router.delete(route('proveedor.destroy', id), { preserveScroll: true });
    }, []);

    const handleReorder = useCallback((newData: Proveedor[]) => {
        const items = newData.map((item, index) => ({
            id: item.id,
            orden: index + 1,
        }));
        router.post(route('proveedor.reorder'), { items }, {
            preserveScroll: true,
            preserveState: true,
        });
    }, []);

    const handleCellEdit = useCallback((rowId: number, key: string, newValue: unknown) => {
        router.put(
            route('proveedor.update', rowId),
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
                key: 'nombreProveedor',
                label: 'Proveedor',
                editable: true,
                sortable: true,
                filterable: true,
                render: (value) => (
                    <div className="flex items-center space-x-2">
                        <span className="font-medium text-slate-200">{value}</span>
                    </div>
                ),
            },
            {
                key: 'rif_cedula',
                label: 'RIF / Cédula',
                editable: true,
                sortable: true,
                filterable: true,
                width: 'w-36',
                render: (value) => (
                    <span className="font-mono text-slate-300">{value || '-'}</span>
                ),
            },
            {
                key: 'telefonoProveedor',
                label: 'Teléfono',
                editable: true,
                filterable: true,
                width: 'w-36',
                render: (value) => (
                    <div className="flex items-center space-x-1.5">
                        <span className="text-slate-300">{value || '-'}</span>
                    </div>
                ),
            },
            {
                key: 'emailProveedor',
                label: 'Email',
                editable: true,
                filterable: true,
                render: (value) => (
                    <div className="flex items-center space-x-1.5">
                        <span className="text-slate-400">{value || <span className="italic text-slate-600">Sin email</span>}</span>
                    </div>
                ),
            },
            {
                key: 'direccionProveedor',
                label: 'Dirección',
                editable: true,
                filterable: true,
                render: (value) => (
                    <div className="flex items-start space-x-1.5">
                        <span className="text-slate-400 truncate max-w-[200px]" title={value ?? ''}>
                            {value || <span className="italic text-slate-600">Sin dirección</span>}
                        </span>
                    </div>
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
                    return <EstadoToggle proveedorId={row.id} activo={isActive} />;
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
                    if (!confirm(`¿Eliminar ${selectedIds.length} proveedor(es)?`)) return;
                    router.post(route('proveedor.bulkDelete'), { ids: selectedIds }, { preserveScroll: true });
                },
            },
        ],
        []
    );

    // ============ RENDER ============
    return (
        <AppLayout>
            <Head title="Proveedores" />

            {showFlash && flash?.success && (
                <div className="mb-4 p-4 bg-green-900/50 border border-green-700 rounded-lg text-green-200 flex items-center justify-between">
                    <span>{flash.success}</span>
                    <button onClick={() => setShowFlash(false)} className="text-green-400 hover:text-green-200 text-xl leading-none">×</button>
                </div>
            )}
            {showFlash && flash?.error && (
                <div className="mb-4 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200 flex items-center justify-between">
                    <span>{flash.error}</span>
                    <button onClick={() => setShowFlash(false)} className="text-red-400 hover:text-red-200 text-xl leading-none">×</button>
                </div>
            )}

            {/* Encabezado */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-indigo-400">Gestión de Proveedores</h1>
                    <p className="text-slate-400 mt-1 text-sm">Administra los proveedores registrados en el sistema.</p>
                </div>
                <button
                    onClick={openCreate}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium shadow-lg shadow-indigo-900/50"
                >
                    + Nuevo Proveedor
                </button>
            </div>

            {/* Tabla */}
            <TablaBase
                columns={columns}
                data={proveedores}
                keyField="id"
                title="Proveedores Registrados"
                icon={<Truck className="w-5 h-5 text-indigo-400" />}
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
                emptyMessage="No hay proveedores registrados. ¡Crea el primero!"
                searchPlaceholder="Buscar por nombre, RIF, email..."
                defaultDensity="normal"
            />

            {/* Modal Crear/Editar */}
            <ModalBase
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editing ? 'Editar Proveedor' : 'Nuevo Proveedor'}
                headerBgColor="bg-indigo-900"
                size="max-w-2xl"
                submitLabel={processing ? 'Guardando...' : editing ? 'Actualizar' : 'Registrar Proveedor'}
                onSubmit={handleSubmit}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Nombre */}
                    <div className="md:col-span-2">
                        <label className="block text-slate-900 text-sm font-bold mb-1">
                            Nombre <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.nombreProveedor}
                            onChange={(e) => setData('nombreProveedor', e.target.value)}
                            placeholder="Ej: Distribuidora El Sol, C.A."
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.nombreProveedor ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.nombreProveedor && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.nombreProveedor}</p>}
                    </div>

                    {/* RIF */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">
                            RIF / Cédula <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.rif_cedula}
                            onChange={(e) => setData('rif_cedula', e.target.value)}
                            placeholder="J-12345678-9"
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.rif_cedula ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.rif_cedula && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.rif_cedula}</p>}
                    </div>

                    {/* Teléfono */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">
                            Teléfono <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.telefonoProveedor}
                            onChange={(e) => setData('telefonoProveedor', e.target.value)}
                            placeholder="0412-1234567"
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.telefonoProveedor ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.telefonoProveedor && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.telefonoProveedor}</p>}
                    </div>

                    {/* Email */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">Email</label>
                        <input
                            type="email"
                            value={data.emailProveedor}
                            onChange={(e) => setData('emailProveedor', e.target.value)}
                            placeholder="proveedor@ejemplo.com"
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.emailProveedor ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.emailProveedor && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.emailProveedor}</p>}
                    </div>

                    {/* Nacionalidad */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">Nacionalidad</label>
                        <input
                            type="text"
                            value={data.nacionalidad}
                            onChange={(e) => setData('nacionalidad', e.target.value)}
                            placeholder="Venezolano / Extranjero"
                            className="w-full p-2.5 text-sm border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Dirección */}
                    <div className="md:col-span-2">
                        <label className="block text-slate-900 text-sm font-bold mb-1">Dirección</label>
                        <textarea
                            value={data.direccionProveedor}
                            onChange={(e) => setData('direccionProveedor', e.target.value)}
                            placeholder="Dirección fiscal..."
                            rows={3}
                            className="w-full p-2.5 text-sm border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                        />
                    </div>
                </div>
            </ModalBase>
        </AppLayout>
    );
}