import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { ToastContainer, toast } from 'react-toastify';

interface FlashShared {
    flash?: { success?: string; error?: string };
    [key: string]: unknown;
}

// Se monta UNA vez en el layout: muestra como notificación cualquier
// ->with('success', ...) o ->with('error', ...) que mande Laravel, en todas las vistas.
export default function FlashToaster() {
    const { flash } = usePage<FlashShared>().props;

    useEffect(() => {
        // toastId evita que salga repetida (por ejemplo, con el modo estricto de React en desarrollo)
        if (flash?.success) toast.success(flash.success, { toastId: `ok-${flash.success}` });
        if (flash?.error) toast.error(flash.error, { toastId: `err-${flash.error}` });
    }, [flash]);

    return (
        <ToastContainer
            position="bottom-right"
            autoClose={1000}
            theme="dark"
            newestOnTop
            closeOnClick
            pauseOnHover
            limit={3}
        />
    );
}