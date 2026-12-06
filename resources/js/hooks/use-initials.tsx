import { useCallback } from 'react';

export function useInitials() {
<<<<<<< HEAD
    return useCallback((fullName: string): string => {
=======
    // 1. Agregamos '| null | undefined' al tipo para que acepte valores vacíos
    const getInitials = (fullName: string | null | undefined): string => {
        
        // 2. Si fullName no existe o es falso, devolvemos un string vacío de inmediato
        if (!fullName) return '';

>>>>>>> temp-avance
        const names = fullName.trim().split(' ');

        if (names.length === 0 || names[0] === '') return '';
        if (names.length === 1) return names[0].charAt(0).toUpperCase();

        const firstInitial = names[0].charAt(0);
        const lastInitial = names[names.length - 1].charAt(0);

<<<<<<< HEAD
        return `${firstInitial}${lastInitial}`.toUpperCase();
    }, []);
}
=======
    return getInitials;
}
>>>>>>> temp-avance
