import React from 'react';
import AppLayout from '../../layouts2/AppLayout'; // 👈 Con dos '../../' subes dos carpetas

// 1. Definimos qué datos entran al componente (TypeScript)
interface MetodoPagoProps {
    metPago: any[]; // Luego puedes definir bien sus campos (id, nombre, etc.)
}

// 2. Recibimos 'metPago' entre las llaves de la función
export default function MetodoPago({ metPago }: MetodoPagoProps) {
    
    // Puedes meter este console.log para ver en la consola del navegador si te están llegando los métodos de pago de la BD
    console.log("Métodos de pago recibidos:", metPago);
    
    return (
        <AppLayout>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
                <h1 className="text-2xl font-bold text-indigo-400">Panel Principal de Métodos de Pago</h1>
                <p className="text-slate-400 mt-1 text-sm">
                    Bienvenido a Saturno. Aquí tendrás el control de tus métodos de pago.
                </p>
                
                {/* Aquí ya podrías hacer un metPago.map() para listarlos más adelante */}
            </div>
        </AppLayout>
    );
}