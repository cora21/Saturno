import React from 'react';
import { useForm, usePage } from '@inertiajs/react';
import AppLayout from '../../layouts2/AppLayout';
import { Download, Database, CheckCircle, AlertCircle } from 'lucide-react';

// Definimos el tipo de las propiedades que vienen del backend (flash messages)
interface PageProps {
    flash?: {
        success?: string;
        error?: string;
    };
}

export default function ConfiguracionGeneral() {
    // usePage nos permite acceder a los mensajes de sesión (flash) de Laravel
    const { flash } = usePage<PageProps>().props;
    
    // useForm para hacer el POST sin recargar la página
    const { post, processing } = useForm({});

    const handleBackup = () => {
        post(route('configuracionGeneral.backup'), {
            preserveScroll: true, // Mantiene la posición del scroll
        });
    };

    return (
        <AppLayout>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm max-w-3xl mx-auto">
                
                {/* Encabezado */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-indigo-500/10 rounded-lg">
                        <Database className="h-8 w-8 text-indigo-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-indigo-400">Configuración General</h1>
                        <p className="text-slate-400 text-sm mt-1">
                            Administra las configuraciones del sistema y realiza copias de seguridad.
                        </p>
                    </div>
                </div>

                {/* Mensaje de Éxito */}
                {flash?.success && (
                    <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                        <div>
                            <h3 className="text-emerald-400 font-medium">¡Éxito!</h3>
                            <p className="text-emerald-300/80 text-sm">{flash.success}</p>
                        </div>
                    </div>
                )}

                {/* Mensaje de Error */}
                {flash?.error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                        <div>
                            <h3 className="text-red-400 font-medium">Error</h3>
                            <p className="text-red-300/80 text-sm">{flash.error}</p>
                        </div>
                    </div>
                )}

                {/* Tarjeta de Acción de Backup */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                    <h2 className="text-lg font-semibold text-slate-100 mb-2">Copia de Seguridad de la Base de Datos</h2>
                    <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                        Genera un archivo <code className="bg-slate-900 px-1.5 py-0.5 rounded text-indigo-300 text-xs">.sql</code> con toda la información actual de tu base de datos. 
                        El archivo se guardará automáticamente en la carpeta: <br />
                        <code className="bg-slate-900 px-1.5 py-0.5 rounded text-indigo-300 text-xs mt-1 inline-block">storage/app/backups</code>
                    </p>

                    <button
                        type="button"
                        onClick={handleBackup}
                        disabled={processing}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-all shadow-lg shadow-indigo-500/20"
                    >
                        {processing ? (
                            <>
                                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Generando backup, por favor espera...
                            </>
                        ) : (
                            <>
                                <Download className="h-4 w-4" />
                                Generar Backup Ahora
                            </>
                        )}
                    </button>
                </div>

            </div>
        </AppLayout>
    );
}