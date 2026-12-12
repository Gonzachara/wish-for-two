import React, { useState, useEffect } from 'react';
import { ScanFace, Fingerprint, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { auth, database } from '../services/firebase';
import { ref, set, remove } from 'firebase/database';
import '../styles/BiometricModal.css';

const BiometricModal = ({ isOpen, onClose, onConfirm, biometricEnabled }) => {
    const [biometricType, setBiometricType] = useState(null);
    const [error, setError] = useState(null);
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsAnimating(true);
        } else {
            const timer = setTimeout(() => {
                setIsAnimating(false);
            }, 300); // Ajusta este valor para que coincida con la duración de la animación CSS
            return () => clearTimeout(timer);
        }
    }, [isOpen]);
    
    if (!isOpen && !isAnimating) return null;

    const handleConfirm = async () => {
        try {
            const user = auth.currentUser;
            if (!user) {
                throw new Error('Usuario no autenticado');
            }

            if (biometricEnabled) {
                // Desactivar autenticación biométrica
                await remove(ref(database, `biometricCredentials/${user.uid}`));
                await set(ref(database, `users/${user.uid}/biometricEnabled`), false);
                onConfirm(false);
            } else {
                // Activar autenticación biométrica
                const challenge = new Uint8Array(32);
                window.crypto.getRandomValues(challenge);

                const createCredentialOptions = {
                    publicKey: {
                        challenge: challenge,
                        rp: {
                            name: "Tu Aplicación",
                            id: window.location.hostname
                        },
                        user: {
                            id: Uint8Array.from(user.uid, c => c.charCodeAt(0)),
                            name: user.email,
                            displayName: user.displayName
                        },
                        pubKeyCredParams: [
                            { type: "public-key", alg: -7 },
                            { type: "public-key", alg: -257 }
                        ],
                        authenticatorSelection: {
                            authenticatorAttachment: "platform",
                            userVerification: "required"
                        },
                        timeout: 60000,
                        attestation: "direct"
                    }
                };

                const credential = await navigator.credentials.create(createCredentialOptions);

                const credentialId = btoa(String.fromCharCode.apply(null, new Uint8Array(credential.rawId)));
                const clientDataJSON = btoa(String.fromCharCode.apply(null, new Uint8Array(credential.response.clientDataJSON)));
                const attestationObject = btoa(String.fromCharCode.apply(null, new Uint8Array(credential.response.attestationObject)));

                const biometricData = {
                    type: biometricType,
                    credentialId: credentialId,
                    clientDataJSON: clientDataJSON,
                    attestationObject: attestationObject
                };

                await set(ref(database, `biometricCredentials/${user.uid}`), biometricData);
                await set(ref(database, `users/${user.uid}/biometricEnabled`), true);
                onConfirm(true);
            }
        } catch (error) {
            console.error('Error al configurar la autenticación biométrica:', error);
            setError('Error al configurar la autenticación biométrica. Por favor, inténtalo de nuevo.');
        }
    };

    return (
        <div className={`biometric-modal-overlay ${isOpen ? 'visible' : ''}`}>
            <div className={`biometric-modal ${isOpen ? 'visible' : ''}`}>
                <button className="biometric-modal__close-btn" onClick={onClose}>
                    <X size={24} />
                </button>
                <h2 className="biometric-modal__title">
                    {biometricEnabled ? 'Desactivar' : 'Configurar'} autenticación biométrica
                </h2>
                {!biometricEnabled && (
                    <>
                        <p className="biometric-modal__description">Selecciona el tipo de autenticación biométrica:</p>
                        <div className="biometric-modal__options">
                            <button 
                                className={`biometric-modal__option-btn ${biometricType === 'face' ? 'selected' : ''}`} 
                                onClick={() => setBiometricType('face')}
                            >
                                <ScanFace size={32} />
                                <span>Face ID</span>
                            </button>
                            <button 
                                className={`biometric-modal__option-btn ${biometricType === 'fingerprint' ? 'selected' : ''}`} 
                                onClick={() => setBiometricType('fingerprint')}
                            >
                                <Fingerprint size={32} />
                                <span>Huella digital</span>
                            </button>
                        </div>
                    </>
                )}
                <div className="biometric-modal__confirmation">
                    <p className="biometric-modal__instructions">
                        {biometricEnabled 
                            ? '¿Estás seguro de que quieres desactivar la autenticación biométrica?' 
                            : `Sigue las instrucciones en tu dispositivo para configurar ${biometricType === 'face' ? 'Face ID' : 'tu huella digital'}.`
                        }
                    </p>
                    <button className="biometric-modal__confirm-btn" onClick={handleConfirm}>
                        {biometricEnabled ? 'Desactivar' : 'Confirmar'}
                    </button>
                </div>
                {error && <p className="biometric-modal__error">{error}</p>}
                <button className="biometric-modal__cancel-btn" onClick={onClose}>Cancelar</button>
            </div>
        </div>
    );
};

export default BiometricModal;