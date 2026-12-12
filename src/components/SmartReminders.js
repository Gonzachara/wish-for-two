import React, { useState, useEffect } from 'react';
import { database, auth } from '../services/firebase';
import { ref, onValue, remove } from 'firebase/database';
import { Bell, Calendar, MapPin, Users } from 'lucide-react';

const SmartReminders = ({ isOpen, onClose, onReminderClick }) => {
    const [reminders, setReminders] = useState([]);

    useEffect(() => {
        const currentUser = auth.currentUser;
        if (currentUser && isOpen) {
            const remindersRef = ref(database, `users/${currentUser.uid}/smartReminders`);
            const unsubscribe = onValue(remindersRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const reminderList = Object.entries(data).map(([key, value]) => ({
                        id: key,
                        ...value
                    }));
                    setReminders(reminderList);
                } else {
                    setReminders([]);
                }
            });

            return () => unsubscribe();
        }
    }, [isOpen]);

    const handleDeleteReminder = (reminderId, event) => {
        event.stopPropagation();
        const reminderElement = event.target.closest('.reminder-item');
        reminderElement.classList.add('deleting');
        setTimeout(() => {
            const currentUser = auth.currentUser;
            if (currentUser) {
                const reminderRef = ref(database, `users/${currentUser.uid}/smartReminders/${reminderId}`);
                remove(reminderRef);
            }
        }, 300);
    };

    const handleDeleteAllReminders = () => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            const remindersListElement = document.querySelector('.reminders-list');
            remindersListElement.classList.add('deleting-all');
            setTimeout(() => {
                const remindersRef = ref(database, `users/${currentUser.uid}/smartReminders`);
                remove(remindersRef);
            }, 500);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="smart-reminders-popup">
            <div className="smart-reminders-header">
                <h3><Bell size={20} /> Notificaciones</h3>
                <button onClick={onClose} className="close-button">&times;</button>
            </div>
            {reminders.length > 0 ? (
                <>
                    <div className="reminders-list">
                        {reminders.map(reminder => (
                            <div key={reminder.id} className="reminder-item" onClick={() => {
                                if (typeof onReminderClick === 'function') {
                                    onReminderClick(reminder);
                                } else {
                                    console.error('onReminderClick is not a function');
                                }
                            }}>
                                {reminder.type === 'week' && <Calendar size={16} />}
                                {reminder.type === 'day' && <Calendar size={16} />}
                                {reminder.type === 'location' && <MapPin size={16} />}
                                {reminder.type === 'invitation' && <Users size={16} />}
                                <span>{reminder.message}</span>
                                <button onClick={(e) => handleDeleteReminder(reminder.id, e)} className="delete-reminder">&times;</button>
                            </div>
                        ))}
                    </div>
                    <button onClick={handleDeleteAllReminders} className="delete-all-reminders">
                        Borrar todas las notificaciones
                    </button>
                </>
            ) : (
                <div className="no-reminders">No hay notificaciones</div>
            )}
        </div>
    );
};

export default SmartReminders;