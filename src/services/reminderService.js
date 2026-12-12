import { database, auth } from './firebase';
import { ref, onValue, set, child } from 'firebase/database';
import { getDistance } from 'geolib';
import { sendNotification } from './notificationService';

const getStoredNotifications = () => {
    const stored = localStorage.getItem('sentNotifications');
    return stored ? JSON.parse(stored) : {};
};

const setStoredNotifications = (notifications) => {
    localStorage.setItem('sentNotifications', JSON.stringify(notifications));
};

export const setupReminderListeners = (userLocation) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const remindersRef = ref(database, `users/${currentUser.uid}/smartReminders`);
    const eventsRef = ref(database, `users/${currentUser.uid}/events`);
    const invitationsRef = ref(database, 'sharedLists');

    const generateReminders = (eventList, invitations) => {
        const now = new Date();
        const storedNotifications = getStoredNotifications();
        let newReminders = [];

        // Procesar eventos
        eventList.forEach(event => {
            const eventDate = new Date(event.date);

            if (eventDate > now) {
                const timeDiff = eventDate - now;
                const daysDiff = timeDiff / (1000 * 60 * 60 * 24);

                const weekReminderId = `${event.id}-week`;
                const dayReminderId = `${event.id}-day`;
                const locationReminderId = `${event.id}-location`;

                if (daysDiff <= 7 && daysDiff > 1 && !storedNotifications[weekReminderId]) {
                    const reminder = {
                        id: weekReminderId,
                        eventId: event.id,
                        type: 'week',
                        date: eventDate.toISOString(),
                        message: `¡${event.title} es en ${Math.ceil(daysDiff)} días! Es hora de empezar a planificar.`,
                        createdAt: now.toISOString()
                    };
                    newReminders.push(reminder);
                    storedNotifications[reminder.id] = true;
                } else if (daysDiff <= 1 && !storedNotifications[dayReminderId]) {
                    const reminder = {
                        id: dayReminderId,
                        eventId: event.id,
                        type: 'day',
                        date: eventDate.toISOString(),
                        message: `¡${event.title} es ${daysDiff <= 0.04 ? 'en una hora' : 'mañana'}! No olvides prepararte.`,
                        createdAt: now.toISOString()
                    };
                    newReminders.push(reminder);
                    storedNotifications[reminder.id] = true;
                }

                if (event.coordinates && userLocation && !storedNotifications[locationReminderId]) {
                    const distance = getDistance(
                        { latitude: userLocation.latitude, longitude: userLocation.longitude },
                        { latitude: event.coordinates[0], longitude: event.coordinates[1] }
                    );
                    if (distance < 5000) {
                        const reminder = {
                            id: locationReminderId,
                            eventId: event.id,
                            type: 'location',
                            location: event.location,
                            message: `Estás cerca del lugar de ${event.title}. ¿Quieres revisar los detalles?`,
                            createdAt: now.toISOString()
                        };
                        newReminders.push(reminder);
                        storedNotifications[reminder.id] = true;
                    }
                }
            }
        });

        // Procesar invitaciones
        invitations.forEach(invitation => {
            const invitationReminderId = `invitation-${invitation.id}`;
            if (!storedNotifications[invitationReminderId]) {
                const reminder = {
                    id: invitationReminderId,
                    type: 'invitation',
                    message: `${invitation.senderEmail} te ha invitado a colaborar en una lista compartida.`,
                    createdAt: now.toISOString(),
                    invitationId: invitation.id
                };
                newReminders.push(reminder);
                storedNotifications[invitationReminderId] = true;
            }
        });

        setStoredNotifications(storedNotifications);
        newReminders.forEach(reminder => {
            set(child(remindersRef, reminder.id), reminder);
            sendNotification('Notificación', { body: reminder.message });
        });
    };

    onValue(eventsRef, (snapshot) => {
        const eventData = snapshot.val();
        const eventList = eventData ? Object.entries(eventData).map(([id, event]) => ({ id, ...event })) : [];
        generateReminders(eventList, []);
    });

    onValue(invitationsRef, (snapshot) => {
        const invitationData = snapshot.val();
        const invitations = invitationData ? Object.entries(invitationData)
            .filter(([_, invitation]) => invitation.invitedEmail === currentUser.email && !invitation.accepted)
            .map(([id, invitation]) => ({ id, ...invitation })) : [];
        generateReminders([], invitations);
    });
};