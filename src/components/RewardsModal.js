import React, { useState, useEffect } from 'react';
import { X, Star, ShoppingCart, Check, Lock } from 'lucide-react';
import { profileFrames } from '../utils/profileFrames';

const RewardsModal = ({ isOpen, onClose, points, userFrames, handleFramePurchase, imageUrl }) => {
    const [activeTab, setActiveTab] = useState('frames');
    const [isClosing, setIsClosing] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsClosing(false);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
            setIsClosing(false);
        }, 300); // Duración de la animación de cierre
    };

    if (!isOpen && !isClosing) return null;

    return (
        <div className={`rewards-modal-overlay ${isClosing ? 'closing' : ''}`}>
            <div className={`rewards-modal ${isClosing ? 'closing' : ''}`}>
                <button className="close-button" onClick={handleClose}>
                    <X size={24} />
                </button>
                <h2 className="rewards-modal-title">Canjea tus puntos</h2>
                <div className="rewards-tabs">
                    <button 
                        className={`tab-button ${activeTab === 'frames' ? 'active' : ''}`}
                        onClick={() => setActiveTab('frames')}
                    >
                        Marcos de perfil
                    </button>
                    {/* Aquí puedes añadir más pestañas para otras opciones de personalización */}
                </div>
                <div className="rewards-content">
                    {activeTab === 'frames' && (
                        <div className="frame-grid">
                            {profileFrames.map(frame => (
                                <div key={frame.id} className={`frame-card ${userFrames.includes(frame.id) ? 'owned' : ''} ${points < frame.points ? 'locked' : ''}`}>
                                    <div className="frame-preview" style={{ borderColor: frame.color }}>
                                        <img src={imageUrl || 'https://via.placeholder.com/150'} alt="Preview" className="frame-preview-image" />
                                    </div>
                                    <h4 className="frame-name">{frame.name}</h4>
                                    <div className="frame-price">
                                        <Star size={16} />
                                        <span>{frame.points} puntos</span>
                                    </div>
                                    {userFrames.includes(frame.id) ? (
                                        <button className="frame-button owned" disabled>
                                            <Check size={18} />
                                            Obtenido
                                        </button>
                                    ) : points < frame.points ? (
                                        <button className="frame-button locked" disabled>
                                            <Lock size={18} />
                                            Bloqueado
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={() => handleFramePurchase(frame.id)} 
                                            className="frame-button buyable"
                                        >
                                            <ShoppingCart size={18} />
                                            Comprar
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                    {/* Aquí puedes añadir más contenido para otras pestañas */}
                </div>
            </div>
        </div>
    );
};

export default RewardsModal;