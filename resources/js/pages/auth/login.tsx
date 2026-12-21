import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle, User, Lock, Eye, EyeOff } from 'lucide-react';
import { FormEventHandler, useState  } from 'react';


import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type LoginForm = {
    email: string;
    password: string;
    remember: boolean;
};

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm<Required<LoginForm>>({
        email: '',
        password: '',
        remember: false,
    });
    const [showPassword, setShowPassword] = useState(false);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        // FONDO DEL UNIVERSO
        <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-b from-[#030712] via-[#0b1329] to-[#020617] p-4">
            <Head title="Log in" />

            {/* TARJETA GLASSMORPHISM CÓSMICA */}
            <div className="relative w-full max-w-[360px] bg-[#090d16]/70 backdrop-blur-2xl border border-slate-800/60 rounded-[2.5rem] p-8 pt-20 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)]">

                {/* 🌌 SATURNO GIGANTE FLOTANTE */}
                <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-44 h-44 flex items-center justify-center pointer-events-none select-none">
                    <svg
                        className="w-full h-full drop-shadow-[0_0_20px_rgba(37,99,235,0.35)]"
                        viewBox="0 0 100 100"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <defs>
                            <linearGradient id="planetGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#38bdf8" />
                                <stop offset="40%" stopColor="#2563eb" />
                                <stop offset="100%" stopColor="#4c1d95" />
                            </linearGradient>
                            <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#60a5fa" />
                                <stop offset="100%" stopColor="#a855f7" />
                            </linearGradient>
                            <clipPath id="topHalf">
                                <rect x="0" y="0" width="100" height="50" />
                            </clipPath>
                            <clipPath id="bottomHalf">
                                <rect x="0" y="50" width="100" height="50" />
                            </clipPath>
                        </defs>

                        <g transform="rotate(-14, 50, 50)">
                            {/* 1. Parte trasera de los anillos */}
                            <g clipPath="url(#topHalf)">
                                <ellipse cx="50" cy="50" rx="44" ry="9.5" stroke="url(#ringGrad)" strokeWidth="1.8" fill="none" opacity="0.8" />
                                <ellipse cx="50" cy="50" rx="38" ry="8.1" stroke="url(#ringGrad)" strokeWidth="1.5" fill="none" opacity="0.8" />
                            </g>

                            {/* 2. Esfera del planeta */}
                            <circle cx="50" cy="50" r="22" fill="url(#planetGrad)" />

                            {/* 3. Parte delantera de los anillos */}
                            <g clipPath="url(#bottomHalf)">
                                <ellipse cx="50" cy="50" rx="44" ry="9.5" stroke="url(#ringGrad)" strokeWidth="1.8" fill="none" />
                                <ellipse cx="50" cy="50" rx="38" ry="8.1" stroke="url(#ringGrad)" strokeWidth="1.5" fill="none" />
                            </g>
                        </g>
                    </svg>
                </div>

                {/* TÍTULO SATURNO */}
                <div>
                    <Label
                        htmlFor="remember"
                        className="block text-center w-full text-3xl font-bold tracking-[0.3em] bg-gradient-to-r from-[#38bdf8] via-[#2563eb] to-[#a855f7] bg-clip-text text-transparent cursor-pointer select-none hover:opacity-80 transition-opacity duration-300"
                    >
                        SATURNO
                    </Label>
                </div>
                <br />

                {/* FORMULARIO */}
                <form className="flex flex-col gap-5" onSubmit={submit}>

                    {/* CAMPO: EMAIL */}
                    <div className="flex flex-col gap-1 text-left">
                        <div className="flex items-center bg-[#131b2e]/90 border border-slate-800 rounded-md overflow-hidden focus-within:border-indigo-500/70 transition-colors h-12">
                            <div className="w-12 h-full flex items-center justify-center bg-[#090f1d] border-r border-slate-900 text-slate-400">
                                <User className="h-[18px] w-[18px]" />
                            </div>
                            <Input
                                id="email"
                                type="email"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="Correo Electronico"
                                className="flex-1 bg-transparent border-0 rounded-none text-slate-100 placeholder-slate-500 focus-visible:ring-0 focus-visible:ring-offset-0 h-full text-sm px-3"
                            />
                        </div>
                        <InputError message={errors.email} className="mt-1 text-xs text-red-400" />
                    </div>

                    {/* CAMPO: PASSWORD */}
                    <div className="flex flex-col gap-1 text-left">
                        <div className="flex items-center bg-[#131b2e]/90 border border-slate-800 rounded-md overflow-hidden focus-within:border-indigo-500/70 transition-colors h-12">
                            <div className="w-12 h-full flex items-center justify-center bg-[#090f1d] border-r border-slate-900 text-slate-400">
                                <Lock className="h-[17px] w-[17px]" />
                            </div>
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                tabIndex={2}
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Contraseña"
                                className="flex-1 bg-transparent border-0 rounded-none text-slate-100 placeholder-slate-500 focus-visible:ring-0 focus-visible:ring-offset-0 h-full text-sm px-3"
                            />
                            {/* 👁️ OJO para mostrar/ocultar */}
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                tabIndex={-1}
                                className="w-10 h-full flex items-center justify-center text-slate-500 hover:text-indigo-400 transition-colors focus:outline-none"
                                title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            >
                                {showPassword ? (
                                    <EyeOff className="h-[17px] w-[17px]" />
                                ) : (
                                    <Eye className="h-[17px] w-[17px]" />
                                )}
                            </button>
                        </div>
                        <InputError message={errors.password} className="mt-1 text-xs text-red-400" />
                    </div>

                    {/* RECUÉRDAME & RECUPERAR CLAVE */}
                    <div className="flex items-center justify-between text-xs text-slate-400 px-1 mt-1">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="remember"
                                name="remember"
                                tabIndex={3}
                                checked={data.remember}
                                onCheckedChange={(checked) => setData('remember', !!checked)}
                                className="border-slate-700 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
                            />
                            <Label
                                htmlFor="remember"
                                className="text-xs text-slate-400 font-medium cursor-pointer select-none hover:text-slate-300"
                            >
                                Recuerdame
                            </Label>
                        </div>

                        {canResetPassword && (
                            <TextLink
                                href={route('password.request')}
                                className="text-xs text-slate-500 hover:text-indigo-400 transition-colors"
                                tabIndex={5}
                            >
                                ¿Olvidaste tu contraseña?
                            </TextLink>
                        )}
                    </div>

                    {/* BOTÓN LOGIN */}
                    <Button
                        type="submit"
                        className="mt-2 w-full h-11 bg-gradient-to-r from-[#1d2d44] to-[#2e4766] hover:from-[#243854] hover:to-[#38567a] text-slate-200 text-xs font-bold tracking-widest uppercase rounded-xl shadow-lg border border-slate-800/50 transition-all flex items-center justify-center"
                        tabIndex={4}
                        disabled={processing}
                    >
                        {processing ? (
                            <LoaderCircle className="h-4 w-4 animate-spin text-slate-400" />
                        ) : (
                            'Acceder'
                        )}
                    </Button>
                </form>

                {/* MENSAJE DE ESTADO (ej. "Te enviamos un correo para restablecer tu contraseña") */}
                {status && (
                    <div className="mt-4 text-center text-sm font-medium text-green-400">
                        {status}
                    </div>
                )}
            </div>
        </div>
    );
}