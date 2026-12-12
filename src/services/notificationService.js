export const isNotificationSupported = () => {
    return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
};

export const requestNotificationPermission = async () => {
    if (!isNotificationSupported()) {
        console.log('Las notificaciones no están soportadas en este dispositivo');
        return false;
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            console.log('Permiso de notificación denegado');
            return false;
        }
        console.log('Permiso de notificación concedido');
        return true;
    } catch (error) {
        console.error('Error al solicitar permiso de notificación:', error);
        return false;
    }
};

export const sendNotification = async (title, options) => {
    if (!isNotificationSupported()) {
        console.log('Las notificaciones no están soportadas en este dispositivo');
        return;
    }

    try {
        if (Notification.permission === 'granted') {
            await navigator.serviceWorker.ready;
            const registration = await navigator.serviceWorker.getRegistration();
            if (registration) {
                registration.showNotification(title, options);
            } else {
                new Notification(title, options);
            }
        } else if (Notification.permission !== 'denied') {
            const permission = await requestNotificationPermission();
            if (permission) {
                sendNotification(title, options);
            }
        }
    } catch (error) {
        console.error('Error al enviar notificación:', error);
    }
};

export const setupNotifications = async () => {
    if (await requestNotificationPermission()) {
        console.log('Notificaciones configuradas correctamente');
        // Aquí puedes agregar lógica adicional si es necesario
    } else {
        console.log('No se pudo configurar las notificaciones');
    }
};