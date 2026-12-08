import React, { useState } from 'react';
import AppLayout from '../../layouts2/AppLayout';
import ModalBase from '../../components/ModalBase';
import TablaBase, { Column } from '../../components/TablaBase';
import { useForm, usePage, router } from '@inertiajs/react';
import { Trash2, Download, Edit, Eye } from 'lucide-react';
import { Loader2 } from 'lucide-react';


function EstadoToggle({ almacenId, activo }) {
    const [loading, setLoading] = useState(false);

    const handleToggle = () => {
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
    };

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

interface Almacen { 
    id: number; 
    nombre: string;
    direccion?: string;
    observaciones?: string;
    orden?: number;
    activo: boolean;   // ✅ ahora sí existe
}

interface Props { 
    almacenes: Almacen[];
}

export default function Index({ almacenes }: Props) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { flash } = usePage().props as any;

    // ============ FORMULARIO (useForm de Inertia) ============
    const { data, setData, post, processing, errors, reset } = useForm({
        nombre: '',
        direccion: '',
        observaciones: '',
    });

    // ============ DEFINICIÓN DE COLUMNAS ============
    // 👇 Aquí defines QUÉ columnas tendrá tu tabla y sus funcionalidades
    const columns: Column[] = [
        {
            key: 'id',
            label: 'ID',
            width: 'w-20',
            align: 'center',
            fixed: 'left', // 👈 Columna fija a la izquierda
            sortable: true, // 👈 Se puede ordenar
            render: (value) => (
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-indigo-900/40 text-indigo-300 text-xs font-bold border border-indigo-800/50">
                    {value}
                </span>
            ),
        },
        {
            key: 'nombre',
            label: 'Nombre',
            editable: true, // 👈 Se puede editar inline
            sortable: true,
            filterable: true, // 👈 Se puede filtrar
            render: (value, row) => (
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
                // `value` viene como 1/0 o true/false desde el backend
                const isActive = value === true || value === 1 || value === '1';

                return (
                    <EstadoToggle
                        almacenId={row.id}
                        activo={isActive}
                    />
                );
            },
        },
        {
            key: 'acciones',
            label: 'Acciones',
            width: 'w-32',
            align: 'center',
            fixed: 'right', // 👈 Columna fija a la derecha
            render: (value, row) => (
                <div className="flex justify-center space-x-1">
                    <button 
                        className="p-1.5 rounded-md hover:bg-indigo-900/50 text-indigo-400 transition-colors"
                        title="Ver detalles"
                        onClick={() => console.log('Ver', row.id)}
                    >
                        <Eye className="w-4 h-4" />
                    </button>
                    <button 
                        className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400 transition-colors"
                        title="Editar"
                        onClick={() => console.log('Editar', row.id)}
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
    ];

    // ============ CALLBACKS ============

    // 👇 Cuando el usuario reordena filas (Drag & Drop)
    const handleReorder = (newData: Almacen[]) => {
        const ordenActualizado = newData.map((item, index) => ({
            id: item.id,
            orden: index + 1,
        }));
        console.log('Nuevo orden:', ordenActualizado);
        
        // 👇 Aquí enviarías a Laravel
        // router.put(route('almacen.reorder'), { orden: ordenActualizado });
    };

    // 👇 Cuando el usuario edita una celda inline
    const handleCellEdit = (rowId: number, key: string, newValue: any) => {
        console.log(`Editar fila ${rowId}, campo ${key}, nuevo valor: ${newValue}`);
        
        // 👇 Aquí enviarías a Laravel
        // router.put(route('almacen.update', rowId), { [key]: newValue });
    };

    // 👇 Acciones masivas (cuando seleccionas varias filas)
    const bulkActions = [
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
                console.log('Eliminar IDs:', selectedIds);
                if (confirm(`¿Eliminar ${selectedIds.length} almacenes?`)) {
                    // router.delete(route('almacen.bulkDelete'), { data: { ids: selectedIds } });
                }
            },
        },
    ];

    // 👇 Eliminar un solo almacén
    const handleDelete = (id: number) => {
        if (confirm('¿Eliminar este almacén?')) {
            console.log('Eliminar', id);
            // router.delete(route('almacen.destroy', id));
        }
    };

    // 👇 Guardar nuevo almacén
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('almacen.store'), {
            onSuccess: () => {
                setIsModalOpen(false);
                reset();
            },
        });
    };

    // ============ RENDER ============
    return (
        <AppLayout>
            {/* Mensaje de éxito */}
            {flash?.success && (
                <div className="mb-4 p-4 bg-green-900/50 border border-green-700 rounded-lg text-green-200 flex items-center justify-between">
                    <span>{flash.success}</span>
                    <button onClick={() => window.location.reload()} className="text-green-400 hover:text-green-200">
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

            {/* 👇 TABLA BASE CON TODAS LAS FUNCIONALIDADES 👇 */}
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
                // 🎛️ Activamos TODAS las funcionalidades
                enableDrag={true}
                enableBulkActions={true}
                enableSearch={true}
                enableExport={true}
                enableDensity={true}
                enableColumnSelector={true}
                enableFilters={true}
                // 🎯 Callbacks
                onReorder={handleReorder}
                onCellEdit={handleCellEdit}
                bulkActions={bulkActions}
                // 🎨 Personalización
                emptyMessage="No hay almacenes registrados. ¡Crea el primero!"
                searchPlaceholder="Buscar por nombre, dirección..."
                defaultDensity="normal"
            />

            {/* Modal para crear */}
            <ModalBase
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); reset(); }}
                title="Crear Nuevo Almacén"
                headerBgColor="bg-indigo-900"
                size="max-w-3xl"
                submitLabel={processing ? "Guardando..." : "Registrar Almacén"}
                onSubmit={handleSubmit}
            >
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-slate-900 text-base font-bold mb-1">
                                    Nombre: <span className="text-red-500 text-lg">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={data.nombre}
                                    onChange={e => setData('nombre', e.target.value)}
                                    className={`w-full p-3 text-base border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.nombre ? 'border-red-500' : 'border-slate-300'}`}
                                />
                                {errors.nombre && <p className="mt-1 text-sm text-red-600 font-semibold">{errors.nombre}</p>}
                            </div>
                            <div>
                                <label className="block text-slate-900 text-base font-bold mb-1">Dirección:</label>
                                <input
                                    type="text"
                                    value={data.direccion}
                                    onChange={e => setData('direccion', e.target.value)}
                                    className="w-full p-3 text-base border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <label className="block text-slate-900 text-base font-bold mb-1">Observaciones:</label>
                            <textarea
                                value={data.observaciones}
                                onChange={e => setData('observaciones', e.target.value)}
                                className="flex-1 w-full p-3 text-base border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none min-h-[200px]"
                            />
                        </div>
                    </div>
                </form>
            </ModalBase>
        </AppLayout>
    );
}