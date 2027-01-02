import React, { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import NavDropdown, { NavDropdownItem } from '@/components/NavDropdown';
import FlashToaster from '@/components/FlashToaster';

interface Props {
    children: React.ReactNode;
}

// Enlace del menú: se resalta cuando estás en esa sección
function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
    const { url } = usePage();
    const origen = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const path = new URL(href, origen).pathname;
    const activo = url === path || url.startsWith(path + '/') || url.startsWith(path + '?');

    return (
        <Link
            href={href}
            className={`px-2.5 py-1 rounded-md transition-colors ${
                activo ? 'bg-slate-800 text-slate-100' : 'hover:bg-slate-800 hover:text-slate-200'
            }`}
        >
            {children}
        </Link>
    );
}

export default function AppLayout({ children }: Props) {
    const [isOpen, setIsOpen] = useState(false);

    // ============ ENLACES DEL MENÚ ============
    const enlaces = [
        { label: 'Inicio',          href: '/principal' },
        { label: 'Productos',       href: route('producto.index') },
        { label: 'Almacenes',       href: route('almacen.index') },
        { label: 'Proveedores',     href: route('proveedor.index') },
        { label: 'Métodos de Pago', href: route('metodoPago.index') },
        { label: 'Categorías',      href: route('categoria.index') },
    ];

    // ============ ITEMS DEL DROPDOWN CONTABILIDAD ============
    const contabilidadItems: NavDropdownItem[] = [
        { label: 'Libro de Ventas',  href: '/contabilidad/libro-ventas' },
        { label: 'Libro de Compras', href: '/contabilidad/libro-compras' },
        { label: 'Retención IVA',    href: '/contabilidad/retencion-iva' },
        { label: 'Retención ISLR',   href: '/contabilidad/retencion-islr' },
    ];

    return (
        <div className="min-h-screen flex flex-col bg-slate-200 text-slate-100">

            {/* NAV */}
            <nav className="w-full h-8 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between sticky top-0 z-50">

                {/* Lado Izquierdo */}
                <div className="flex items-center space-x-4">

                    {/* 🪐 Logo Saturno */}
                    <Link
                        href="/principal"
                        className="text-indigo-400 hover:text-indigo-300 transition-colors"
                        title="Saturno Home"
                    >
                        <svg
                            className="w-6 h-6"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M9 4v11" />
                            <path d="M6.5 7.5h5.5" />
                            <path d="M9 11.5a4.2 4.2 0 1 1 5.8 3.9c-1.8.8-2.8 2.4-2.3 4.6" />
                        </svg>
                    </Link>

                    {/* Links del nav */}
                    <div className="hidden md:flex items-center space-x-0.5 font-semibold text-xs text-slate-400">
                        {enlaces.map(e => (
                            <NavLink key={e.href} href={e.href}>{e.label}</NavLink>
                        ))}

                        {/* 👇 DROPDOWN CONTABILIDAD */}
                        <NavDropdown
                            label="Contabilidad"
                            items={contabilidadItems}
                            activePattern="/contabilidad"
                        />

                        <NavLink href={route('configuracionGeneral.index')}>Configuración General</NavLink>
                    </div>
                </div>

                {/* Lado Derecho: Dropdown del Usuario */}
                <div className="relative">
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="flex items-center space-x-2 px-2 py-1 rounded-md hover:bg-slate-800 transition-colors focus:outline-none"
                    >
                        <div className="text-right text-xs">
                            <p className="font-bold text-slate-300 leading-tight">Usuario Activo</p>
                            <p className="text-[10px] text-indigo-400 font-medium leading-none">Gerente</p>
                        </div>
                        <svg
                            className={`w-3 h-3 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                    </button>

                    {isOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
                            <div className="absolute right-0 mt-1 w-44 bg-slate-900 border border-slate-800 rounded-lg shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                                <div className="px-3 py-1.5 border-b border-slate-800 mb-1">
                                    <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Opciones</p>
                                </div>
                                <Link href="#" className="block w-full text-left px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 transition-colors">
                                    Mi Perfil
                                </Link>
                                <Link href="#" className="block w-full text-left px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 transition-colors">
                                    Configuración
                                </Link>
                                <div className="border-t border-slate-800 my-1"></div>
                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    className="block w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors font-medium"
                                >
                                    Cerrar Sesión
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </nav>

            {/* CONTENIDO */}
            <main className="flex-1 w-full max-w-7xl mx-auto p-4">
                {children}
            </main>

            {/* Notificaciones (react-toastify): UNA sola vez, para todas las vistas */}
            <FlashToaster />
        </div>
    );
}