import React, { useState, useMemo, useEffect } from 'react';
import { Head, usePage, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts2/AppLayout';
import ModalBase from '@/components/ModalBase';
import {
    Banknote, Smartphone, CreditCard, Wallet, Plus, Pencil, Trash2,
    Power, Search, X, Check, AlertTriangle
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
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

type Estado = 'todos' | 'activos' | 'inactivos';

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

    // Mensaje flotante: aparece con cada respuesta del servidor y se oculta solo
    const [aviso, setAviso] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
    useEffect(() => {
        if (flash?.success) setAviso({ kind: 'ok', msg: flash.success });
        else if (flash?.error) setAviso({ kind: 'err', msg: flash.error });
        else return;
        const t = setTimeout(() => setAviso(null), 4000);
        return () => clearTimeout(t);
    }, [flash]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState<MetodoPago | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [fileKey, setFileKey] = useState(0);   // para vaciar el <input type="file">

    // Búsqueda y filtro
    const [q, setQ] = useState('');
    const [estado, setEstado] = useState<Estado>('todos');

    // ============ FORMULARIO ============
    // IMPORTANTE: al editar se envía por POST con _method = 'put'.
    // Laravel no lee archivos en un PUT real, por eso antes no guardaba.
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        nombre: '',
        observaciones: '',
        icono: 'otro',
        imagen: null as File | null,
        quitar_imagen: 0 as 0 | 1,
        _method: 'post' as 'post' | 'put',
    });

    // Libera la URL temporal de la vista previa
    useEffect(() => {
        return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
    }, [previewUrl]);

    const openCreate = () => {
        setEditing(null);
        reset();
        clearErrors();
        setPreviewUrl(null);
        setFileKey(k => k + 1);
        setIsModalOpen(true);
    };

    const openEdit = (m: MetodoPago) => {
        setEditing(m);
        clearErrors();
        setData({
            nombre: m.nombre,
            observaciones: m.observaciones ?? '',
            icono: m.icono ?? 'otro',
            imagen: null,
            quitar_imagen: 0,
            _method: 'put',
        });
        setPreviewUrl(null);
        setFileKey(k => k + 1);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
        clearErrors();
        setPreviewUrl(null);
        setFileKey(k => k + 1);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        setData(d => ({ ...d, imagen: file, quitar_imagen: file ? 0 : d.quitar_imagen }));
        setPreviewUrl(file ? URL.createObjectURL(file) : null);
    };

    const handleSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => closeModal(),
        };

        // Crear y editar van por POST; al editar, _method:'put' le dice a Laravel que es una actualización
        if (editing) post(route('metodoPago.update', editing.id), options);
        else post(route('metodoPago.store'), options);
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

    // ============ FILTRADO ============
    const visibles = useMemo(() => {
        const term = q.trim().toLowerCase();
        return metodos.filter(m => {
            if (estado === 'activos' && !m.activo) return false;
            if (estado === 'inactivos' && m.activo) return false;
            if (!term) return true;
            return m.nombre.toLowerCase().includes(term) || (m.observaciones ?? '').toLowerCase().includes(term);
        });
    }, [metodos, q, estado]);

    const totalActivos = metodos.filter(m => m.activo).length;

    // ============ RENDER ============
    return (
        <AppLayout>
            <Head title="Métodos de Pago" />

            {/* Aviso flotante */}
            {aviso && (
                <div
                    className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm shadow-lg ${
                        aviso.kind === 'ok'
                            ? 'bg-emerald-950 border-emerald-700 text-emerald-200'
                            : 'bg-red-950 border-red-700 text-red-200'
                    }`}
                >
                    {aviso.kind === 'ok' ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    {aviso.msg}
                    <button onClick={() => setAviso(null)} className="ml-2 opacity-70 hover:opacity-100">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Encabezado */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm flex justify-between items-center mb-4">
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

            {/* Barra de búsqueda y filtro */}
            {metodos.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 mb-4">
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            value={q}
                            onChange={e => setQ(e.target.value)}
                            placeholder="Buscar método…"
                            className="pl-9 pr-3 py-2 w-64 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                        />
                    </div>
                    <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                        {(['todos', 'activos', 'inactivos'] as Estado[]).map(e => (
                            <button
                                key={e}
                                onClick={() => setEstado(e)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                                    estado === e ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {e}
                            </button>
                        ))}
                    </div>
                    <span className="text-xs text-slate-500">
                        {totalActivos} activo{totalActivos !== 1 ? 's' : ''} de {metodos.length}
                    </span>
                </div>
            )}

            {/* Grid de tarjetas */}
            {metodos.length === 0 ? (
                <div className="bg-slate-900 border border-dashed border-slate-700 rounded-xl p-12 text-center">
                    <Wallet className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400 mb-4">Aún no tienes métodos de pago registrados.</p>
                    <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium">
                        Crear el primero
                    </button>
                </div>
            ) : visibles.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
                    Ningún método coincide con la búsqueda.
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {visibles.map((m) => {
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
                                {!m.activo && (
                                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] uppercase font-bold bg-red-900/50 text-red-300 border border-red-700/50 rounded">
                                        Inactivo
                                    </span>
                                )}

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

                                <h3 className="font-bold text-slate-100 text-sm mb-1 leading-tight">{m.nombre}</h3>

                                {m.observaciones && (
                                    <p className="text-xs text-slate-500 line-clamp-2 min-h-[2rem]">{m.observaciones}</p>
                                )}

                                <div className="flex items-center space-x-1 mt-3">
                                    <button
                                        onClick={() => handleToggle(m)}
                                        title={m.activo ? 'Desactivar' : 'Activar'}
                                        className={`p-1.5 rounded-md transition-colors ${
                                            m.activo ? 'text-green-400 hover:bg-green-900/30' : 'text-red-400 hover:bg-red-900/30'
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
                            autoFocus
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
                            className={`w-full p-2.5 text-sm border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.observaciones ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        {errors.observaciones && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.observaciones}</p>}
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
                        <label className="block text-slate-900 text-sm font-bold mb-1">Imagen (opcional · máx. 2 MB)</label>
                        <input
                            key={fileKey}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleFileChange}
                            className="block w-full text-xs text-slate-900 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500"
                        />

                        {(previewUrl || (editing?.imagen && !data.quitar_imagen)) && (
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

                        {editing?.imagen && !previewUrl && (
                            <label className="mt-2 flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.quitar_imagen === 1}
                                    onChange={(e) => setData('quitar_imagen', e.target.checked ? 1 : 0)}
                                    className="w-3.5 h-3.5 accent-indigo-600"
                                />
                                Quitar la imagen actual (volverá a usar el icono)
                            </label>
                        )}

                        {errors.imagen && <p className="mt-1 text-xs text-red-600 font-semibold">{errors.imagen}</p>}
                    </div>
                </div>
            </ModalBase>
        </AppLayout>
    );
}