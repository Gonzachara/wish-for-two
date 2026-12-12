import React, { useState, useEffect } from 'react';
import { database, auth } from '../services/firebase';
import { ref, onValue, remove } from 'firebase/database';
import { Bell } from 'lucide-react';
import '../styles/Notifications.css';

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            const notificationsRef = ref(database, `notifications/${currentUser.uid}`);
            const unsubscribe = onValue(notificationsRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const notificationList = Object.entries(data).map(([key, value]) => ({
                        id: key,
                        ...value
                    }));
                    setNotifications(notificationList);
                } else {
                    setNotifications([]);
                }
            });

            return () => unsubscribe();
        }
    }, []);

    const handleDismiss = (notificationId) => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            const notificationRef = ref(database, `notifications/${currentUser.uid}/${notificationId}`);
            remove(notificationRef);
        }
    };

    return (
        <div className="notifications-container">
            <button 
                className="notifications-toggle" 
                onClick={() => setShowNotifications(!showNotifications)}
            >
                <Bell size={24} />
                {notifications.length > 0 && <span className="notification-badge">{notifications.length}</span>}
            </button>
            {showNotifications && (
                <div className="notifications-dropdown">
                    {notifications.length > 0 ? (
                        notifications.map((notification) => (
                            <div key={notification.id} className="notification-item">
                                <p>{notification.message}</p>
                                <button onClick={() => handleDismiss(notification.id)}>Descartar</button>
                            </div>
                        ))
                    ) : (
                        <p>No tienes notificaciones</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default Notifications;