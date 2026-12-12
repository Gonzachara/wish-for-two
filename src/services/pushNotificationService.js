    import { getMessaging, getToken } from "firebase/messaging";
    import { app } from './firebase';
    import { auth, database } from './firebase';
    import { ref, set } from 'firebase/database';

    export const subscribeUserToPush = async () => {
        const currentUser = auth.currentUser;
        if (!currentUser) {
            console.log('Usuario no autenticado');
            return;
        }
    
        try {
            const messaging = getMessaging(app);
            const currentToken = await getToken(messaging, { vapidKey: 'BK_hH1unmpWiEuPEzT1_6yqw70tGdD15FlgQAYR0iKt5XxScvFUY2yMROHL8bIkSBGMVJlqMkrfGTd5Y0wQjhsI' });
    
            if (currentToken) {
                console.log('Token de dispositivo obtenido');
                await sendTokenToServer(currentToken);
            } else {
                console.log('No se pudo obtener el token del dispositivo.');
            }
        } catch (err) {
            if (err.code === 'messaging/permission-blocked') {
                console.log('El usuario ha bloqueado los permisos de notificación');
            } else if (err.code === 'messaging/unsupported-browser') {
                console.log('El navegador no soporta notificaciones push');
            } else {
                console.error('Error al suscribir al usuario a las notificaciones push:', err);
            }
        }
    };

    const sendTokenToServer = async (token) => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            const tokenRef = ref(database, `users/${currentUser.uid}/fcmToken`);
            try {
                await set(tokenRef, token);
                console.log('Token guardado en el servidor:', token);
            } catch (error) {
                console.error('Error al guardar el token en el servidor:', error);
            }
        }
    };