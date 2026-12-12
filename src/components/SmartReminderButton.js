import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SmartReminders from './SmartReminders';

const SmartReminderButton = () => {
    const [isOpen, setIsOpen] = useState(false);

    const popupVariants = {
        hidden: { 
            opacity: 0, 
            scale: 0.8, 
            y: -50,
            rotateX: -45
        },
        visible: { 
            opacity: 1, 
            scale: 1, 
            y: 0,
            rotateX: 0,
            transition: {
                type: "spring",
                stiffness: 300,
                damping: 20
            }
        },
        exit: { 
            opacity: 0, 
            scale: 0.8, 
            y: -50,
            rotateX: 45,
            transition: {
                duration: 0.3
            }
        }
    };

    return (
        <>
            <button className="smart-reminder-button" onClick={() => setIsOpen(!isOpen)}>
                <Bell size={24} />
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        variants={popupVariants}
                    >
                        <SmartReminders isOpen={isOpen} onClose={() => setIsOpen(false)} />
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default SmartReminderButton;