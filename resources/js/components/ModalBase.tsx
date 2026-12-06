import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

// 1. Definimos las "etiquetas" (Props) que vas a poder personalizar
interface ModalBaseProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;               // El título del modal
    headerBgColor?: string;       // Color de fondo del título (clases de Tailwind)
    size?: string;                // Tamaño del modal (ej. max-w-md, max-w-2xl)
    children: ReactNode;          // ¡Aquí va el contenido dinámico (los "...")!
    showFooter?: boolean;         // ¿Mostramos los botones de abajo?
    onSubmit?: () => void;        // ¿Qué pasa al dar clic en Guardar?
    submitLabel?: string;         // Texto del botón de guardar
}

// 2. El componente con sus valores por defecto
export default function ModalBase({
    isOpen,
    onClose,
    title = "Título por defecto",
    headerBgColor = "bg-slate-900", // Por defecto, fondo oscuro
    size = "max-w-md",              // Por defecto, tamaño mediano
    children,                       // El contenido que le inyectes
    showFooter = true,              // Por defecto mostramos el footer
    onSubmit,
    submitLabel = "Guardar",
}: ModalBaseProps) {
    
    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Fondo oscuro de atrás */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/70 z-40"
                    />

                    {/* Contenedor del Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        // 👇 AQUÍ definimos que el fondo general es BLANCO
                        className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full ${size} bg-white rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[90vh]`}
                    >
                        
                        {/* ENCABEZADO (Color personalizable) */}
                        <div className={`flex items-center justify-between p-4 ${headerBgColor} text-white shrink-0`}>
                            <h2 className="text-lg font-bold truncate">
                                {title}
                            </h2>
                            <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* MEDIO / CONTENIDO (Fondo Blanco como pediste) */}
                        <div className="flex-1 p-6 bg-white text-slate-800 overflow-y-auto">
                            {/* 👇 Aquí se renderiza lo que tú le pases desde afuera */}
                            {children}
                        </div>

                        {/* PIE DE PÁGINA (Botones) */}
                        {showFooter && (
                            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end space-x-2 shrink-0">
                                <button
                                    onClick={onClose}
                                    className="px-4 py-2 text-sm bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={onSubmit || onClose}
                                    className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-md transition-colors font-medium"
                                >
                                    {submitLabel}
                                </button>
                            </div>
                        )}

                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}