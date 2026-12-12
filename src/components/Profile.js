    import React, { useState, useEffect, useContext, Suspense } from 'react';
    import { useNavigate } from 'react-router-dom';
    import { auth, database, storage } from '../services/firebase';
    import { ref as databaseRef, onValue, set, update, get } from 'firebase/database';
    import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
    import { updateProfile, signOut } from 'firebase/auth';
    import { ThemeContext } from '../contexts/ThemeContext';
    import { LogOut, Sun, Moon, Edit3, User, HelpCircle, Star, ShoppingCart, Check, Lock, ShoppingBag, Handshake, ScanFace } from 'lucide-react';
    import { toast } from 'react-toastify';
    import 'react-toastify/dist/ReactToastify.css';
    import { profileFrames, getAvailableFrames, getPurchasableFrames } from '../utils/profileFrames';
    import BiometricModal from './BiometricModal';

    const Profile = ({ openTutorial }) => {
        const [user, setUser] = useState(null);
        const [biometricEnabled, setBiometricEnabled] = useState(false);
        const [fullName, setFullName] = useState('');
        const [bio, setBio] = useState('');
        const [profileImage, setProfileImage] = useState(null);
        const [imageUrl, setImageUrl] = useState('');
        const [birthdate, setBirthdate] = useState('');
        const [location, setLocation] = useState('');
        const [email, setEmail] = useState('');
        const { theme, toggleTheme, hasNeonTheme, toggleNeonTheme } = useContext(ThemeContext);
        const [showLogoutAlert, setShowLogoutAlert] = useState(false);
        const [points, setPoints] = useState(0);
        const [level, setLevel] = useState(1);
        const [achievements, setAchievements] = useState({});
        const [selectedFrame, setSelectedFrame] = useState('default');
        const [availableFrames, setAvailableFrames] = useState([]);
        const [userFrames, setUserFrames] = useState(['default']);
        const [purchasableFrames, setPurchasableFrames] = useState([]);
        const [hasCollaboratorBadge, setHasCollaboratorBadge] = useState(false);
        const navigate = useNavigate();
        const [showBiometricModal, setShowBiometricModal] = useState(false);

        useEffect(() => {
            const loadUserData = async () => {
                const currentUser = auth.currentUser;
                if (currentUser) {
                    setUser(currentUser);
                    setFullName(currentUser.displayName || '');
                    setImageUrl(currentUser.photoURL || '');
                    setEmail(currentUser.email || '');
                    
                    const userRef = databaseRef(database, `users/${currentUser.uid}`);
                    const snapshot = await get(userRef);
                    if (snapshot.exists()) {
                        const data = snapshot.val();
                        setFullName(data.fullName || currentUser.displayName || '');
                        setBio(data.bio || '');
                        setBirthdate(data.birthdate || '');
                        setLocation(data.location || '');
                        setPoints(data.points || 0);
                        setLevel(data.level || 1);
                        setAchievements(data.achievements || {});
                        setUserFrames(data.frames || ['default']);
                        updateAvailableFrames(data.frames || ['default']);
                        setPurchasableFrames(getPurchasableFrames(data.points || 0, data.frames || ['default']));
                        setSelectedFrame(data.selectedFrame || 'default');
                        setHasCollaboratorBadge(data.collaboratorBadge || false);
                        setBiometricEnabled(data.biometricEnabled || false);
                        console.log('Biometric enabled:', data.biometricEnabled);
                    }
                } else {
                    // Limpiar el estado cuando no hay usuario autenticado
                    setUser(null);
                    setBiometricEnabled(false);
                    // ... limpiar otros estados si es necesario
                }
            };

            loadUserData();
        }, [auth.currentUser]);

        const handleImageChange = (e) => {
            if (e.target.files[0]) {
                setProfileImage(e.target.files[0]);
                setImageUrl(URL.createObjectURL(e.target.files[0]));
            }
        };

        const handleFrameChange = (frameId) => {
            setSelectedFrame(frameId);
        };

        const handleFramePurchase = async (frameId) => {
            const frame = profileFrames.find(f => f.id === frameId);
            if (frame && points >= frame.points && !userFrames.includes(frameId)) {
                const newPoints = points - frame.points;
                const newFrames = [...userFrames, frameId];
                const userRef = databaseRef(database, `users/${auth.currentUser.uid}`);
                await update(userRef, {
                    points: newPoints,
                    frames: newFrames
                });
                setPoints(newPoints);
                setUserFrames(newFrames);
                updateAvailableFrames(newFrames);
                toast.success(`¡Has comprado el ${frame.name}!`);
            } else if (userFrames.includes(frameId)) {
                toast.info('Ya posees este marco.');
            } else {
                toast.error('No tienes suficientes puntos para comprar este marco.');
            }
        };

        const updateAvailableFrames = (frames) => {
            const available = profileFrames.filter(frame => frames.includes(frame.id) || frame.id === 'default');
            setAvailableFrames(available);
        };

        const handleSave = async () => {
            if (user) {
                let photoURL = user.photoURL;
        
                if (profileImage) {
                    const imageRef = storageRef(storage, `profileImages/${user.uid}`);
                    await uploadBytes(imageRef, profileImage);
                    photoURL = await getDownloadURL(imageRef);
                }
        
                await updateProfile(user, { displayName: fullName, photoURL });
                await set(databaseRef(database, `users/${user.uid}`), {
                    fullName,
                    email: user.email,
                    bio,
                    birthdate,
                    location,
                    points,
                    level,
                    achievements,
                    selectedFrame,
                    frames: userFrames,
                    biometricEnabled
                });
        
                setImageUrl(photoURL);
                toast.success('Perfil actualizado con éxito', {
                    className: 'custom-toast-success'
                });
            }
        };

        const handleLogoutClick = () => {
            toast.warn(
                <div className="custom-toast-content">
                    <p>¿Estás seguro de que quieres cerrar sesión?</p>
                    <div className="custom-toast-buttons">
                        <button
                            onClick={handleLogoutConfirm}
                            className="custom-toast-button confirm-button"
                        >
                            Confirmar
                        </button>
                        <button
                            onClick={() => toast.dismiss()}
                            className="custom-toast-button cancel-button"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>,
                {
                    position: "top-center",
                    autoClose: false,
                    closeOnClick: false,
                    pauseOnHover: true,
                    draggable: false,
                    closeButton: false,
                    className: 'custom-toast-warn'
                }
            );
        };

        const handleLogoutConfirm = async () => {
            try {
                // Simplemente cerramos la sesión sin tocar la base de datos
                await signOut(auth);
                
                // Limpiamos el estado local
                setUser(null);
                setBiometricEnabled(false);
                setFullName('');
                setBio('');
                setProfileImage(null);
                setImageUrl('');
                setBirthdate('');
                setLocation('');
                setEmail('');
                setPoints(0);
                setLevel(1);
                setAchievements({});
                setSelectedFrame('default');
                setAvailableFrames([]);
                setUserFrames(['default']);
                setPurchasableFrames([]);
                setHasCollaboratorBadge(false);
        
                toast.success('Sesión cerrada con éxito', {
                    className: 'custom-toast-success'
                });
        
                // Opcional: redirigir al usuario a la página de inicio o de login
                navigate('/login'); // Asegúrate de tener importado useNavigate de react-router-dom
            } catch (error) {
                console.error('Error de cierre de sesión:', error);
                toast.error('Error al cerrar sesión. Por favor, intenta de nuevo.', {
                    className: 'custom-toast-error'
                });
            }
        };

        const handleEnableBiometric = () => {
            setShowBiometricModal(true);
        };

        const handleBiometricConfirm = async (enabled) => {
            try {
                const userRef = databaseRef(database, `users/${auth.currentUser.uid}`);
                await update(userRef, {
                    biometricEnabled: enabled
                });
                setBiometricEnabled(enabled);
                setShowBiometricModal(false);
                toast.success(enabled ? 'Autenticación biométrica activada' : 'Autenticación biométrica desactivada');
                console.log('Biometric state updated:', enabled);
            } catch (error) {
                console.error('Error al actualizar la autenticación biométrica:', error);
                toast.error('Error al actualizar la configuración biométrica. Por favor, intenta de nuevo.');
            }
        };

        const handleLogoutCancel = () => {
            setShowLogoutAlert(false);
        };

        const navigateToRewards = () => {
            window.scrollTo(0, 0);
            navigate('/rewards');
        };

        return (
            <div className="page profile-page">
                <div className="profile-header">
                    <h2 className="page-title">
                        <User size={24} className="title-icon" />
                        <span>Perfil</span>
                    </h2>
                    <div className="profile-stats">
                        <div className="profile-level">
                            <span>Nivel {level}</span>
                        </div>
                        <div className="profile-points">
                            <Star size={16} className="points-icon" />
                            <span>{points}</span>
                        </div>
                    </div>
                </div>
    
                <div className="profile-content">
                    <div className="profile-main">
                        <div className="profile-image-section">
                            <div className="profile-image-container">
                                <div className={`profile-frame frame-${selectedFrame}`}>
                                    <img src={imageUrl || 'https://via.placeholder.com/150'} alt="Foto de perfil" className="profile-image" />
                                </div>
                                {hasCollaboratorBadge && (
                                    <div className="collaborator-badge">
                                        <Handshake size={24} />
                                    </div>
                                )}
                                <label htmlFor="profile-image-input" className="profile-image-edit">
                                    <Edit3 size={18} />
                                    <input
                                        id="profile-image-input"
                                        type="file"
                                        onChange={handleImageChange}
                                        accept="image/*"
                                        className="profile-image-input"
                                    />
                                </label>
                            </div>
                            <div className="profile-frame-select-container">
                                <select 
                                    className={`profile-frame-select frame-${selectedFrame}`}
                                    value={selectedFrame}
                                    onChange={(e) => setSelectedFrame(e.target.value)}
                                >
                                    {availableFrames.map((frame) => (
                                        <option key={frame.id} value={frame.id}>
                                            {frame.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <br />
                        <div className="profile-info-section">
                            <div className="input-group">
                                <label htmlFor="fullName">Nombre completo</label>
                                <input
                                    id="fullName"
                                    type="text"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="input"
                                />
                            </div>
                            <div className="input-group">
                                <label htmlFor="email">Correo electrónico</label>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    readOnly
                                    className="input-email"
                                />
                            </div>
                            <div className="input-group">
                                <label htmlFor="bio">Biografía</label>
                                <textarea
                                    id="bio"
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    className="input"
                                />
                            </div>
                        </div>
                    </div>
    
                    <div className="profile-details">
                        <div className="input-group">
                            <label htmlFor="birthdate">Fecha de nacimiento</label>
                            <input
                                id="birthdate"
                                type="date"
                                value={birthdate}
                                onChange={(e) => setBirthdate(e.target.value)}
                                className="input"
                            />
                        </div>
                        <div className="input-group">
                            <label htmlFor="location">Ubicación</label>
                            <input
                                id="location"
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                className="input"
                            />
                        </div>
                    </div>
    
                    <div className="profile-actions">
                        <button onClick={handleSave} className="button save-button">Guardar cambios</button>
                        <button onClick={navigateToRewards} className="button rewards-button">
                            <ShoppingBag size={18} />
                            Canjea tus puntos
                        </button>
                        <button onClick={handleEnableBiometric} className="button biometric-button">
                            <ScanFace size={18} />
                            {biometricEnabled ? 'Desactivar autenticación biométrica' : 'Activar autenticación biométrica'}
                        </button>
                    </div>
    
                    <div className="profile-settings">
                        <div className="theme-toggle-container">
                            <div className="theme-buttons">
                                <button onClick={toggleTheme} className="button theme-toggle">
                                    {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                                    <span>{theme === 'light' ? 'Tema oscuro' : 'Tema claro'}</span>
                                </button>
                                {hasNeonTheme && (
                                    <button onClick={toggleNeonTheme} className="button neon-theme-toggle">
                                        <Star size={18} />
                                        <span>{theme === 'neon' ? 'Desactivar neón' : 'Activar neón'}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                        <button onClick={openTutorial} className="button tutorial-button">
                            <HelpCircle size={18} />
                            <span>Cómo usar la app</span>
                        </button>
                        <button onClick={handleLogoutClick} className="button logout-button">
                            <LogOut size={18} />
                            <span>Cerrar sesión</span>
                        </button>
                    </div>
                </div>
                <br />

                <BiometricModal
                    isOpen={showBiometricModal}
                    onClose={() => setShowBiometricModal(false)}
                    onConfirm={handleBiometricConfirm}
                    biometricEnabled={biometricEnabled}
                />
            </div>
        );
    };
    
    export default Profile;