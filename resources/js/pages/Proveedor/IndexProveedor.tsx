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

// ============ DOCUMENTO DE IDENTIDAD ============
interface TipoDoc {
    value: string;
    label: string;
    hint: string;
    placeholder: string;
    nacionalidad: string;
}

const TIPOS_DOC: TipoDoc[] = [
    { value: 'J', label: 'J - Jurídico',  hint: 'Si es una empresa ingrese RIF: 8 dígitos y el verificador.', placeholder: '12345678-9', nacionalidad: 'Venezolano' },
    { value: 'G', label: 'G - Gobierno',  hint: 'RIF de ente gubernamental: 8 dígitos y el verificador.',     placeholder: '12345678-9', nacionalidad: 'Venezolano' },
    { value: 'C', label: 'C - Comunal',   hint: 'RIF de consejo comunal: 8 dígitos y el verificador.',        placeholder: '12345678-9', nacionalidad: 'Venezolano' },
    { value: 'V', label: 'V - Venezolano', hint: 'Cédula de venezolano: de 6 a 8 dígitos.',                    placeholder: '12345678',   nacionalidad: 'Venezolano' },
    { value: 'E', label: 'E - Extranjero', hint: 'Cédula de extranjero: de 6 a 8 dígitos.',                    placeholder: '12345678',   nacionalidad: 'Extranjero' },
    { value: 'P', label: 'P - Pasaporte',  hint: 'Pasaporte: letras y números, de 5 a 12 caracteres.',         placeholder: 'AB123456',   nacionalidad: 'Extranjero' },
];

const tipoDoc = (v: string) => TIPOS_DOC.find(t => t.value === v) ?? TIPOS_DOC[0];

const formatDocNum = (tipo: string, raw: string): string => {
    if (tipo === 'P') return raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12);
    const digits = raw.replace(/\D/g, '');
    if (tipo === 'V' || tipo === 'E') return digits.slice(0, 8);
    const d = digits.slice(0, 9);
    return d.length > 8 ? `${d.slice(0, 8)}-${d.slice(8)}` : d;
};

const validarDoc = (tipo: string, num: string): string | null => {
    if (!num) return 'El documento de identidad es obligatorio.';
    if (tipo === 'V' || tipo === 'E') return /^\d{6,8}$/.test(num) ? null : 'La cédula debe tener entre 6 y 8 dígitos.';
    if (tipo === 'P') return /^[A-Z0-9]{5,12}$/.test(num) ? null : 'El pasaporte debe tener entre 5 y 12 caracteres.';
    return /^\d{8}-\d$/.test(num) ? null : 'El RIF debe tener 8 dígitos y un verificador (ej. 12345678-9).';
};

const parseDoc = (valor: string): { tipo: string; num: string } => {
    const v = (valor ?? '').trim().toUpperCase();
    const m = v.match(/^([A-Z])[-.\s]*(.*)$/);
    if (m && TIPOS_DOC.some(t => t.value === m[1])) {
        return { tipo: m[1], num: formatDocNum(m[1], m[2]) };
    }
    const digits = v.replace(/\D/g, '');
    const tipo = digits.length > 8 ? 'J' : 'V';
    return { tipo, num: formatDocNum(tipo, v) };
};

const validarTelefono = (tel: string): string | null => {
    const digits = tel.replace(/\D/g, '');
    if (!tel.trim()) return 'El teléfono es obligatorio.';
    if (digits.length < 7 || digits.length > 15) return 'Ingresa un número de teléfono válido (entre 7 y 15 dígitos).';
    return null;
};

// ============ PIEZAS DE FORMULARIO ============
const inputCls = (hasError?: boolean) =>
    `w-full p-2.5 text-sm border rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
        hasError ? 'border-red-500' : 'border-slate-300'
    }`;

function Campo({ label, required, error, hint, className = '', htmlFor, children }: {
    label: string; required?: boolean; error?: string; hint?: string; className?: string; htmlFor?: string; children: React.ReactNode;
}) {
    return (
        <div className={className}>
            <label htmlFor={htmlFor} className="block text-slate-900 text-sm font-bold mb-1">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            {children}
            {error ? (
                <p className="mt-1 text-xs text-red-600 font-semibold">{error}</p>
            ) : hint ? (
                <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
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

    const [docTipo, setDocTipo] = useState('J');
    const [docNum, setDocNum] = useState('');

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm<{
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

    // Errores locales del front (validaciones del navegador)
    const [localErrors, setLocalErrors] = useState<Partial<Record<keyof typeof data, string>>>({});

    // Helper: combinamos errores del servidor + locales
    const err = (field: keyof typeof data) => localErrors[field] ?? errors[field];

    // Limpiar error local de un campo específico
    const clearLocal = (field: keyof typeof data) => {
        if (localErrors[field]) {
            setLocalErrors(prev => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    useEffect(() => {
        if (flash?.success || flash?.error) {
            setShowFlash(true);
            const t = setTimeout(() => setShowFlash(false), 5000);
            return () => clearTimeout(t);
        }
    }, [flash]);

    // ============ DOCUMENTO ============
    const aplicarDoc = (tipo: string, num: string) => {
        const limpio = formatDocNum(tipo, num);
        setDocTipo(tipo);
        setDocNum(limpio);
        setData('rif_cedula', limpio ? `${tipo}-${limpio}` : '');
        clearLocal('rif_cedula');
        if (errors.rif_cedula) clearErrors('rif_cedula');
    };

    const cambiarTipoDoc = (tipo: string) => {
        aplicarDoc(tipo, docNum);
        if (!data.nacionalidad) setData('nacionalidad', tipoDoc(tipo).nacionalidad);
    };

    // ============ HANDLERS ============
    const openCreate = () => {
        setEditing(null);
        reset();
        clearErrors();
        setLocalErrors({});
        setDocTipo('J');
        setDocNum('');
        setIsModalOpen(true);
    };

    const openEdit = useCallback((p: Proveedor) => {
        const { tipo, num } = parseDoc(p.rif_cedula ?? '');
        setEditing(p);
        clearErrors();
        setLocalErrors({});
        setDocTipo(tipo);
        setDocNum(num);
        setData({
            nombreProveedor:    p.nombreProveedor ?? '',
            telefonoProveedor:  p.telefonoProveedor ?? '',
            emailProveedor:     p.emailProveedor ?? '',
            rif_cedula:         num ? `${tipo}-${num}` : '',
            direccionProveedor: p.direccionProveedor ?? '',
            nacionalidad:       p.nacionalidad ?? '',
        });
        setIsModalOpen(true);
    }, [setData, clearErrors]);

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        reset();
        clearErrors();
        setLocalErrors({});
        setDocTipo('J');
        setDocNum('');
    };

    const handleSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (processing) return;

        setLocalErrors({});

        const errDoc = validarDoc(docTipo, docNum);
        const errTel = validarTelefono(data.telefonoProveedor);

        if (errDoc || errTel) {
            setLocalErrors({
                ...(errDoc ? { rif_cedula: errDoc } : {}),
                ...(errTel ? { telefonoProveedor: errTel } : {}),
            });
            return;
        }

        const options = { preserveScroll: true, onSuccess: () => closeModal() };
        if (editing) put(route('proveedor.update', editing.id), options);
        else post(route('proveedor.store'), options);
    };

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
        let valor = newValue as string;

        if (key === 'rif_cedula') {
            const { tipo, num } = parseDoc(String(newValue ?? ''));
            const err = validarDoc(tipo, num);
            if (err) { alert(err); return; }
            valor = `${tipo}-${num}`;
        }
        if (key === 'telefonoProveedor') {
            const err = validarTelefono(String(newValue ?? ''));
            if (err) { alert(err); return; }
        }

        router.put(
            route('proveedor.update', rowId),
            { [key]: valor },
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

    const tipoActual = tipoDoc(docTipo);
    const nacionalidades = ['Venezolano', 'Extranjero'];
    if (data.nacionalidad && !nacionalidades.includes(data.nacionalidad)) nacionalidades.push(data.nacionalidad);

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

            <ModalBase
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editing ? 'Editar Proveedor' : 'Registro de un nuevo Proveedor'}
                headerBgColor="bg-indigo-900"
                size="max-w-2xl"
                submitLabel={processing ? 'Guardando...' : editing ? 'Actualizar' : 'Registrar Proveedor'}
                onSubmit={handleSubmit}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
                    <Campo
                        label="Nombre de la empresa:"
                        required
                        htmlFor="prov-nombre"
                        error={err('nombreProveedor')}
                        hint="Razón social o nombre comercial, tal como aparece en sus facturas."
                        className="md:col-span-2"
                    >
                        <input
                            id="prov-nombre"
                            type="text"
                            autoFocus
                            value={data.nombreProveedor}
                            onChange={(e) => {
                                setData('nombreProveedor', e.target.value);
                                clearLocal('nombreProveedor');
                            }}
                            placeholder="Ej: Distribuidora El Sol, C.A."
                            className={inputCls(!!err('nombreProveedor'))}
                        />
                    </Campo>

                    <Campo
                        label="Documento de identidad:"
                        required
                        htmlFor="prov-doc"
                        error={err('rif_cedula')}
                        hint={tipoActual.hint}
                    >
                        <div
                            className={`flex rounded-md border bg-white focus-within:ring-2 focus-within:ring-indigo-500 ${
                                err('rif_cedula') ? 'border-red-500' : 'border-slate-300'
                            }`}
                        >
                            <select
                                value={docTipo}
                                onChange={(e) => cambiarTipoDoc(e.target.value)}
                                title="Tipo de documento"
                                className="w-[8.5rem] shrink-0 bg-slate-50 border-0 border-r border-slate-300 rounded-l-md px-2 text-sm text-slate-900 focus:outline-none focus:ring-0 cursor-pointer"
                            >
                                {TIPOS_DOC.map(t => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                            <input
                                id="prov-doc"
                                type="text"
                                inputMode={docTipo === 'P' ? 'text' : 'numeric'}
                                value={docNum}
                                onChange={(e) => aplicarDoc(docTipo, e.target.value)}
                                placeholder={tipoActual.placeholder}
                                className="flex-1 min-w-0 p-2.5 text-sm text-slate-900 bg-transparent rounded-r-md focus:outline-none font-mono"
                            />
                        </div>
                    </Campo>

                    <Campo
                        label="Número Telf.:"
                        required
                        htmlFor="prov-tel"
                        error={err('telefonoProveedor')}
                        hint="Ej: 0412-1234567. Puedes incluir el código de país (+58)."
                    >
                        <input
                            id="prov-tel"
                            type="tel"
                            value={data.telefonoProveedor}
                            onChange={(e) => {
                                setData('telefonoProveedor', e.target.value.replace(/[^\d+\-\s()]/g, ''));
                                clearLocal('telefonoProveedor');
                                if (errors.telefonoProveedor) clearErrors('telefonoProveedor');
                            }}
                            placeholder="0412-1234567"
                            className={inputCls(!!err('telefonoProveedor'))}
                        />
                    </Campo>

                    <Campo
                        label="Correo Electrónico:"
                        htmlFor="prov-email"
                        error={err('emailProveedor')}
                        hint="ejemplo@ejemplo.com"
                    >
                        <input
                            id="prov-email"
                            type="email"
                            value={data.emailProveedor}
                            onChange={(e) => {
                                setData('emailProveedor', e.target.value);
                                clearLocal('emailProveedor');
                            }}
                            placeholder="proveedor@ejemplo.com"
                            className={inputCls(!!err('emailProveedor'))}
                        />
                    </Campo>
                    
                    <Campo
                        label="Dirección Corta:"
                        htmlFor="prov-dir"
                        error={err('direccionProveedor')}
                        hint="Dirección fiscal o de despacho (opcional)."
                        className="md:col-span-2"
                    >
                        <textarea
                            id="prov-dir"
                            value={data.direccionProveedor}
                            onChange={(e) => {
                                setData('direccionProveedor', e.target.value);
                                clearLocal('direccionProveedor');
                            }}
                            placeholder="Av. Principal, Edificio Central, Caracas"
                            rows={3}
                            className={`${inputCls(!!err('direccionProveedor'))} resize-none`}
                        />
                    </Campo>
                </div>
            </ModalBase>
        </AppLayout>
    );
}