import React from 'react';
import AppLayout from '../layouts2/AppLayout'; // 1. Importas el layout apuntando a tu carpeta

export default function Principal() {
    return (
        /* 2. Envuelves TODO el contenido dentro de la etiqueta del Layout */
        <AppLayout>
            
            {/* 3. Aquí tiras el código propio de esta pantalla */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
                <h1 className="text-2xl font-bold text-indigo-400">Panel Principal</h1>
                <p className="text-slate-400 mt-1 text-sm">
                    Bienvenido a Saturno. Aquí tendrás el control general del sistema.
                </p>
            </div>

            <div className="mt-6 text-slate-500 text-xs">
                El ancho de la pantalla está optimizado para tus reportes y salidas.
            </div>

        </AppLayout>
    );
}