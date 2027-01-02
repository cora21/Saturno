import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Head, Link, usePage, router, useForm, type PageProps } from '@inertiajs/react';
import AppLayout from '@/layouts2/AppLayout';
import ModalBase from '@/components/ModalBase';
import TablaBase, { Column } from '@/components/TablaBase';
import { Pencil, Trash2, Loader2, Package, Camera, Palette } from 'lucide-react';

// ============ TIPOS ============
interface Producto {
    id: number;
    nombreProducto: string;
    marcaProducto: string;
    modeloProducto: string | null;
    descripcionProducto: string | null;
    categoria_id: number | null;
    categoria_nombre: string | null;
    proveedor_id: number | null;
    proveedor_nombre: string | null;
    almacen_id: number | null;
    almacen_nombre: string | null;
    cantidadDisponibleProducto: number;
    precioBaseProveedor: number;
    precioUnitarioProducto: number;
    precioTotal: number;
    totalDescontable: number;
    activo: boolean;
    orden: number;
}

interface SimpleOption {
    id: number;
    nombre?: string;
    nombreProveedor?: string;
    nombreColor?: string;
}

interface Props {
    productos: Producto[];
    categorias: SimpleOption[];
    proveedores: SimpleOption[];
    almacenes: SimpleOption[];
    colores: SimpleOption[];
    tasa?: number | null;          // tasa del dólar (Bs por $). Si no llega, no se muestra el precio en Bs.
}

interface FlashProps extends PageProps {
    flash?: { success?: string; error?: string };
}

// ============ TOGGLE ACTIVO ============
function EstadoToggle({ productoId, activo }: { productoId: number; activo: boolean }) {
    const [loading, setLoading] = useState(false);

    const handleToggle = useCallback(() => {
        if (loading) return;
        setLoading(true);
        router.patch(
            route('producto.toggleActivo', productoId),
            {},
            { preserveScroll: true, preserveState: true, onFinish: () => setLoading(false) }
        );
    }, [productoId, loading]);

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

// ============ HELPERS ============
const formatMoney = (n: number | string) =>
    new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n || 0));

const inputCls = (hasError?: boolean) =>
    `w-full p-2.5 text-sm border rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
        hasError ? 'border-red-500' : 'border-slate-300'
    }`;

// Stock: rojo si está agotado, ámbar si queda poco
const STOCK_BAJO = 5;
const stockCls = (n: number) =>
    n <= 0
        ? 'bg-red-900/40 text-red-300 border border-red-700/50'
        : n <= STOCK_BAJO
        ? 'bg-amber-900/40 text-amber-300 border border-amber-700/50'
        : 'bg-slate-800 text-slate-300 border border-slate-700';

function Campo({ label, required, error, warn, hint, className = '', htmlFor, children }: {
    label: string; required?: boolean; error?: string; warn?: string; hint?: string; className?: string; htmlFor?: string; children: React.ReactNode;
}) {
    return (
        <div className={className}>
            <label htmlFor={htmlFor} className="block text-slate-900 text-sm font-bold mb-1">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            {children}
            {error ? (
                <p className="mt-1 text-xs text-red-600 font-semibold">{error}</p>
            ) : warn ? (
                <p className="mt-1 text-[11px] text-amber-600 font-semibold">{warn}</p>
            ) : hint ? (
                <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
}

// Aviso cuando una lista desplegable no tiene opciones todavía
function SinOpciones({ texto, href, enlace }: { texto: string; href: string; enlace: string }) {
    return (
        <p className="mt-1 text-[11px] text-amber-600 font-semibold">
            {texto}{' '}
            <Link href={href} className="underline hover:text-amber-700">{enlace}</Link>
        </p>
    );
}

// ============ COMPONENTE PRINCIPAL ============
export default function IndexProductos({ productos, categorias, proveedores, almacenes, tasa }: Props) {
    const { flash } = usePage<FlashProps>().props;
    const [showFlash, setShowFlash] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState<Producto | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors, setError } = useForm<{
        nombreProducto: string;
        marcaProducto: string;
        modeloProducto: string;
        descripcionProducto: string;
        categoria_id: string;
        proveedor_id: string;
        almacen_id: string;
        cantidadDisponibleProducto: string;
        precioBaseProveedor: string;
        precioUnitarioProducto: string;
        precioTotal: string;
    }>({
        nombreProducto: '',
        marcaProducto: '',
        modeloProducto: '',
        descripcionProducto: '',
        categoria_id: '',
        proveedor_id: '',
        almacen_id: '',
        cantidadDisponibleProducto: '0',
        precioBaseProveedor: '0',
        precioUnitarioProducto: '0',
        precioTotal: '0',
    });

    useEffect(() => {
        if (flash?.success || flash?.error) {
            setShowFlash(true);
            const t = setTimeout(() => setShowFlash(false), 5000);
            return () => clearTimeout(t);
        }
    }, [flash]);

    // Total = cantidad × precio unitario (el servidor debe recalcularlo también)
    useEffect(() => {
        const cantidad = parseFloat(data.cantidadDisponibleProducto) || 0;
        const unitario = parseFloat(data.precioUnitarioProducto) || 0;
        const total = (cantidad * unitario).toFixed(2);
        if (total !== data.precioTotal) setData('precioTotal', total);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.cantidadDisponibleProducto, data.precioUnitarioProducto]);

    // Margen sobre el costo (precio base del proveedor)
    const base = parseFloat(data.precioBaseProveedor) || 0;
    const unit = parseFloat(data.precioUnitarioProducto) || 0;
    const margen = base > 0 && unit > 0 ? ((unit - base) / base) * 100 : null;
    const bajoCosto = base > 0 && unit > 0 && unit < base;

    // ============ HANDLERS ============
    const openCreate = () => {
        setEditing(null);
        reset();
        clearErrors();
        setIsModalOpen(true);
    };

    const openEdit = useCallback((p: Producto) => {
        setEditing(p);
        clearErrors();
        setData({
            nombreProducto:             p.nombreProducto ?? '',
            marcaProducto:              p.marcaProducto ?? '',
            modeloProducto:             p.modeloProducto ?? '',
            descripcionProducto:        p.descripcionProducto ?? '',
            categoria_id:               p.categoria_id ? String(p.categoria_id) : '',
            proveedor_id:               p.proveedor_id ? String(p.proveedor_id) : '',
            almacen_id:                 p.almacen_id ? String(p.almacen_id) : '',
            cantidadDisponibleProducto: String(p.cantidadDisponibleProducto ?? 0),
            precioBaseProveedor:        String(p.precioBaseProveedor ?? 0),
            precioUnitarioProducto:     String(p.precioUnitarioProducto ?? 0),
            precioTotal:                String(p.precioTotal ?? 0),
        });
        setIsModalOpen(true);
    }, [setData, clearErrors]);

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
        clearErrors();
    };

    const handleSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (processing) return;

        // Validación rápida en el navegador (el servidor sigue siendo quien manda)
        const errs: Partial<Record<keyof typeof data, string>> = {};
        if (!data.nombreProducto.trim()) errs.nombreProducto = 'El nombre es obligatorio.';
        if (!data.marcaProducto.trim()) errs.marcaProducto = 'La marca es obligatoria.';
        if (!data.categoria_id) errs.categoria_id = 'Selecciona una categoría.';
        if (!data.almacen_id) errs.almacen_id = 'Selecciona un almacén.';
        if ((parseFloat(data.cantidadDisponibleProducto) || 0) < 0) errs.cantidadDisponibleProducto = 'No puede ser negativa.';
        if ((parseFloat(data.precioUnitarioProducto) || 0) < 0) errs.precioUnitarioProducto = 'No puede ser negativo.';
        if ((parseFloat(data.precioBaseProveedor) || 0) < 0) errs.precioBaseProveedor = 'No puede ser negativo.';
        if (Object.keys(errs).length) { setError(errs); return; }

        const options = { preserveScroll: true, onSuccess: () => closeModal() };
        if (editing) put(route('producto.update', editing.id), options);
        else post(route('producto.store'), options);
    };

    const handleDelete = useCallback((id: number) => {
        if (!confirm('¿Eliminar este producto? Se eliminarán también sus imágenes y relaciones.')) return;
        router.delete(route('producto.destroy', id), { preserveScroll: true });
    }, []);

    const handleColores = useCallback((id: number) => {
        router.get(route('producto.colores', id));
    }, []);

    const handleImagenes = useCallback((id: number) => {
        router.get(route('producto.imagenes', id));
    }, []);

    const handleReorder = useCallback((newData: Producto[]) => {
        const items = newData.map((item, index) => ({ id: item.id, orden: index + 1 }));
        router.post(route('producto.reorder'), { items }, { preserveScroll: true, preserveState: true });
    }, []);

    // Edición directa en la tabla: se manda el producto COMPLETO con el campo cambiado.
    // (Antes se mandaba solo el campo, y el servidor rechazaba por faltar los obligatorios.)
    const handleCellEdit = useCallback((rowId: number, key: string, newValue: unknown) => {
        const row = productos.find(p => p.id === rowId);
        if (!row) return;

        const valor = typeof newValue === 'string' ? newValue.trim() : newValue;
        if ((key === 'nombreProducto' || key === 'marcaProducto') && !valor) {
            alert('Este campo no puede quedar vacío.');
            return;
        }

        router.put(
            route('producto.update', rowId),
            {
                nombreProducto:             row.nombreProducto,
                marcaProducto:              row.marcaProducto,
                modeloProducto:             row.modeloProducto ?? '',
                descripcionProducto:        row.descripcionProducto ?? '',
                categoria_id:               row.categoria_id ?? '',
                proveedor_id:               row.proveedor_id ?? '',
                almacen_id:                 row.almacen_id ?? '',
                cantidadDisponibleProducto: row.cantidadDisponibleProducto,
                precioBaseProveedor:        row.precioBaseProveedor,
                precioUnitarioProducto:     row.precioUnitarioProducto,
                precioTotal:                row.precioTotal,
                [key]: valor as string,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onError: (errs: Record<string, string>) => {
                    alert(Object.values(errs).flat().join('\n'));
                },
            }
        );
    }, [productos]);

    // ============ COLUMNAS ============
    const columns: Column[] = useMemo(
        () => [
            {
                key: 'id',
                label: 'ID',
                width: 'w-16',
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
                key: 'nombreProducto',
                label: 'Producto',
                editable: true,
                sortable: true,
                filterable: true,
                render: (value, row) => (
                    <div className="flex items-center space-x-2">
                        <Package className="w-4 h-4 text-indigo-400 shrink-0" />
                        <div className="leading-tight">
                            <div className="font-medium text-slate-200">{value}</div>
                            {row.modeloProducto && <div className="text-[10px] text-slate-500">Modelo: {row.modeloProducto}</div>}
                        </div>
                    </div>
                ),
            },
            {
                key: 'marcaProducto',
                label: 'Marca',
                editable: true,
                sortable: true,
                filterable: true,
                width: 'w-32',
                render: (value) => <span className="text-slate-300">{value || '-'}</span>,
            },
            {
                key: 'almacen_nombre',
                label: 'Almacén',
                sortable: true,
                filterable: true,
                width: 'w-32',
                render: (value) => (
                    <span className="text-slate-400">{value || <span className="italic text-slate-600">Sin almacén</span>}</span>
                ),
            },
            {
                key: 'categoria_nombre',
                label: 'Categoría',
                sortable: true,
                filterable: true,
                width: 'w-32',
                render: (value) => (
                    <span className="text-slate-400">{value || <span className="italic text-slate-600">Sin categoría</span>}</span>
                ),
            },
            {
                key: 'precioUnitarioProducto',
                label: 'Precio',
                sortable: true,
                filterable: false,
                width: 'w-32',
                align: 'right',
                render: (value) => (
                    <div className="text-right leading-tight">
                        <div className="text-slate-200 font-medium">${formatMoney(value)}</div>
                        {tasa ? (
                            <div className="text-[10px] text-slate-500">Bs. {formatMoney(Number(value || 0) * tasa)}</div>
                        ) : null}
                    </div>
                ),
            },
            {
                key: 'cantidadDisponibleProducto',
                label: 'Stock',
                sortable: true,
                filterable: false,
                width: 'w-28',
                align: 'center',
                render: (value) => {
                    const n = Number(value || 0);
                    return (
                        <span
                            className={`inline-flex items-center justify-center min-w-[2.5rem] px-2 py-0.5 rounded text-xs font-semibold ${stockCls(n)}`}
                            title={n <= 0 ? 'Agotado' : n <= STOCK_BAJO ? 'Stock bajo' : 'Disponible'}
                        >
                            {n}
                        </span>
                    );
                },
            },
            {
                key: 'activo',
                label: 'Estado',
                width: 'w-28',
                align: 'center',
                sortable: true,
                filterable: false,
                render: (value, row) => {
                    const isActive = value === true || value === 1 || (value as unknown) === '1';
                    return <EstadoToggle productoId={row.id} activo={isActive} />;
                },
            },
            {
                key: 'acciones',
                label: 'Acciones',
                width: 'w-36',
                align: 'center',
                fixed: 'right',
                render: (_value, row) => (
                    <div className="flex justify-center items-center space-x-2">
                        <button
                            className="p-1.5 rounded-md text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 transition-all duration-200 hover:scale-125"
                            title="Editar"
                            onClick={() => openEdit(row)}
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button
                            className="p-1.5 rounded-md text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 transition-all duration-200 hover:scale-125"
                            title="Imágenes"
                            onClick={() => handleImagenes(row.id)}
                        >
                            <Camera className="w-4 h-4" />
                        </button>
                        <button
                            className="p-1.5 rounded-md text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 transition-all duration-200 hover:scale-125"
                            title="Colores"
                            onClick={() => handleColores(row.id)}
                        >
                            <Palette className="w-4 h-4" />
                        </button>
                        <button
                            className="p-1.5 rounded-md text-red-400 hover:bg-red-900/30 transition-all duration-200 hover:scale-125"
                            title="Eliminar"
                            onClick={() => handleDelete(row.id)}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [handleDelete, handleColores, handleImagenes, openEdit, tasa]
    );

    // ============ BULK ACTIONS ============
    const bulkActions = useMemo(
        () => [
            {
                label: 'Eliminar',
                icon: <Trash2 className="w-3 h-3" />,
                variant: 'danger' as const,
                onClick: (selectedIds: number[]) => {
                    if (!confirm(`¿Eliminar ${selectedIds.length} producto(s)?`)) return;
                    router.post(route('producto.bulkDelete'), { ids: selectedIds }, { preserveScroll: true });
                },
            },
        ],
        []
    );

    // ============ RENDER ============
    return (
        <AppLayout>
            <Head title="Productos" />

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
                    <h1 className="text-2xl font-bold text-indigo-400">Gestión de Productos</h1>
                    <p className="text-slate-400 mt-1 text-sm">Administra tu inventario y productos registrados.</p>
                </div>
                <button
                    onClick={openCreate}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium shadow-lg shadow-indigo-900/50"
                >
                    + Nuevo Producto
                </button>
            </div>

            {/* Tabla */}
            <TablaBase
                columns={columns}
                data={productos}
                keyField="id"
                title="Productos Registrados"
                icon={<Package className="w-5 h-5 text-indigo-400" />}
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
                emptyMessage="No hay productos registrados. ¡Crea el primero!"
                searchPlaceholder="Buscar por nombre, marca, categoría..."
                defaultDensity="normal"
            />

            {/* Modal Crear/Editar */}
            <ModalBase
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editing ? 'Editar Producto' : 'Nuevo Producto'}
                headerBgColor="bg-indigo-900"
                size="max-w-3xl"
                submitLabel={processing ? 'Guardando...' : editing ? 'Actualizar' : 'Registrar Producto'}
                onSubmit={handleSubmit}
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-5">
                    <Campo label="Nombre:" required htmlFor="prod-nombre" error={errors.nombreProducto} hint="Cómo lo verás en el inventario y las ventas.">
                        <input
                            id="prod-nombre"
                            type="text"
                            autoFocus
                            value={data.nombreProducto}
                            onChange={(e) => setData('nombreProducto', e.target.value)}
                            placeholder="Ej: Audífonos"
                            className={inputCls(!!errors.nombreProducto)}
                        />
                    </Campo>

                    <Campo label="Marca:" required htmlFor="prod-marca" error={errors.marcaProducto} hint="Fabricante o marca comercial.">
                        <input
                            id="prod-marca"
                            type="text"
                            value={data.marcaProducto}
                            onChange={(e) => setData('marcaProducto', e.target.value)}
                            placeholder="Ej: Sony"
                            className={inputCls(!!errors.marcaProducto)}
                        />
                    </Campo>

                    <Campo label="Modelo:" htmlFor="prod-modelo" error={errors.modeloProducto} hint="Referencia o versión (opcional).">
                        <input
                            id="prod-modelo"
                            type="text"
                            value={data.modeloProducto}
                            onChange={(e) => setData('modeloProducto', e.target.value)}
                            placeholder="Opcional"
                            className={inputCls(!!errors.modeloProducto)}
                        />
                    </Campo>

                    <Campo label="Categoría:" required htmlFor="prod-cat" error={errors.categoria_id}>
                        <select
                            id="prod-cat"
                            value={data.categoria_id}
                            onChange={(e) => setData('categoria_id', e.target.value)}
                            className={inputCls(!!errors.categoria_id)}
                        >
                            <option value="">- Seleccione -</option>
                            {categorias.map((c) => (
                                <option key={c.id} value={c.id}>{c.nombre}</option>
                            ))}
                        </select>
                        {categorias.length === 0 && (
                            <SinOpciones texto="Aún no hay categorías." href={route('categoria.index')} enlace="Crear una" />
                        )}
                    </Campo>

                    <Campo label="Proveedor:" htmlFor="prod-prov" error={errors.proveedor_id} hint="Quién te lo suministra (opcional).">
                        <select
                            id="prod-prov"
                            value={data.proveedor_id}
                            onChange={(e) => setData('proveedor_id', e.target.value)}
                            className={inputCls(!!errors.proveedor_id)}
                        >
                            <option value="">- Seleccione -</option>
                            {proveedores.map((p) => (
                                <option key={p.id} value={p.id}>{p.nombreProveedor}</option>
                            ))}
                        </select>
                    </Campo>

                    <Campo label="Almacén:" required htmlFor="prod-alm" error={errors.almacen_id}>
                        <select
                            id="prod-alm"
                            value={data.almacen_id}
                            onChange={(e) => setData('almacen_id', e.target.value)}
                            className={inputCls(!!errors.almacen_id)}
                        >
                            <option value="">- Seleccione -</option>
                            {almacenes.map((a) => (
                                <option key={a.id} value={a.id}>{a.nombre}</option>
                            ))}
                        </select>
                        {almacenes.length === 0 && (
                            <SinOpciones texto="Aún no hay almacenes." href={route('almacen.index')} enlace="Crear uno" />
                        )}
                    </Campo>

                    <Campo
                        label="Cantidad Disponible:"
                        required
                        htmlFor="prod-cant"
                        error={errors.cantidadDisponibleProducto}
                        hint="Unidades que tienes en existencia."
                    >
                        <input
                            id="prod-cant"
                            type="text"
                            inputMode="numeric"
                            value={data.cantidadDisponibleProducto}
                            onChange={(e) => setData('cantidadDisponibleProducto', e.target.value.replace(/\D/g, ''))}
                            className={inputCls(!!errors.cantidadDisponibleProducto)}
                        />
                    </Campo>

                    <Campo
                        label="Precio Base-Proveedor:"
                        required
                        htmlFor="prod-base"
                        error={errors.precioBaseProveedor}
                        hint="Lo que te cuesta a ti cada unidad."
                    >
                        <input
                            id="prod-base"
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.precioBaseProveedor}
                            onChange={(e) => setData('precioBaseProveedor', e.target.value)}
                            className={inputCls(!!errors.precioBaseProveedor)}
                        />
                    </Campo>

                    <Campo
                        label="Precio Unitario:"
                        required
                        htmlFor="prod-unit"
                        error={errors.precioUnitarioProducto}
                        warn={bajoCosto ? 'Está por debajo de tu costo: venderías con pérdida.' : undefined}
                        hint={margen !== null ? `Margen sobre el costo: ${margen.toFixed(1)}%` : 'Precio de venta por unidad.'}
                    >
                        <input
                            id="prod-unit"
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.precioUnitarioProducto}
                            onChange={(e) => setData('precioUnitarioProducto', e.target.value)}
                            className={`${inputCls(!!errors.precioUnitarioProducto)} ${bajoCosto ? 'border-amber-500' : ''}`}
                        />
                    </Campo>

                    <Campo label="Total:" htmlFor="prod-total" hint="Cantidad × precio unitario, calculado automáticamente.">
                        <input
                            id="prod-total"
                            type="number"
                            value={data.precioTotal}
                            readOnly
                            tabIndex={-1}
                            className="w-full p-2.5 text-sm border border-slate-300 rounded-md bg-slate-100 text-slate-700 focus:outline-none cursor-not-allowed"
                        />
                    </Campo>

                    <Campo label="Descripción:" htmlFor="prod-desc" error={errors.descripcionProducto} className="md:col-span-3">
                        <textarea
                            id="prod-desc"
                            value={data.descripcionProducto}
                            onChange={(e) => setData('descripcionProducto', e.target.value)}
                            placeholder="Descripción detallada del producto..."
                            rows={3}
                            className={`${inputCls(!!errors.descripcionProducto)} resize-none`}
                        />
                    </Campo>
                </div>
            </ModalBase>
        </AppLayout>
    );
}