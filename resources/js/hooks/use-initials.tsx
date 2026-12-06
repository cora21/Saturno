export function useInitials() {
    // 1. Agregamos '| null | undefined' al tipo para que acepte valores vacíos
    const getInitials = (fullName: string | null | undefined): string => {
        
        // 2. Si fullName no existe o es falso, devolvemos un string vacío de inmediato
        if (!fullName) return '';

        const names = fullName.trim().split(' ');

        if (names.length === 0 || names[0] === '') return '';
        if (names.length === 1) return names[0].charAt(0).toUpperCase();

        return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
    };

    return getInitials;
}