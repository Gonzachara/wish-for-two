import React, { useState, useEffect } from 'react';
import { auth, database } from '../services/firebase';
import { ref, get } from 'firebase/database';
import { ScanFace, Fingerprint } from 'lucide-react';
import '../styles/BiometricAuth.css';

const BiometricAuth = ({ onAuthSuccess }) => {
    const [biometricType, setBiometricType] = useState(null);
    const [error, setError] = useState(null);
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        checkBiometricType();
        setIsAnimating(true);
        const timer = setTimeout(() => {
            handleBiometricAuth();
        }, 1000); // Espera 1 segundo antes de iniciar la autenticación
        return () => clearTimeout(timer);
    }, []);

    const checkBiometricType = async () => {
        const user = auth.currentUser;
        if (user) {
            const userRef = ref(database, `users/${user.uid}`);
            const snapshot = await get(userRef);
            if (snapshot.exists()) {
                const userData = snapshot.val();
                setBiometricType(userData.biometricType || 'face');
            }
        }
    };

    const handleBiometricAuth = async () => {
        try {
            const publicKeyCredential = await navigator.credentials.get({
                publicKey: {
                    challenge: new Uint8Array(32),
                    userVerification: "required",
                    timeout: 60000,
                }
            });

            if (publicKeyCredential) {
                onAuthSuccess();
            }
        } catch (error) {
            console.error('Error en la autenticación biométrica:', error);
            setError('La autenticación biométrica falló. Por favor, intenta de nuevo.');
        }
    };

    return (
        <div className={`biometric-auth-container ${isAnimating ? 'animate' : ''}`}>
            <div className="biometric-auth-content">
                <h2>Autenticación biométrica</h2>
                {biometricType === 'face' ? (
                    <ScanFace size={64} />
                ) : (
                    <Fingerprint size={64} />
                )}
                <p>Por favor, utiliza tu {biometricType === 'face' ? 'Face ID' : 'huella digital'}</p>
                {error && <p className="error-message">{error}</p>}
            </div>
        </div>
    );
};

export default BiometricAuth;