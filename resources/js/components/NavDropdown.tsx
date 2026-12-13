import React, { useState, useRef, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';

export interface NavDropdownItem {
    label: string;
    href: string;
    // Si quieres que sea un link de Inertia con método (ej: logout), agrega method
    method?: 'get' | 'post' | 'put' | 'patch' | 'delete';
    // Icono opcional
    icon?: React.ReactNode;
}

interface NavDropdownProps {
    label: string;
    items: NavDropdownItem[];
    // Para resaltar el dropdown si la ruta actual está dentro
    activePattern?: string;
}

export default function NavDropdown({ label, items, activePattern }: NavDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    // Cerrar al hacer clic fuera
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Cerrar con Escape
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        if (isOpen) document.addEventListener('keydown', handleEsc);
        return () => document.removeEventListener('keydown', handleEsc);
    }, [isOpen]);

    // ¿Está activa alguna ruta del dropdown?
    const isActive = activePattern
        ? window.location.pathname.startsWith(activePattern)
        : false;

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-colors ${isActive
                        ? 'bg-slate-800 text-slate-200'
                        : 'hover:bg-slate-800 hover:text-slate-200'
                    }`}
                aria-haspopup="true"
                aria-expanded={isOpen}
            >
                <span>{label}</span>
                <ChevronDown
                    className={`w-3 h-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                        }`}
                />
            </button>

            {isOpen && (
                <div className="absolute left-0 mt-1 w-52 bg-slate-900 border border-slate-800 rounded-lg shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                    {items.map((item, idx) => (
                        <Link
                            key={idx}
                            href={item.href}
                            method={item.method}
                            as={item.method ? 'button' : 'a'}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center space-x-2 w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors"
                        >
                            <span>{item.label}</span>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}