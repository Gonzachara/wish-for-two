    export const profileFrames = [
        { id: 'default', name: 'Marco Predeterminado', points: 0, color: '#000000' },
        { id: 'bronze', name: 'Marco de Bronce', points: 100, color: '#CD7F32' },
        { id: 'silver', name: 'Marco de Plata', points: 500, color: '#C0C0C0' },
        { id: 'gold', name: 'Marco de Oro', points: 1000, color: '#FFD700' },
        { id: 'platinum', name: 'Marco de Platino', points: 2000, color: '#E5E4E2' },
        { id: 'diamond', name: 'Marco de Diamante', points: 5000, color: '#B9F2FF' },
    ];
    
    export const getAvailableFrames = (userPoints) => {
        return profileFrames.filter(frame => userPoints >= frame.points);
    };

    export const getPurchasableFrames = (userPoints, userFrames) => {
        return profileFrames.filter(frame => 
            userPoints >= frame.points && !userFrames.includes(frame.id)
        );
    };