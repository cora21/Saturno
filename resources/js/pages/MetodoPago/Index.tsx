import React, { useState, useMemo } from 'react';
import { Head, usePage, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts2/AppLayout';
import ModalBase from '@/components/ModalBase';
import {
    Banknote, Smartphone, CreditCard, Wallet, Plus, Pencil, Trash2,
    Image as ImageIcon, Power, Loader2, X, Check
} from 'lucide-react';

// ============ TIPOS ============
interface MetodoPago {
    id: number;
    nombre: string;
    observaciones?: string | null;
    imagen?: string | null;
    icono?: string | null;
    activo: boolean;
}

interface Props {
    metodos: MetodoPago[];
}

interface FlashProps {
    flash?: { success?: string };
    [key: string]: unknown;
}

// ============ MAPA DE ICONOS ============
const ICON_MAP: Record<string, React.ReactNode> = {
    efectivo:        <Banknote className="w-8 h-8" />,
    pago_movil:      <Smartphone className="w-8 h-8" />,
    tarjeta_credito: <CreditCard className="w-8 h-8" />,
    tarjeta_debito:  <CreditCard className="w-8 h-8" />,
    otro:            <Wallet className="w-8 h-8" />,
};

const ICONOS_DISPONIBLES = [
    { value: 'efectivo',        label: 'Efectivo',        icon: <Banknote className="w-4 h-4" /> },
    { value: 'pago_movil',      label: 'Pago Móvil',      icon: <Smartphone className="w-4 h-4" /> },
    { value: 'tarjeta_credito', label: 'Tarjeta Crédito', icon: <CreditCard className="w-4 h-4" /> },
    { value: 'tarjeta_debito',  label: 'Tarjeta Débito',  icon: <CreditCard className="w-4 h-4" /> },
    { value: 'otro',            label: 'Otro',            icon: <Wallet className="w-4 h-4" /> },
];

// ============ COMPONENTE PRINCIPAL ============
export default function Index({ metodos }: Props) {
    const { flash } = usePage<FlashProps>().props;
    const [showFlash, setShowFlash] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState<MetodoPago | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    // ============ FORMULARIO ============
    const { data, setData, post, put, processing, errors, reset, forceFormData } = useForm({
        nombre: '',
        observaciones: '',
        icono: 'otro',
        imagen: null as File | null,
        _method: 'post' as 'post' | 'put',
    });

    const openCreate = () => {
        setEditing(null);
        reset();
        setPreviewUrl(null);
        setIsModalOpen(true);
    };

    const openEdit = (m: MetodoPago) => {
        setEditing(m);
        setData({
            nombre: m.nombre,
            observaciones: m.observaciones ?? '',
            icono: m.icono ?? 'otro',
            imagen: null,
            _method: 'put',
        });
        setPreviewUrl(null);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
        setPreviewUrl(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        setData('imagen', file);
        if (file) setPreviewUrl(URL.createObjectURL(file));
        else setPreviewUrl(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        forceFormData();
        if (editing) {
            put(route('metodoPago.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('metodoPago.store'), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDelete = (m: MetodoPago) => {
        if (!confirm(`¿Eliminar el método «${m.nombre}»?`)) return;
        router.delete(route('metodoPago.destroy', m.id), { preserveScroll: true });
    };

    const handleToggle = (m: MetodoPago) => {
        router.patch(route('metodoPago.toggleActivo', m.id), {}, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    // ============ RENDER ============
    return (
        <AppLayout>
            <Head title="Métodos de Pago" />

            {showFlash && flash?.success && (
                <div className="mb-4 p-4 bg-green-900/50 border border-green-700 rounded-lg text-green-200 flex items-center justify-between">
                    <span>{flash.success}</span>
                    <button onClick={() => setShowFlash(false)} className="text-green-400 hover:text-green-200 text-xl leading-none">×</button>
                </div>
            )}

            {/* Encabezado */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-indigo-400">Métodos de Pago</h1>
                    <p className="text-slate-400 mt-1 text-sm">Administra las formas de pago disponibles para la facturación.</p>
                </div>
                <button
                    onClick={openCreate}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium shadow-lg shadow-indigo-900/50 flex items-center space-x-2"
                >
                    <Plus className="w-4 h-4" />
                    <span>Nuevo Método</span>
                </button>
            </div>

            {/* Grid de tarjetas */}
            {metodos.length === 0 ? (
                <div className="bg-slate-900 border border-dashed border-slate-700 rounded-xl p-12 text-center">
                    <Wallet className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400 mb-4">Aún no tienes métodos de pago registrados.</p>
                    <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium">
                        Crear el primero
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {metodos.map((m) => {
                        const icono = m.icono && ICON_MAP[m.icono] ? ICON_MAP[m.icono] : ICON_MAP.otro;
                        return (
                            <div
                                key={m.id}
                                className={`group relative bg-slate-900 border rounded-xl p-5 flex flex-col items-center text-center transition-all ${
                                    m.activo
                                        ? 'border-slate-800 hover:border-indigo-600/60 hover:shadow-lg hover:shadow-indigo-900/20'
                                        : 'border-slate-800/50 opacity-60'
                                }`}
                            >
                                {/* Badge inactivo */}
                                {!m.activo && (
                                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] uppercase font-bold bg-red-900/50 text-red-300 border border-red-700/50 rounded">
                                        Inactivo
                                    </span>
                                )}

                                {/* Imagen o icono */}
                                <div className="w-20 h-20 mb-3 rounded-xl bg-slate-800/60 border border-slate-700 flex items-center justify-center overflow-hidden">
                                    {m.imagen ? (
                                        <img
                                            src={`/storage/${m.imagen}`}
                                            alt={m.nombre}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-indigo-400">{icono}</span>
                                    )}
                                </div>

                                {/* Nombre */}
                                <h3 className="font-bold text-slate-100 text-sm mb-1 leading-tight">
                                    {m.nombre}
                                </h3>

                                {/* Observaciones */}
                                {m.observaciones && (
                                    <p className="text-xs text-slate-500 line-clamp-2 min-h-[2rem]">
                                        {m.observaciones}
                                    </p>
                                )}

                                {/* Acciones */}
                                <div className="flex items-center space-x-1 mt-3">
                                    <button
                                        onClick={() => handleToggle(m)}
                                        title={m.activo ? 'Desactivar' : 'Activar'}
                                        className={`p-1.5 rounded-md transition-colors ${
                                            m.activo
                                                ? 'text-green-400 hover:bg-green-900/30'
                                                : 'text-red-400 hover:bg-red-900/30'
                                        }`}
                                    >
                                        <Power className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        onClick={() => openEdit(m)}
                                        title="Editar"
                                        className="p-1.5 rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(m)}
                                        title="Eliminar"
                                        className="p-1.5 rounded-md text-red-400 hover:bg-red-900/30 transition-colors"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal */}
            <ModalBase
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editing ? 'Editar Método de Pago' : 'Nuevo Método de Pago'}
                headerBgColor="bg-indigo-900"
                size="max-w-lg"
                submitLabel={processing ? 'Guardando...' : (editing ? 'Actualizar' : 'Crear Método')}
                onSubmit={handleSubmit}
            >
                <div className="space-y-4">
                    {/* Nombre */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">
                            Nombre <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.nombre}
                            onChange={(e) => setData('nombre', e.target.value)}
                            placeholder="Ej: Zelle, Binance, Pago Móvil..."
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.nombre ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.nombre && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.nombre}</p>}
                    </div>

                    {/* Observaciones */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">Observaciones</label>
                        <input
                            type="text"
                            value={data.observaciones}
                            onChange={(e) => setData('observaciones', e.target.value)}
                            placeholder="Breve descripción (opcional)"
                            className="w-full p-2.5 text-sm border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Icono */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">Icono (si no subes imagen)</label>
                        <div className="grid grid-cols-5 gap-2">
                            {ICONOS_DISPONIBLES.map((ic) => (
                                <button
                                    key={ic.value}
                                    type="button"
                                    onClick={() => setData('icono', ic.value)}
                                    className={`flex flex-col items-center gap-1 p-2 rounded-md border text-xs transition-colors ${
                                        data.icono === ic.value
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                                    }`}
                                >
                                    {ic.icon}
                                    <span className="text-[10px] leading-tight">{ic.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Imagen */}
                    <div>
                        <label className="block text-slate-900 text-sm font-bold mb-1">Imagen (opcional)</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="block w-full text-xs text-slate-900 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500"
                        />
                        {(previewUrl || editing?.imagen) && (
                            <div className="mt-3 flex items-center space-x-3">
                                <img
                                    src={previewUrl ?? `/storage/${editing?.imagen}`}
                                    alt="Vista previa"
                                    className="w-20 h-20 rounded-lg object-cover border border-slate-300"
                                />
                                <span className="text-xs text-slate-500">
                                    {previewUrl ? 'Nueva imagen seleccionada' : 'Imagen actual'}
                                </span>
                            </div>
                        )}
                        {errors.imagen && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.imagen}</p>}
                    </div>
                </div>
            </ModalBase>
        </AppLayout>
    );
}