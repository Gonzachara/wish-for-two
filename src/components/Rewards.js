import React, { useState, useLayoutEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, ShoppingCart, Check, Lock, ArrowLeft, Bell, Gift, Handshake } from 'lucide-react';
import { profileFrames } from '../utils/profileFrames';
import { auth, database } from '../services/firebase';
import { ref, onValue, update } from 'firebase/database';
import { toast } from 'react-toastify';
import { ThemeContext } from '../contexts/ThemeContext';
import '../styles/Rewards.css';

const Rewards = () => {
    const navigate = useNavigate();
    const { theme, toggleTheme, hasNeonTheme, unlockNeonTheme, toggleNeonTheme } = useContext(ThemeContext);
    const [points, setPoints] = useState(0);
    const [userFrames, setUserFrames] = useState(['default']);
    const [imageUrl, setImageUrl] = useState('');
    const [activeTab, setActiveTab] = useState('frames');
    const [availableRewards, setAvailableRewards] = useState([
        { id: 'reward1', name: 'Desbloquear tema premium', points: 250, description: 'Desbloquea un tema exclusivo para tu perfil.' },
        { id: 'reward2', name: 'Insignia de colaborador', points: 500, description: 'Obtén una insignia especial de colaborador en tu perfil.' },
    ]);
    const [redeemedRewards, setRedeemedRewards] = useState([]);
    const [hasCollaboratorBadge, setHasCollaboratorBadge] = useState(false);

    useLayoutEffect(() => {
        // Forzar el scroll al inicio de la página cuando el componente se monta
        window.scrollTo(0, 0);

        const currentUser = auth.currentUser;
        if (currentUser) {
            const userRef = ref(database, `users/${currentUser.uid}`);
            onValue(userRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    setPoints(data.points || 0);
                    setUserFrames(data.frames || ['default']);
                    setImageUrl(data.photoURL || '');
                    setRedeemedRewards(data.redeemedRewards || []);
                    setHasCollaboratorBadge(data.collaboratorBadge || false);
                }
            });
        }
    }, []);

    const handleFramePurchase = async (frameId) => {
        const frame = profileFrames.find(f => f.id === frameId);
        if (frame && points >= frame.points && !userFrames.includes(frameId)) {
            const newPoints = points - frame.points;
            const newFrames = [...userFrames, frameId];
            const userRef = ref(database, `users/${auth.currentUser.uid}`);
            try {
                await update(userRef, {
                    points: newPoints,
                    frames: newFrames
                });
                setPoints(newPoints);
                setUserFrames(newFrames);
                toast.success(`¡Has comprado el ${frame.name}!`);
            } catch (error) {
                console.error("Error al comprar el marco:", error);
                toast.error('Error al comprar el marco. Por favor, intenta de nuevo.');
            }
        } else if (userFrames.includes(frameId)) {
            toast.info('Ya posees este marco.');
        } else {
            toast.error('No tienes suficientes puntos para comprar este marco.');
        }
    };

    const applyReward = async (reward) => {
        const userRef = ref(database, `users/${auth.currentUser.uid}`);
        switch (reward.id) {
            case 'reward1':
                try {
                    await update(userRef, { premiumTheme: true });
                    unlockNeonTheme();
                    toast.success('¡Tema premium desbloqueado! Puedes verlo en tu perfil.');
                } catch (error) {
                    console.error("Error al aplicar el tema premium:", error);
                    toast.error('Error al aplicar el tema premium. Por favor, intenta de nuevo.');
                }
                break;
            case 'reward2':
                try {
                    await update(userRef, { collaboratorBadge: true });
                    setHasCollaboratorBadge(true);
                    toast.success('¡Insignia de colaborador añadida a tu perfil!');
                } catch (error) {
                    console.error("Error al añadir la insignia de colaborador:", error);
                    toast.error('Error al añadir la insignia. Por favor, intenta de nuevo.');
                }
                break;
            case 'reward3':
                try {
                    await update(userRef, { postLimit: 15 }); // Asumiendo que el límite normal es 10
                    toast.success('¡Límite de publicaciones aumentado!');
                } catch (error) {
                    console.error("Error al aumentar el límite de publicaciones:", error);
                    toast.error('Error al aumentar el límite. Por favor, intenta de nuevo.');
                }
                break;
            default:
                console.log('Recompensa no reconocida');
        }
    };

    const handleRewardPurchase = async (rewardId) => {
        const reward = availableRewards.find(r => r.id === rewardId);
        if (reward && points >= reward.points && !redeemedRewards.includes(rewardId)) {
            const newPoints = points - reward.points;
            const newRedeemedRewards = [...redeemedRewards, rewardId];
            const userRef = ref(database, `users/${auth.currentUser.uid}`);
            try {
                await update(userRef, {
                    points: newPoints,
                    redeemedRewards: newRedeemedRewards
                });
                setPoints(newPoints);
                setRedeemedRewards(newRedeemedRewards);
                toast.success(`¡Has canjeado ${reward.name}!`);
                
                // Aplicar la recompensa
                await applyReward(reward);
            } catch (error) {
                console.error("Error al canjear la recompensa:", error);
                toast.error('Error al canjear la recompensa. Por favor, intenta de nuevo.');
            }
        } else if (redeemedRewards.includes(rewardId)) {
            toast.info('Ya has canjeado esta recompensa.');
        } else {
            toast.error('No tienes suficientes puntos para esta recompensa.');
        }
    };

    return (
        <div className="page rewards-page">
            <button onClick={() => navigate(-1)} className="back-button">
                <ArrowLeft size={24} />
                <span>Volver</span>
            </button>
            <h2 className="page-title">Canjea tus puntos</h2>
            <div className="rewards-content">
                <div className="rewards-tabs">
                    <button 
                        className={`tab-button ${activeTab === 'frames' ? 'active' : ''}`}
                        onClick={() => setActiveTab('frames')}
                    >
                        <Star size={18} />
                        Marcos
                    </button>
                    <button 
                        className={`tab-button ${activeTab === 'rewards' ? 'active' : ''}`}
                        onClick={() => setActiveTab('rewards')}
                    >
                        <Gift size={18} />
                        Recompensas
                    </button>
                </div>

                {activeTab === 'frames' && (
                    <>
                        <h3>Marcos de perfil</h3>
                        <br />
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
                                            Canjeado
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
                    </>
                )}

                {activeTab === 'rewards' && (
                    <>
                        <h3>Recompensas disponibles</h3>
                        <br />
                        <div className="rewards-grid">
                            {availableRewards.map(reward => (
                                <div key={reward.id} 
                                        className={`reward-card ${redeemedRewards.includes(reward.id) ? 'owned' : points < reward.points ? 'locked' : ''}`}>
                                    <div className="reward-icon">
                                        {reward.id === 'reward1' ? (
                                            '🎨' // Emoji de paleta de colores para el tema premium
                                        ) : reward.id === 'reward2' ? (
                                            '🏅' // Emoji de medalla para la insignia de colaborador
                                        ) : (
                                            '🏆' // Trofeo por defecto para otras recompensas
                                        )}
                                    </div>
                                    <h4 className="reward-name">{reward.name}</h4>
                                    <p className="reward-description">{reward.description}</p>
                                    <div className="reward-points">
                                        <Star size={16} />
                                        <span>{reward.points} puntos</span>
                                    </div>
                                    {redeemedRewards.includes(reward.id) ? (
                                        <button className="reward-button owned" disabled>
                                            <Check size={18} />
                                            Canjeado
                                        </button>
                                    ) : points < reward.points ? (
                                        <button className="reward-button locked" disabled>
                                            <Lock size={18} />
                                            Bloqueado
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={() => handleRewardPurchase(reward.id)} 
                                            className="reward-button buyable"
                                        >
                                            <ShoppingCart size={18} />
                                            Canjear
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Rewards;