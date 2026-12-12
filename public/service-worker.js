/* eslint-disable no-restricted-globals */
/* global registration */

self.addEventListener('push', (event) => {
    let data;
    try {
        data = event.data ? event.data.json() : {};
    } catch (e) {
        data = {};
    }

    const options = {
        body: data.body || 'Sin cuerpo en la notificación',
        icon: '/icon.png',
        vibrate: [200, 100, 200]
    };

    if (registration) {
        event.waitUntil(
            registration.showNotification(data.title || 'Notificación', options)
        );
    } else {
        console.error('El objeto registration no está disponible.');
    }
});
