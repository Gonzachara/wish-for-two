import React, { useState, useEffect } from 'react';
import { X, Award, Star, Trophy, Zap, Target, Rocket, Flag, Compass, Heart, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import '../styles/AchievementsModal.css';

const AchievementsModal = ({ isOpen, onClose, achievements, points, level, onAchievement }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [isClosing, setIsClosing] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsClosing(false);
        }
    }, [isOpen]);

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
            setIsClosing(false);
        }, 300);
    };

    const achievementIcons = {
        'Primer evento': <Star size={24} />,
        'Dos eventos': <Star size={24} />,
        'Cuatro eventos': <Star size={24} />,
        'Seis eventos': <Star size={24} />,
        'Ocho eventos': <Star size={24} />,
        'Diez eventos': <Trophy size={24} />,
        'Doce eventos': <Trophy size={24} />,
        'Catorce eventos': <Trophy size={24} />,
        'Dieciséis eventos': <Trophy size={24} />,
        'Dieciocho eventos': <Trophy size={24} />,
        'Veinte eventos': <Trophy size={24} />,
        'Veintidós eventos': <Trophy size={24} />,
        'Veinticuatro eventos': <Trophy size={24} />,
        'Veintiséis eventos': <Trophy size={24} />,
        'Veintiocho eventos': <Trophy size={24} />,
        'Treinta eventos': <Trophy size={24} />,
        'Treinta y dos eventos': <Trophy size={24} />,
        'Treinta y cuatro eventos': <Trophy size={24} />,
        'Treinta y seis eventos': <Trophy size={24} />,
        'Treinta y ocho eventos': <Trophy size={24} />,
        'Cincuenta eventos': <Trophy size={24} />,
        'Primer comentario': <Zap size={24} />,
        'Dos comentarios': <Zap size={24} />,
        'Tres comentarios': <Target size={24} />,
        'Cuatro comentarios': <Target size={24} />,
        'Cinco comentarios': <Rocket size={24} />,
        'Seis comentarios': <Rocket size={24} />,
        'Ocho comentarios': <Rocket size={24} />,
        'Diez comentarios': <Rocket size={24} />,
        'Doce comentarios': <Rocket size={24} />,
        'Catorce comentarios': <Rocket size={24} />,
        'Dieciséis comentarios': <Rocket size={24} />,
        'Dieciocho comentarios': <Rocket size={24} />,
        'Veinte comentarios': <Rocket size={24} />,
        'Veintidós comentarios': <Rocket size={24} />,
        'Veinticuatro comentarios': <Rocket size={24} />,
        'Veintiséis comentarios': <Rocket size={24} />,
        'Veintiocho comentarios': <Rocket size={24} />,
        'Treinta comentarios': <Rocket size={24} />,
        'Treinta y dos comentarios': <Rocket size={24} />,
        'Treinta y cuatro comentarios': <Rocket size={24} />,
        'Treinta y seis comentarios': <Rocket size={24} />,
        'Treinta y ocho comentarios': <Rocket size={24} />,
        'Primera lista compartida': <Flag size={24} />,
        'Dos listas compartidas': <Compass size={24} />,
        'Tres listas compartidas': <Heart size={24} />,
        'Cuatro listas compartidas': <Heart size={24} />,
        'Cinco listas compartidas': <Heart size={24} />,
        'Seis listas compartidas': <Heart size={24} />,
        'Ocho listas compartidas': <Heart size={24} />,
        'Diez listas compartidas': <Heart size={24} />,
        'Doce listas compartidas': <Heart size={24} />,
        'Catorce listas compartidas': <Heart size={24} />,
        'Dieciséis listas compartidas': <Heart size={24} />,
        'Dieciocho listas compartidas': <Heart size={24} />,
        'Veinte listas compartidas': <Heart size={24} />,
        'Veintidós listas compartidas': <Heart size={24} />,
        'Veinticuatro listas compartidas': <Heart size={24} />,
        'Veintiséis listas compartidas': <Heart size={24} />,
        'Veintiocho listas compartidas': <Heart size={24} />,
        'Treinta listas compartidas': <Heart size={24} />,
        'Treinta y dos listas compartidas': <Heart size={24} />,
        'Treinta y cuatro listas compartidas': <Heart size={24} />,
        'Treinta y seis listas compartidas': <Heart size={24} />,
        'Treinta y ocho listas compartidas': <Heart size={24} />,
    };

    const allAchievements = {};
    for (let i = 1; i <= 20; i++) {
        const eventThreshold = i * 2;
        const commentThreshold = i * 2;
        const sharedListThreshold = i * 2;
        const basePoints = i * 30;

        allAchievements[i] = [
            { name: `${eventThreshold} eventos`, points: basePoints },
            { name: `${commentThreshold} comentarios`, points: basePoints },
            { name: `${sharedListThreshold} listas compartidas`, points: basePoints + 40 }
        ];
    }
    
    const totalLevels = Object.keys(allAchievements).length;

    const renderAchievementsByLevel = () => {
        const levelAchievements = allAchievements[currentPage] || [];

        return (
            <div className="level-achievements">
                <br />
                <h3>Nivel {currentPage}</h3>
                <br />
                <ul className="achievements-list">
                    {levelAchievements.map((achievement) => {
                        const achieved = achievements && 
                            achievements[currentPage] && 
                            achievements[currentPage][achievement.name];
                        const isLocked = currentPage > level;
                        return (
                            <li 
                                key={achievement.name} 
                                className={`${achieved ? 'achieved' : 'not-achieved'} ${isLocked ? 'locked' : ''}`}
                                onClick={() => {
                                    if (!achieved && !isLocked) {
                                        onAchievement(achievement.points, achievement.name, currentPage);
                                    }
                                }}
                            >
                                {isLocked ? <Lock size={24} /> : (achievementIcons[achievement.name] || <Award size={24} />)}
                                <span>{achievement.name}</span>
                                <span className="achievement-points">
                                    +{achievement.points}<Star size={12} className="points-star" />
                                </span>
                                {achieved && <span className="checkmark">✓</span>}
                            </li>
                        );
                    })}
                </ul>
            </div>
        );
    };

    const handlePrevPage = () => {
        setCurrentPage(prev => Math.max(prev - 1, 1));
    };

    const handleNextPage = () => {
        setCurrentPage(prev => Math.min(prev + 1, totalLevels));
    };

    const calculateProgress = () => {
        const pointsForCurrentLevel = (level - 1) * 100;
        const pointsForNextLevel = level * 100;
        const progressPoints = points - pointsForCurrentLevel;
        const progress = (progressPoints / 100) * 100;
        return Math.min(progress, 100);
    };

    useEffect(() => {
        const pointsForNextLevel = level * 100;
        if (points >= pointsForNextLevel) {
            const newLevel = Math.floor(points / 100) + 1;
            onAchievement(0, 'Subida de nivel', newLevel);
        }
    }, [points, level, onAchievement]);

    if (!isOpen && !isClosing) return null;

    return (
        <div className={`achievements-modal-overlay ${isClosing ? 'closing' : ''}`}>
            <div className={`achievements-modal ${isClosing ? 'closing' : ''}`}>
                <button className="close-button" onClick={handleClose}>
                    <X size={24} />
                </button>
                <h2>Tus Logros</h2>
                <div className="level-display">
                    Nivel {level}
                </div>
                <div className="points-display">
                    <Star size={24} />
                    <span>{points} puntos</span>
                </div>
                <div className="progress-bar">
                    <div className="progress" style={{ width: `${calculateProgress()}%` }}></div>
                </div>
                <span className="progress-text">{`${points % 100} / 100 puntos para el siguiente nivel`}</span>
                {renderAchievementsByLevel()}
                <div className="pagination-controls">
                    <button onClick={handlePrevPage} disabled={currentPage === 1}>
                        <ChevronLeft size={24} />
                    </button>
                    <span>{currentPage} / {totalLevels}</span>
                    <button onClick={handleNextPage} disabled={currentPage === totalLevels}>
                        <ChevronRight size={24} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AchievementsModal;