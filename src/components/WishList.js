import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { database, auth } from '../services/firebase';
import { ref, push, remove, onValue, set, update, get } from 'firebase/database';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { Edit2, Trash2, Settings } from 'lucide-react';
import { OpenStreetMapProvider } from 'leaflet-geosearch';
import ConfigEventModal from './ConfigEventModal';
import 'leaflet/dist/leaflet.css';
import 'leaflet-geosearch/dist/geosearch.css';
import EditEventModal from './EditEventModal';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import AchievementsModal from './AchievementsModal';
import { Award } from 'lucide-react';
import '../App.css';
import CommentsModal from './CommentsModal';
import { useTransition, animated, config, useSpring } from 'react-spring';
import { Edit3, MapPin, Paperclip, AlertTriangle, CalendarFold, Search, Tag, Plus, List, Calendar, Plane, Utensils, Sparkles, Film, Gift, Briefcase, Mountain, Home, Book } from 'lucide-react';
import { debounce } from 'lodash';
import { toast } from 'react-toastify';
import ReactConfetti from 'react-confetti';
import PrioritySelect from './PrioritySelect';
import { Mic } from 'lucide-react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import Modal from 'react-modal';
import SmartReminders from './SmartReminders';
import '../styles/SmartReminders.css';

Modal.setAppElement('#root');

const provider = new OpenStreetMapProvider();

const WishList = () => {
    const { listId } = useParams();
    const [listTitle, setListTitle] = useState('');

    useEffect(() => {
        if (listId) {
            const listRef = ref(database, `sharedLists/${listId}`);
            onValue(listRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    setListTitle(data.name || `Lista compartida ${listId}`);
                } else {
                    setListTitle(`Lista compartida ${listId}`);
                }
            });
        }
    }, [listId]);
    const [events, setEvents] = useState([]);
    const [newEvent, setNewEvent] = useState({ 
        title: '', 
        date: null,
        location: '', 
        category: '',
        priority: '',
        coordinates: [51.505, -0.09],
        comments: []
    });
    const [showMap, setShowMap] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [error, setError] = useState(null);
    const [alertConfig, setAlertConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
    const [editingEvent, setEditingEvent] = useState(null);
    const [tags, setTags] = useState([]);
    const [newTag, setNewTag] = useState('');
    const [showTagsInput, setShowTagsInput] = useState(false);
    const [showNewEventForm, setShowNewEventForm] = useState(false);
    const [commentModalOpen, setCommentModalOpen] = useState(false);
    const [currentEvent, setCurrentEvent] = useState(null);
    const navigate = useNavigate();
    const [configEvent, setConfigEvent] = useState(null);
    const [isSearching, setIsSearching] = useState(false);
    const [mapKey, setMapKey] = useState(0);
    const [showAchievements, setShowAchievements] = useState(false);
    const [achievements, setAchievements] = useState({
        1: { // Nivel 1
            'Primer evento': false,
            'Primer comentario': false,
            'Primera lista compartida': false,
        },
        2: { // Nivel 2
            'Cinco eventos': false,
            'Tres comentarios': false,
            'Dos listas compartidas': false,
        },
        3: { // Nivel 3
            'Diez eventos': false,
            'Cinco comentarios': false,
            'Tres listas compartidas': false,
        },
        4: { // Nivel 4
            'Veinte eventos': false,
            'Diez comentarios': false,
            'Cinco listas compartidas': false,
        },
        5: { // Nivel 5
            'Cincuenta eventos': false,
            'Veinte comentarios': false,
            'Diez listas compartidas': false,
        }
    });
    const [points, setPoints] = useState(0);
    const [level, setLevel] = useState(1);
    const [showLevelUpAnimation, setShowLevelUpAnimation] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [sharedListCount, setSharedListCount] = useState(0);
    const [categories, setCategories] = useState(["Viajes", "Restaurantes", "Experiencias", "Películas y Series", "Eventos", "Regalos Mutuos", "Hobbies y Proyectos", "Deportes y Aventura", "Mejoras del Hogar", "Lectura"]);
    const [newCategory, setNewCategory] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const { transcript, resetTranscript } = useSpeechRecognition();
    const [capturedInfo, setCapturedInfo] = useState('');
    const [newEventTags, setNewEventTags] = useState([]);

    useEffect(() => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            const userRef = ref(database, `users/${currentUser.uid}`);
            onValue(userRef, (snapshot) => {
                const userData = snapshot.val() || {};
                setAchievements(userData.achievements || {});
                setPoints(userData.points || 0);
                setLevel(userData.level || 1);
                if (userData.categories) {
                    setCategories(prevCategories => 
                        [...new Set([...prevCategories, ...userData.categories])]
                    );
                }
                
                // Obtener el número de listas compartidas
                const sharedListsRef = ref(database, `users/${currentUser.uid}/sharedLists`);
                get(sharedListsRef).then((sharedListsSnapshot) => {
                    const sharedListsCount = sharedListsSnapshot.exists() ? Object.keys(sharedListsSnapshot.val()).length : 0;
                    setSharedListCount(sharedListsCount);
                    updateAchievements(events.length, 0, sharedListsCount);
                });
            });
        }
    }, []);

    const addCustomCategory = () => {
        if (newCategory && !categories.includes(newCategory)) {
            setCategories(prevCategories => [...prevCategories, newCategory]);
            setNewCategory('');
        }
    };

    const debouncedHandleLocationSearch = useCallback(
        debounce((query) => {
            if (query.length > 2) {
                setIsSearching(true);
                provider.search({ query }).then(results => {
                    setSearchResults(results);
                    setIsSearching(false);
                });
            } else {
                setSearchResults([]);
                setIsSearching(false);
            }
        }, 300),
        []
    );

    const handleConfigSave = (updatedEvent) => {
        const currentUser = auth.currentUser;
        if (!currentUser) {
            setError('Debes estar autenticado para realizar esta acción.');
            return;
        }
    
        const updates = {
            canEdit: updatedEvent.canEdit,
            isPrivate: updatedEvent.isPrivate
        };
    
        let eventRef;
        if (listId) {
            // Lista compartida
            eventRef = ref(database, `sharedLists/${listId}/events/${updatedEvent.owner}/${updatedEvent.id}`);
        } else {
            // Lista personal
            eventRef = ref(database, `users/${updatedEvent.owner}/events/${updatedEvent.id}`);
        }
    
        update(eventRef, updates)
            .then(() => {
                console.log('Configuración del evento actualizada con éxito');
                // Actualizar el estado local
                setEvents(prevEvents =>
                    prevEvents.map(event =>
                        event.id === updatedEvent.id
                            ? { ...event, ...updates }
                            : event
                    )
                );
                setConfigEvent(null);
            })
            .catch((error) => {
                console.error('Error al actualizar la configuración del evento:', error);
                setError('Error al actualizar la configuración. Por favor, intenta de nuevo.');
            });
    };

    const transitions = useTransition(events, {
        from: { opacity: 0, scale: 0.9 },
        enter: { opacity: 1, scale: 1 },
        leave: { opacity: 0, scale: 0.9 },
        keys: event => event.id,
        config: { ...config.gentle, duration: 200 }
    });

    const formAnimation = useSpring({
        maxHeight: showNewEventForm ? '1000px' : '0px',
        opacity: showNewEventForm ? 1 : 0,
        transform: showNewEventForm ? 'translateY(0%)' : 'translateY(-5%)',
        overflow: 'hidden',
        config: { tension: 180, friction: 12 }
    });

    useEffect(() => {
        const fetchListData = async () => {
            const currentUser = auth.currentUser;
            if (currentUser) {
                let eventsRef;
                if (listId) {
                    // Lista compartida
                    const listRef = ref(database, `sharedLists/${listId}`);
                    const snapshot = await get(listRef);
                    const listData = snapshot.val();
                    if (listData) {
                        const otherUsers = listData.owners.filter(uid => uid !== currentUser.uid);
                        if (otherUsers.length > 0) {
                            const otherUserRef = ref(database, `users/${otherUsers[0]}`);
                            const otherUserSnapshot = await get(otherUserRef);
                            const otherUserData = otherUserSnapshot.val();
                            const displayName = otherUserData.displayName || otherUserData.email;
                            const truncatedName = displayName.length > 20 ? displayName.substring(0, 20) + '...' : displayName;
                            setListTitle(`Lista compartida con: ${truncatedName}`);
                        } else {
                            setListTitle('Lista compartida');
                        }
                        eventsRef = ref(database, `sharedLists/${listId}/events`);
                    }
                } else {
                    // Lista personal
                    eventsRef = ref(database, `users/${currentUser.uid}/events`);
                    setListTitle(
                        <span className="list-title">
                            <List size={30} className="list-icon" />
                            Eventos Personales
                        </span>
                    );
                }

                if (eventsRef) {
                    onValue(eventsRef, (snapshot) => {
                        const data = snapshot.val();
                        if (data) {
                            const eventList = listId
                                ? Object.entries(data).flatMap(([userId, userEvents]) => 
                                    Object.entries(userEvents).map(([eventId, eventData]) => ({
                                        id: eventId,
                                        ...eventData,
                                        owner: userId
                                    }))
                                )
                                : Object.entries(data).map(([eventId, eventData]) => ({
                                    id: eventId,
                                    ...eventData,
                                    owner: currentUser.uid
                                }));
                            setEvents(eventList);
                        } else {
                            setEvents([]);
                        }
                    });
                }

            // Obtener el número de listas compartidas
            const sharedListsRef = ref(database, `users/${currentUser.uid}/sharedLists`);
            const sharedListsSnapshot = await get(sharedListsRef);
            const sharedListsCount = sharedListsSnapshot.exists() ? Object.keys(sharedListsSnapshot.val()).length : 0;
            setSharedListCount(sharedListsCount);

            // Llamar a updateAchievements con el nuevo conteo de listas compartidas
            updateAchievements(events.length, 0, sharedListsCount);
        }
        };

        fetchListData();
    }, [events.length]);

    const showToast = (message, type = 'info') => {
            toast[type](message, {
            position: "top-center",
            autoClose: 3000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
        });
    };

    const closeAlert = () => {
        setAlertConfig({ ...alertConfig, isOpen: false });
    };

    const addEvent = async (e) => {
        e.preventDefault();
        const currentUser = auth.currentUser;
        if (currentUser) {
            let eventCategory = newEvent.category;
            if (newEvent.category === 'custom' && newCategory) {
                eventCategory = newCategory;
                // Añadir la nueva categoría a la lista de categorías
                setCategories(prevCategories => [...prevCategories, newCategory]);
            } else if (!eventCategory) {
                // Si no hay categoría, establecemos una por defecto
                eventCategory = 'Sin categoría';
            }
    
            const eventData = {
                ...newEvent,
                category: eventCategory,
                date: newEvent.date ? newEvent.date.toISOString() : null,
                coordinates: newEvent.coordinates.map(coord => parseFloat(coord.toFixed(6))),
                owner: currentUser.uid,
                priority: newEvent.priority || 'Media',
                tags: newEventTags // Usar newEventTags en lugar de newEvent.tags || tags
            };
    
            // Eliminar propiedades undefined o null
            Object.keys(eventData).forEach(key => 
                (eventData[key] === undefined || eventData[key] === null) && delete eventData[key]
            );
            
            // Guardar la nueva categoría si es personalizada
            if (newEvent.category === 'custom' && newCategory) {
                const userRef = ref(database, `users/${currentUser.uid}`);
                const userSnapshot = await get(userRef);
                const userData = userSnapshot.val() || {};
                const userCategories = userData.categories || [];
                if (!userCategories.includes(newCategory)) {
                    await update(userRef, {
                        categories: [...userCategories, newCategory]
                    });
                }
            }
        
            let eventRef;
            if (listId) {
                eventRef = ref(database, `sharedLists/${listId}/events/${currentUser.uid}`);
            } else {
                eventRef = ref(database, `users/${currentUser.uid}/events`);
            }
        
            try {
                await push(eventRef, eventData);
                showToast('Evento añadido con éxito', 'success');
                resetNewEvent();
                setTags([]);
                updateAchievements(events.length + 1, 0, listId ? 1 : 0);
            } catch (error) {
                console.error('Error al añadir evento:', error);
                showToast('Error al añadir evento. Por favor, intenta de nuevo.', 'error');
            }
        }
    };

    const handleEditEvent = (editedEvent) => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            if (listId && editedEvent.owner !== currentUser.uid && !editedEvent.canEdit) {
                setError('No tienes permiso para editar este evento.');
                return;
            }
    
            const eventRef = listId
                ? ref(database, `sharedLists/${listId}/events/${editedEvent.owner}/${editedEvent.id}`)
                : ref(database, `users/${editedEvent.owner}/events/${editedEvent.id}`);
    
            const updatedEvent = {
                ...editedEvent,
                date: editedEvent.date
            };
    
            if (listId) {
                updatedEvent.lastEditedBy = currentUser.displayName || currentUser.email;
                updatedEvent.lastEditedAt = new Date().toISOString();
            }
    
            set(eventRef, updatedEvent)
                .then(() => {
                    console.log('Evento actualizado con éxito');
                    setEditingEvent(null);
                })
                .catch((error) => {
                    console.error('Error al actualizar evento:', error);
                    setError('Error al actualizar evento. Por favor, intenta de nuevo.');
                });
        }
    };

    const resetNewEvent = () => {
        setNewEvent({ 
            title: '', 
            date: null,
            location: '', 
            category: '',
            priority: '',
            coordinates: [51.505, -0.09],
            comments: []
        });
        setNewEventTags([]); // Resetear newEventTags en lugar de tags
        setShowMap(false);
        setSearchResults([]);
    };

    const deleteEvent = (eventId, eventOwner) => {
        toast.warn(
            <div>
                <p>¿Estás seguro que quieres eliminar este evento?</p>
                <div className="toast-buttons">
                    <button
                        onClick={() => {
                            const currentUser = auth.currentUser;
                            if (currentUser && (currentUser.uid === eventOwner || !listId)) {
                                const eventRef = listId
                                    ? ref(database, `sharedLists/${listId}/events/${eventOwner}/${eventId}`)
                                    : ref(database, `users/${currentUser.uid}/events/${eventId}`);
                                remove(eventRef)
                                    .then(() => {
                                        setEvents(events.filter(event => event.id !== eventId));
                                        toast.success('Evento eliminado con éxito');
                                    })
                                    .catch((error) => {
                                        console.error('Error al eliminar el evento:', error);
                                        toast.error('Error al eliminar el evento. Por favor, intenta de nuevo.');
                                    });
                            } else {
                                toast.error('No tienes permiso para eliminar este evento.');
                            }
                            toast.dismiss();
                        }}
                        className="toast-button toast-button-confirm"
                    >
                        Confirmar
                    </button>
                    <button
                        onClick={() => toast.dismiss()}
                        className="toast-button toast-button-cancel"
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
                closeButton: false
            }
        );
    };

    const selectLocation = (result) => {
        setNewEvent(prev => ({
            ...prev,
            location: result.label,
            coordinates: [result.y, result.x]
        }));
        setSearchResults([]);
        setShowMap(true);
        setMapKey(prevKey => prevKey + 1);
    };

    const LocationPicker = () => {
        useMapEvents({
            click(e) {
                setNewEvent(prev => ({ ...prev, coordinates: [e.latlng.lat, e.latlng.lng] }));
            },
        });

        return (
            <Marker position={newEvent.coordinates}>
                <Popup>{newEvent.location || 'Selected location'}</Popup>
            </Marker>
        );
    };

    const addTag = (e) => {
        e.preventDefault(); // Prevenir la creación del evento
        if (newTag.trim() !== '' && !newEventTags.includes(newTag.trim())) {
            setNewEventTags([...newEventTags, newTag.trim()]);
            setNewTag('');
        }
    };
    
    const removeTag = (tagToRemove) => {
        setNewEventTags(newEventTags.filter(tag => tag !== tagToRemove));
    };

    const truncateLocation = (location, maxLength = 20) => {
        if (!location) return '';
        return location.length > maxLength ? location.substring(0, maxLength) + '...' : location;
    };

    const CustomInput = React.forwardRef(({ value, onClick }, ref) => (
        <div className="input-wrapper custom-date-input" onClick={onClick} ref={ref}>
            <CalendarFold size={18} className="input-icon" />
            <input value={value} readOnly className="input" placeholder="Seleccionar fecha" />
        </div>
    ));

    const openCommentModal = (event) => {
        setCurrentEvent(event);
        setCommentModalOpen(true);
    };

    const addComment = (newComment) => {
        if (currentEvent && newComment.text) {
            const commentData = {
                id: Date.now(),
                text: newComment.text,
                isPrivate: newComment.isPrivate,
                author: auth.currentUser.uid,
                createdAt: new Date().toISOString()
            };
    
            const updatedComments = [...(currentEvent.comments || []), commentData];
            const eventRef = listId
                ? ref(database, `sharedLists/${listId}/events/${currentEvent.owner}/${currentEvent.id}`)
                : ref(database, `users/${currentEvent.owner}/events/${currentEvent.id}`);
    
            update(eventRef, { comments: updatedComments })
                .then(() => {
                    console.log('Comentario añadido con éxito');
                    setEvents(prevEvents => 
                        prevEvents.map(event => 
                            event.id === currentEvent.id 
                                ? { ...event, comments: updatedComments } 
                                : event
                        )
                    );
                    setCurrentEvent({ ...currentEvent, comments: updatedComments });
                    updateAchievements(events.length, updatedComments.length, listId ? 1 : 0);
                })
                .catch((error) => {
                    console.error('Error al añadir comentario:', error);
                    setError('Error al añadir comentario. Por favor, intenta de nuevo.');
                });
        }
    };
    
    const deleteComment = (commentId) => {
        if (currentEvent) {
            const updatedComments = currentEvent.comments.filter(comment => comment.id !== commentId);
            const eventRef = listId
                ? ref(database, `sharedLists/${listId}/events/${currentEvent.owner}/${currentEvent.id}`)
                : ref(database, `users/${currentEvent.owner}/events/${currentEvent.id}`);
    
            update(eventRef, { comments: updatedComments })
                .then(() => {
                    console.log('Comentario eliminado con éxito');
                    setEvents(prevEvents => 
                        prevEvents.map(event => 
                            event.id === currentEvent.id 
                                ? { ...event, comments: updatedComments } 
                                : event
                        )
                    );
                    setCurrentEvent({ ...currentEvent, comments: updatedComments });
                })
                .catch((error) => {
                    console.error('Error al eliminar comentario:', error);
                    setError('Error al eliminar comentario. Por favor, intenta de nuevo.');
                });
        }
    };

    const checkLevelUp = useCallback((newPoints) => {
        const newLevel = Math.min(Math.floor(newPoints / 100) + 1, 5); // Máximo nivel 5
        if (newLevel > level) {
            setLevel(newLevel);
            setShowLevelUpAnimation(true);
            setShowConfetti(true);
            setTimeout(() => {
                setShowLevelUpAnimation(false);
                setShowConfetti(false);
            }, 5000);
            showToast(`¡Has subido al nivel ${newLevel}!`, 'success');
    
            // Guardar nuevo nivel en Firebase
            const userRef = ref(database, `users/${auth.currentUser.uid}`);
            update(userRef, { level: newLevel });
        }
    }, [level, showToast]);

    const updateAchievements = useCallback((eventCount, commentCount, sharedListCount) => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            const userRef = ref(database, `users/${currentUser.uid}`);
            get(userRef).then((snapshot) => {
                const userData = snapshot.val() || {};
                let newAchievements = { ...userData.achievements } || {};
                let newPoints = userData.points || 0;
                let achievedSomething = false;
    
                const checkAndUpdateAchievement = (level, name, condition, points) => {
                    if (condition && (!newAchievements[level] || !newAchievements[level][name])) {
                        if (!newAchievements[level]) newAchievements[level] = {};
                        newAchievements[level][name] = true;
                        newPoints += points;
                        achievedSomething = true;
                        console.log(`Logro desbloqueado: ${name}`);
                    }
                };

                // Actualizar logros para eventos
                for (let i = 1; i <= 20; i++) {
                    const eventThreshold = i * 2;
                    const basePoints = i * 30;
                    checkAndUpdateAchievement(i, `${eventThreshold} eventos`, eventCount >= eventThreshold, basePoints);
                }

                // Actualizar logros para comentarios
                for (let i = 1; i <= 20; i++) {
                    const commentThreshold = i * 2;
                    const basePoints = i * 30;
                    checkAndUpdateAchievement(i, `${commentThreshold} comentarios`, commentCount >= commentThreshold, basePoints);
                }

                // Actualizar logros para listas compartidas
                for (let i = 1; i <= 20; i++) {
                    const sharedListThreshold = i * 2;
                    const basePoints = i * 30;
                    checkAndUpdateAchievement(i, `${sharedListThreshold} listas compartidas`, sharedListCount >= sharedListThreshold, basePoints + 40);
                }
    
                if (achievedSomething) {
                    setAchievements(newAchievements);
                    setPoints(newPoints);
                    checkLevelUp(newPoints);
                    showToast('¡Has desbloqueado un nuevo logro!', 'success');
    
                    // Guardar en Firebase
                    update(userRef, {
                        achievements: newAchievements,
                        points: newPoints,
                    });
                }
            });
        }
    }, [checkLevelUp, showToast]);

    const levelUpAnimation = useSpring({
        opacity: showLevelUpAnimation ? 1 : 0,
        transform: showLevelUpAnimation ? 'scale(1)' : 'scale(0)',
        config: { tension: 300, friction: 10 },
    });

    useEffect(() => {
        if (events.length > 0) {
            updateAchievements(events.length, 0, sharedListCount);
        }
    }, [events, sharedListCount]);

    const startRecording = () => {
        setIsRecording(true);
        resetTranscript();
        SpeechRecognition.startListening({ continuous: true, language: 'es-ES' });
    };

    const stopRecording = async () => {
        setIsRecording(false);
        SpeechRecognition.stopListening();
        await processTranscript(transcript);
    };

    const processTranscript = async (text) => {
        const newEventData = { ...newEvent };
    
        // Título
        const titleRegex = /(?:.*?(?:quiero|necesito|deseo|me gustaría|por favor|puedes|podrías|voy a|vamos a|hay que|tengo que|debo|debemos|podemos|podríamos)?\s*(?:crear|añadir|agregar|poner|registrar|anotar|apuntar|escribir)?\s*(?:un|una|el|la)?\s*(?:evento|actividad|tarea|cita|recordatorio|nota)?\s*(?:que se llame|llamad[oa]|titulad[oa]|con (?:el )?título|cuyo título (?:es|sea)|(?:con|de) nombre)?\s*[:;]?\s*)(.+)/i;
        const titleMatch = text.match(titleRegex);
        if (titleMatch) {
            let rawTitle = titleMatch[1].trim();
            
            // Eliminar palabras y frases relacionadas con fechas
            const dateRelatedPhrases = [
                'para el', 'el día', 'la fecha', 'fechado', 'con fecha', 
                'mañana', 'hoy', 'pasado mañana', 'ayer', 'anteayer',
                'esta semana', 'la próxima semana', 'la semana que viene',
                'este mes', 'el próximo mes', 'el mes que viene',
                'este año', 'el próximo año', 'el año que viene',
                'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
                'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
            ];
            const dateRegex = new RegExp(`\\b(${dateRelatedPhrases.join('|')})\\b|\\d{1,2}\\s+de\\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\\s+(?:del?\\s+)?\\d{4})?`, 'gi');
            rawTitle = rawTitle.replace(dateRegex, '');

            // Eliminar otras frases comunes al final del título
            const endPhrases = [
                'en', 'ubicado en', 'localizado en', 'con prioridad',
                'de categoría', 'etiquetado como'
            ];
            const endRegex = new RegExp(`\\s*(${endPhrases.join('|')}).*$`, 'i');
            rawTitle = rawTitle.replace(endRegex, '');

            // Eliminar palabras iniciales comunes
            rawTitle = rawTitle.replace(/^(que|sea|es|será|sería|va a ser|tiene que ser)\s+/i, '');

            // Eliminar espacios múltiples y recortar
            rawTitle = rawTitle.replace(/\s+/g, ' ').trim();

            if (rawTitle) {
                newEventData.title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1).toLowerCase();
            }
        }
    
        // Fecha
        const dateRegex = /(?:(?:para|el|del|este|próximo|siguiente)?\s*(?:día|fecha))?\s*(\d{1,2})\s*(?:de|del)?\s*(\w+)(?:\s*(?:del?|en|de)?\s*(\d{4}|(?:este año|el próximo año|el año que viene)))?|(?:hoy|mañana|pasado mañana|ayer|anteayer|esta semana|la próxima semana|este mes|el próximo mes|el mes que viene)/i;
        const dateMatch = text.match(dateRegex);
        if (dateMatch) {
            let date;
            const today = new Date();
            today.setHours(0, 0, 0, 0); // Asegurarse de que 'today' esté al inicio del día

            if (dateMatch[1] && dateMatch[2]) {
                // Procesar fecha específica
                const day = parseInt(dateMatch[1], 10);
                const month = dateMatch[2].toLowerCase();
                let year = dateMatch[3] ? (dateMatch[3].match(/\d{4}/) ? parseInt(dateMatch[3], 10) : today.getFullYear()) : today.getFullYear();
                if (dateMatch[3] && (dateMatch[3].includes('próximo') || dateMatch[3].includes('viene'))) {
                    year++;
                }
                const months = {
                    'enero': 0, 'febrero': 1, 'marzo': 2, 'abril': 3, 'mayo': 4, 'junio': 5,
                    'julio': 6, 'agosto': 7, 'septiembre': 8, 'octubre': 9, 'noviembre': 10, 'diciembre': 11
                };
                if (months.hasOwnProperty(month)) {
                    date = new Date(year, months[month], day);
                }
            } else {
                // Procesar fecha relativa
                const dayOfWeek = today.getDay();
                switch (dateMatch[0].toLowerCase()) {
                    case 'hoy': 
                        date = new Date(today);
                        break;
                    case 'mañana': 
                        date = new Date(today.getTime() + 86400000);
                        break;
                    case 'pasado mañana': 
                        date = new Date(today.getTime() + 2 * 86400000);
                        break;
                    case 'ayer': 
                        date = new Date(today.getTime() - 86400000);
                        break;
                    case 'anteayer': 
                        date = new Date(today.getTime() - 2 * 86400000);
                        break;
                    case 'esta semana': 
                        date = new Date(today.getTime() + (7 - dayOfWeek) * 86400000);
                        break;
                    case 'la próxima semana': 
                        date = new Date(today.getTime() + (7 - dayOfWeek + 7) * 86400000);
                        break;
                    case 'este mes': 
                        date = new Date(today.getFullYear(), today.getMonth() + 1, 0);
                        break;
                    case 'el próximo mes':
                    case 'el mes que viene': 
                        let nextMonth = today.getMonth() + 1;
                        let yearForNextMonth = today.getFullYear();
                        if (nextMonth > 11) {
                            nextMonth = 0;
                            yearForNextMonth++;
                        }
                        date = new Date(yearForNextMonth, nextMonth, 1);
                        break;
                }
            }
            if (date) {
                newEventData.date = date;
            }
        }
    
        // Ubicación
        const locationRegex = /(?:en|ubicad[oa] en|localizad[oa] en|situad[oa] en|que (?:será|es|va a ser) en|el lugar es|la dirección es|la ubicación es)\s+(.+?)(?=\s+(?:y|que|con|prioridad|categoría|etiquetas?|el día|el|la fecha|para el)|\.|$)/i;
        const locationMatch = text.match(locationRegex);
        if (locationMatch) {
            let location = locationMatch[1].trim();
            
            // Limpiar la ubicación
            location = location
                .replace(/\s+la\s*$/, '') // Eliminar "la" al final
                .replace(/^(en|el|la)\s+/, '') // Eliminar "en", "el", "la" al principio
                .replace(/\s+(de|del|de la)\s+/, ' ') // Simplificar "de", "del", "de la"
                .trim();

            // Normalizar nombres de lugares comunes
            const commonPlaces = {
                'estadio': 'Estadio',
                'parque': 'Parque',
                'plaza': 'Plaza',
                'avenida': 'Av.',
                'calle': 'Calle',
                'universidad': 'Universidad',
                'museo': 'Museo',
                'teatro': 'Teatro',
                'café': 'Café',
                'restaurante': 'Restaurante',
                'hotel': 'Hotel',
                'aeropuerto': 'Aeropuerto',
                'estación': 'Estación'
            };

            Object.keys(commonPlaces).forEach(key => {
                const regex = new RegExp(`\\b${key}\\b`, 'gi');
                location = location.replace(regex, commonPlaces[key]);
            });

            newEventData.location = location;

            try {
                const results = await provider.search({ query: location });
                if (results.length > 0) {
                    newEventData.coordinates = [results[0].y, results[0].x];
                    
                    // Agregar información adicional si está disponible
                    if (results[0].label) {
                        newEventData.formattedAddress = results[0].label;
                    }
                    if (results[0].raw && results[0].raw.address) {
                        newEventData.addressDetails = results[0].raw.address;
                    }
                } else {
                    console.log("No se encontraron resultados para la ubicación:", location);
                }
            } catch (error) {
                console.error("Error al buscar coordenadas:", error);
            }

            // Si no se encontraron coordenadas, intentar una búsqueda más general
            if (!newEventData.coordinates) {
                try {
                    const generalResults = await provider.search({ query: `${location}, Argentina` });
                    if (generalResults.length > 0) {
                        newEventData.coordinates = [generalResults[0].y, generalResults[0].x];
                        newEventData.formattedAddress = generalResults[0].label;
                        console.log("Se encontró una ubicación aproximada:", generalResults[0].label);
                    }
                } catch (error) {
                    console.error("Error en la búsqueda general de ubicación:", error);
                }
            }
        }
    
        // Categoría
        const categoryRegex = /(?:categoría|categoria|tipo de evento|tipo|clase|grupo|pertenece a|es un[aa]?|clasifica(?:do|da) como)\s*(?:es|sea|sería|va a ser|:)?\s*(?:será|es)?\s*(.+?)(?=\s*(?:y|que|con|prioridad|etiquetas?|el día|la fecha|para el|en|ubicad[oa] en)|\.|$)/i;
        const categoryMatch = text.match(categoryRegex);
        if (categoryMatch) {
            let category = categoryMatch[1].trim();
            
            // Eliminar palabras específicas que no deberían ser parte de la categoría
            const wordsToRemove = ['será', 'la', 'el', 'los', 'las', 'un', 'una', 'es', 'unos', 'unas', 'de', 'del', 'que'];
            const removeWordsRegex = new RegExp(`^(${wordsToRemove.join('|')})\\s+|\\s+(${wordsToRemove.join('|')})\\s*$`, 'gi');
            category = category.replace(removeWordsRegex, '').trim();

            // Eliminar espacios múltiples
            category = category.replace(/\s+/g, ' ');

            // Capitalizar cada palabra
            const capitalizedCategory = category.split(' ')
                .filter(word => word.length > 0)
                .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                .join(' ');

            if (capitalizedCategory) {
                newEventData.category = capitalizedCategory;
                setCategories(prevCategories => {
                    if (prevCategories && !prevCategories.includes(capitalizedCategory)) {
                        return [...prevCategories, capitalizedCategory];
                    }
                    return prevCategories;
                });
            }
        }
    
        // Prioridad
        const priorityRegex = /(?:prioridad|importancia|urgencia|relevancia)\s*(?:es|sea|sería|va a ser|:)?\s*(alta|media|baja|muy alta|muy baja|normal|urgente|no urgente)/i;
        const priorityMatch = text.match(priorityRegex);
        if (priorityMatch) {
            let priority = priorityMatch[1].toLowerCase();
            switch (priority) {
                case 'muy alta':
                case 'urgente':
                    priority = 'Alta';
                    break;
                case 'normal':
                    priority = 'Media';
                    break;
                case 'muy baja':
                case 'no urgente':
                    priority = 'Baja';
                    break;
                default:
                    priority = priority.charAt(0).toUpperCase() + priority.slice(1);
            }
            newEventData.priority = priority;
        }
    
        // Etiquetas
        const tagsRegex = /(?:etiquetas?|tags?|marcad[oa] con|asociad[oa] a|relacionad[oa] con)\s*(?:son|serían|van a ser|:)?\s*(.+?)(?=\s*(?:y|que|con|de|prioridad|el día|la fecha|para el|en|ubicad[oa] en|categoría)|\.|$)/i;
        const tagsMatch = text.match(tagsRegex);
        if (tagsMatch) {
            let tagsString = tagsMatch[1].trim();
            
            // Eliminar palabras iniciales comunes
            tagsString = tagsString.replace(/^(las|los|son|serán)\s+/i, '');

            // Separar etiquetas
            let tagsList = tagsString.split(/[,;]|\s+(?:y|e|o|u|ni)\s+|\s+/).filter(tag => tag.trim().length > 0);

            // Limpiar y procesar cada etiqueta
            tagsList = tagsList.map(tag => {
                // Eliminar espacios en blanco y caracteres no deseados
                tag = tag.trim().replace(/^[#@]+|[#@]+$/g, '');
                
                // Eliminar palabras comunes al principio y final de cada etiqueta
                tag = tag.replace(/^(el|la|los|las|un|una|unos|unas)\s+/i, '');
                tag = tag.replace(/\s+(de|del|de la|de los|de las)$/i, '');
                
                // Convertir a minúsculas y capitalizar la primera letra de cada palabra
                return tag.split(/\s+/).map(word => 
                    word.toLowerCase().replace(/^\w/, c => c.toUpperCase())
                ).join(' ');
            });

            // Combinar etiquetas que deberían estar juntas (por ejemplo, "aire libre")
            const commonPhrases = ['aire libre', 'fin de semana', 'al aire libre', 'en vivo'];
            for (let i = 0; i < tagsList.length - 1; i++) {
                const phrase = `${tagsList[i]} ${tagsList[i+1]}`.toLowerCase();
                if (commonPhrases.includes(phrase)) {
                    tagsList[i] = phrase.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                    tagsList.splice(i+1, 1);
                }
            }

            // Eliminar etiquetas vacías y duplicados
            tagsList = [...new Set(tagsList.filter(tag => tag.length > 0))];

            // Limitar a un máximo de 5 etiquetas
            tagsList = tagsList.slice(0, 5);

            setNewEventTags(tagsList);
        }
    
        // Limpiar datos y actualizar estado
        const cleanedEventData = cleanEventData(newEventData);
        setNewEvent(cleanedEventData);
        setShowNewEventForm(true);
    
        // Actualizar información capturada
        setCapturedInfo(`Título: ${newEventData.title || 'No capturado'}
            Fecha: ${newEventData.date ? newEventData.date.toLocaleDateString() : 'No capturada'}
            Ubicación: ${newEventData.location || 'No capturada'}
            Categoría: ${newEventData.category || 'No capturada'}
            Prioridad: ${newEventData.priority || 'No capturada'}
            Etiquetas: ${newEventTags.join(', ')}`);
    };

    const cleanEventData = (eventData) => {
        const cleanedData = { ...eventData };
        Object.keys(cleanedData).forEach(key => {
            if (cleanedData[key] === '' || cleanedData[key] === null || cleanedData[key] === undefined) {
                delete cleanedData[key];
            }
        });
        return cleanedData;
    };

    const handleReminderClick = (eventId) => {
    const event = events.find(e => e.id === eventId);
    if (event) {
        // Si el evento está en esta lista, scrollea hasta él
        const eventElement = document.getElementById(`event-${eventId}`);
        if (eventElement) {
            eventElement.scrollIntoView({ behavior: 'smooth' });
        } else {
            // Si el evento no está en esta lista, navega a la página del mapa
            navigate('/map');
        }
    }
};

const ParentComponent = () => {
    const handleReminderClick = () => {
        console.log("Recordatorio clicado");
    };

    return (
        <ChildComponent onReminderClick={handleReminderClick} />
    );
};

const ChildComponent = ({ onReminderClick }) => {
    return (
        <button onClick={onReminderClick}>Recordatorio</button>
    );
};

    return (
        <div className="page wishlist-container">
            <h2 className="page-title">{listTitle}</h2>
            {error && <div className="error">{error}</div>}
            
            <div className="wishlist-actions">
                <button onClick={() => navigate('/calendar', { state: { events: events } })} className="action-button">
                    <Calendar size={20} />
                    <span>Calendario</span>
                </button>
                <button onClick={() => navigate('/search', { state: { events: events } })} className="action-button">
                    <Search size={20} />
                    <span>Búsqueda</span>
                </button>
                <button onClick={() => setShowTagsInput(!showTagsInput)} className="action-button">
                    <Tag size={20} />
                    <span>Etiquetas</span>
                </button>
                <button onClick={() => setShowAchievements(true)} className="action-button">
                    <Award size={20} />
                    <span>Tus Logros</span>
                </button>
            </div>
    
            <button 
                onClick={() => setShowNewEventForm(!showNewEventForm)} 
                className={`button ${showNewEventForm ? 'close-button-red' : ''}`}
            >
                {showNewEventForm ? 'Cerrar' : 'Agregar Nuevo Evento +'}
            </button>
            <br />

            <animated.div style={formAnimation}>
                <div className="form-container">
                    {showNewEventForm && (
                        <form onSubmit={addEvent} className="event-form">
                            <div className="input-wrapper">
                                <Edit3 size={18} className="input-icon" />
                                <input
                                    type="text"
                                    placeholder="Título del evento"
                                    value={newEvent.title}
                                    onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                                    className="input"
                                    required
                                />
                            </div>
                            <div className="input-wrapper date-picker-wrapper">
                                <CalendarFold size={18} className="input-icon" />
                                <DatePicker
                                    selected={newEvent.date}
                                    onChange={(date) => setNewEvent({ ...newEvent, date: date })}
                                    customInput={<CustomInput />}
                                    placeholderText="Seleccionar fecha"
                                    isClearable
                                    dateFormat="dd/MM/yyyy"
                                />
                            </div>
                            <div className="input-wrapper">
                                <MapPin size={18} className="input-icon" />
                                <input
                                    type="text"
                                    placeholder="Ubicación"
                                    value={newEvent.location}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setNewEvent(prev => ({ ...prev, location: value }));
                                        if (value.length > 2) {
                                            debouncedHandleLocationSearch(value);
                                        } else {
                                            setSearchResults([]);
                                            setShowMap(false); // Ocultar el mapa si el input está vacío o tiene menos de 3 caracteres
                                        }
                                    }}
                                    className="input"
                                />
                            </div>
                            {searchResults.length > 0 && newEvent.location.length > 2 && (
                                <ul className="search-results">
                                    {isSearching ? (
                                        <li>Buscando...</li>
                                    ) : (
                                        searchResults.map((result, index) => (
                                            <li key={index} onClick={() => selectLocation(result)}>
                                                {result.label}
                                            </li>
                                        ))
                                    )}
                                </ul>
                            )}
                            <div className="input-wrapper">
                                <Paperclip size={18} className="input-icon" />
                                <select
                                    value={newEvent.category}
                                    onChange={(e) => {
                                        if (e.target.value === 'custom') {
                                            setNewEvent({ ...newEvent, category: 'custom' });
                                        } else {
                                            setNewEvent({ ...newEvent, category: e.target.value });
                                        }
                                    }}
                                    className="input"
                                >
                                    <option value="" disabled hidden>Seleccionar categoría</option>
                                    {categories.map((category, index) => (
                                        <option key={`category-${index}`} value={category}>{category}</option>
                                    ))}
                                    <option value="custom">Personalizada</option>
                                </select>
                            </div>
                            {newEvent.category === 'custom' && (
                                <div className="input-wrapper">
                                    <input
                                        type="text"
                                        value={newCategory}
                                        onChange={(e) => setNewCategory(e.target.value)}
                                        placeholder="Nueva categoría personalizada"
                                        className="input"
                                    />
                                    <button onClick={addCustomCategory} type="button" className="icon-button">
                                        <Plus size={20} />
                                    </button>
                                </div>
                            )}
                            <PrioritySelect
                                value={newEvent.priority}
                                onChange={(priority) => setNewEvent({ ...newEvent, priority })}
                            />
                            {showTagsInput && (
                                <div className="tags-input-section">
                                    <div className="input-wrapper">
                                        <Tag size={18} className="input-icon" />
                                        <input
                                            type="text"
                                            value={newTag}
                                            onChange={(e) => setNewTag(e.target.value)}
                                            placeholder="Nueva etiqueta"
                                            className="input"
                                        />
                                        <button onClick={addTag} type="button" className="icon-button icon-plus-tag">
                                            <Plus size={20} />
                                        </button>
                                    </div>
                                    <div className="tags-list" style={{ marginBottom: '10px' }}>
                                        {newEventTags.map((tag, index) => (
                                            <span key={index} className="tag">
                                                {tag}
                                                <button onClick={() => removeTag(tag)} className="tag-remove">×</button>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <button type="submit" className="button">Añadir Evento +</button>
                        </form>
                    )}
                </div>
            </animated.div>

            {showMap && newEvent.location && (
                <div style={{ height: '300px', marginBottom: '20px' }}>
                    <MapContainer 
                        key={mapKey}
                        center={newEvent.coordinates} 
                        zoom={5} 
                        style={{ height: '100%', width: '100%' }}
                    >
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />
                        <LocationPicker />
                    </MapContainer>
                </div>
            )}

                <ul className="event-list">
                {transitions((style, event) => (
                    (!event.isPrivate || event.owner === auth.currentUser.uid) && (
                        <animated.li style={style} key={event.id} className={`event-item priority-${(event.priority || 'Media').toLowerCase()}`}>
                            <div className="event-item-content">
                            <div className="event-item-title">
                                {event.title}
                                {listId && event.owner === auth.currentUser.uid && (
                                    <button onClick={() => setConfigEvent(event)} className="icon-button config-button" aria-label="Configurar">
                                        <Settings size={18} />
                                    </button>
                                )}
                            </div>
                            <div className="event-item-details">
                                {event.date ? new Date(event.date).toLocaleDateString() : 'Fecha no especificada'} {event.location ? `en ${truncateLocation(event.location)}` : ''}
                                <br />
                                Categoría: {event.category || 'No especificada'}
                                <br />
                                Prioridad: {event.priority || 'Media'}
                                <br />
                                Añadido por: {event.owner === auth.currentUser.uid ? 'Tú' : 'Colaborador'}
                                {!event.isPersonal && event.lastEditedBy && (
                                    <>
                                        <br />
                                        Última edición: {event.lastEditedBy} ({new Date(event.lastEditedAt).toLocaleString()})
                                    </>
                                )}
                                {event.tags && event.tags.length > 0 && (
                                    <>
                                        <br />
                                        Etiquetas: {event.tags.join(', ')}
                                    </>
                                )}
                                {event.canEdit && <span>Editable por otros</span>}
                                {event.isPrivate && <span>Evento privado</span>}
                            </div>
                        </div>

                        <div className="event-item-actions">
                            {((!listId && event.owner === auth.currentUser.uid) || 
                                (listId && (event.owner === auth.currentUser.uid || event.canEdit))) && (
                                <button onClick={() => setEditingEvent(event)} className="icon-button edit-button" aria-label="Editar">
                                    <Edit2 size={18} />
                                </button>
                            )}
                            {(!listId || event.owner === auth.currentUser.uid) && (
                                <button onClick={() => deleteEvent(event.id, event.owner)} className="icon-button delete-button" aria-label="Eliminar">
                                    <Trash2 size={18} />
                                </button>
                            )}
                        </div>
                        
                        <button onClick={() => openCommentModal(event)} className="text-button comment-button" aria-label="Comentar">
                            Comentar
                        </button>
                    </animated.li>
                    )
                ))}
            </ul>
            
            {editingEvent && (
                <EditEventModal
                    event={editingEvent}
                    onSave={handleEditEvent}
                    onClose={() => setEditingEvent(null)}
                    categories={categories}
                />
            )}
            <CommentsModal
                isOpen={commentModalOpen}
                onClose={() => setCommentModalOpen(false)}
                event={currentEvent}
                onAddComment={addComment}
                onDeleteComment={deleteComment}
            />
            <ConfigEventModal
                isOpen={configEvent !== null}
                onClose={() => setConfigEvent(null)}
                event={configEvent || {}}
                onSave={handleConfigSave}
            />
            {showConfetti && <ReactConfetti />}
            <animated.div style={levelUpAnimation} className="level-up-animation">
                ¡Nivel {level}!
            </animated.div>
            <AchievementsModal
                isOpen={showAchievements}
                onClose={() => setShowAchievements(false)}
                achievements={achievements}
                points={points}
                level={level}
            />
            <button 
                className="record-button"
                onClick={isRecording ? stopRecording : startRecording}
                style={{
                    position: 'sticky',
                    bottom: '80px',
                    right: '20px',
                    zIndex: 9999,
                    backgroundColor: isRecording ? 'red' : '#007aff',
                    borderRadius: '50%',
                    width: '60px',
                    height: '60px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    border: 'none',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
                }}
            >
                <Mic size={24} color="white" />
            </button>

            <Modal
                isOpen={isRecording}
                onRequestClose={stopRecording}
                contentLabel="Grabación de voz"
                style={{
                    overlay: {
                        backgroundColor: 'rgba(0, 0, 0, 0.75)',
                        zIndex: 10000
                    },
                    content: {
                        top: '50%',
                        left: '50%',
                        right: 'auto',
                        bottom: 'auto',
                        marginRight: '-50%',
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: '#ffffff',
                        borderRadius: '20px',
                        padding: '30px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10001,
                        width: '90%',
                        maxWidth: '500px',
                        maxHeight: '80%',
                        overflow: 'hidden'
                    }
                }}
            >
                <div className="recording-modal">
                    <h2 className="recording-title">Grabando tu evento</h2>
                    <div className="recording-animation-container">
                        <div className="recording-pulse"></div>
                        <Mic size={48} color="#007aff" className="centered-mic" />
                    </div>
                    <div className="transcript-container">
                        <p className="recording-transcript">{transcript}</p>
                    </div>
                    <button onClick={stopRecording} className="stop-recording-button">
                        Detener grabación
                    </button>
                </div>
            </Modal>
            <SmartReminders />
        </div>
    );
};


export default WishList;