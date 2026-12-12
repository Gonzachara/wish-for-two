import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { database, auth } from '../services/firebase';
import { ref, onValue, get } from 'firebase/database';
import { MapPin, FastForward, Edit3, CalendarFold, Paperclip, AlertTriangle, Tag } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../App.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
});

const Map = () => {
    const [events, setEvents] = useState([]);
    const [nextEvent, setNextEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sharedEvents, setSharedEvents] = useState([]);
    const [sharedListUsers, setSharedListUsers] = useState({});
    const userIdRef = useRef(null);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                userIdRef.current = user.uid;
            } else {
                userIdRef.current = null;
            }
            loadAllEvents();
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const eventId = params.get('eventId');
        if (eventId) {
            const event = events.find(e => e.id === eventId);
            if (event) {
                setNextEvent(event);
            }
        }
    }, [events]);

    const loadAllEvents = () => {
        const sharedListsRef = ref(database, 'sharedLists');
        const personalEventsRef = userIdRef.current ? ref(database, `users/${userIdRef.current}/events`) : null;

        Promise.all([
            get(sharedListsRef),
            personalEventsRef ? get(personalEventsRef) : Promise.resolve(null)
        ]).then(async ([sharedSnapshot, personalSnapshot]) => {
            const sharedData = sharedSnapshot.val();
            const personalData = personalSnapshot ? personalSnapshot.val() : null;

            let allEvents = [];
            let allSharedEvents = [];
            let listUsers = {};

            if (sharedData) {
                for (const [listId, listValue] of Object.entries(sharedData)) {
                    if (listValue.owners && listValue.owners.includes(userIdRef.current) && listValue.events) {
                        // Obtener nombres de usuarios para esta lista
                        const userNames = await Promise.all(listValue.owners.map(async (uid) => {
                            if (uid === userIdRef.current) return 'Tú';
                            const userSnapshot = await get(ref(database, `users/${uid}`));
                            const userData = userSnapshot.val();
                            return userData ? (userData.displayName || userData.email) : 'Usuario desconocido';
                        }));
                        listUsers[listId] = userNames.filter(name => name !== 'Tú').join(', ');

                        Object.entries(listValue.events).forEach(([uid, events]) => 
                            Object.entries(events || {}).forEach(([eventId, event]) => {
                                const sharedEvent = {
                                    ...event,
                                    id: eventId,
                                    owner: uid,
                                    shared: true,
                                    listId: listId
                                };
                                allEvents.push(sharedEvent);
                                allSharedEvents.push(sharedEvent);
                            })
                        );
                    }
                }
            }

            if (personalData) {
                const personalEvents = Object.entries(personalData).map(([eventId, event]) => ({
                    ...event,
                    id: eventId,
                    shared: false
                }));
                allEvents = [...allEvents, ...personalEvents];
            }

            setEvents(allEvents);
            setSharedEvents(allSharedEvents);
            setSharedListUsers(listUsers);
            findNextEvent(allEvents);
            setLoading(false);
        }).catch(error => {
            console.error("Error loading events:", error);
            setLoading(false);
        });
    };

    const findNextEvent = (allEvents) => {
        const now = new Date();
        const upcomingEvents = allEvents.filter(event => 
            !event.shared && // Añadimos esta condición para filtrar solo eventos personales
            event.date && new Date(event.date) > now && 
            event.coordinates && 
            Array.isArray(event.coordinates) && 
            event.coordinates.length === 2 &&
            !isNaN(event.coordinates[0]) && 
            !isNaN(event.coordinates[1])
        );
        upcomingEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
        setNextEvent(upcomingEvents[0] || null);
    };
    

    // Filtrar eventos personales con coordenadas válidas
    const validPersonalEvents = events.filter(event => 
        !event.shared &&
        event.coordinates && 
        Array.isArray(event.coordinates) && 
        event.coordinates.length === 2 &&
        !isNaN(event.coordinates[0]) && 
        !isNaN(event.coordinates[1])
    );

    const center = nextEvent && nextEvent.coordinates ? nextEvent.coordinates : [20, 0];
    const zoom = 5;

    const nextEventIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    if (loading) {
        return <div className="page">Cargando...</div>;
    }

    if (!auth.currentUser) {
        return <div className="page">Por favor, inicia sesión para ver el mapa de eventos.</div>;
    }

    return (
        <div className="page map-container" role="region" aria-label="Mapa de eventos">
            <h2 className="page-title" id="map-title">
                <MapPin size={24} className="title-icon" aria-hidden="true" />
                <span>Mapa de Eventos</span>
            </h2>
            <h3 className="section-title" style={{marginTop: '20px', marginBottom: '15px', fontSize: '20px'}}>
                <FastForward size={20} className="section-icon" />
                Próximo evento personal:
            </h3>
            {nextEvent ? (
                <div className="next-event">
                    <div className="event-details">
                        <p className="event-detail"><Edit3 size={18} className="detail-icon" /> <strong>{nextEvent.title}</strong></p>
                        <p className="event-detail"><CalendarFold size={18} className="detail-icon" /> Fecha: {new Date(nextEvent.date).toLocaleDateString()}</p>
                        <p className="event-detail"><MapPin size={18} className="detail-icon" /> Ubicación: {nextEvent.location}</p>
                        <p className="event-detail"><Paperclip size={18} className="detail-icon" /> Categoría: {nextEvent.category}</p>
                        <p className="event-detail"><AlertTriangle size={18} className="detail-icon" /> Prioridad: {nextEvent.priority || 'No especificada'}</p>
                        {nextEvent.tags && nextEvent.tags.length > 0 && (
                            <p className="event-detail"><Tag size={18} className="detail-icon" /> Etiquetas: {nextEvent.tags.join(', ')}</p>
                        )}
                        <p className="event-detail">Evento personal</p>
                    </div>
                </div>
            ) : (
                <p>No tienes eventos personales próximos.</p>
            )}

            {validPersonalEvents.length > 0 && (
                <div style={{ height: '400px', width: '100%', marginTop: '20px' }}>
                    <MapContainer center={nextEvent ? nextEvent.coordinates : center} zoom={zoom} style={{ height: '100%', width: '100%' }}>
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />
                        {validPersonalEvents.map((event, index) => (
                            <Marker 
                                key={event.id || index} 
                                position={event.coordinates}
                                icon={event === nextEvent ? nextEventIcon : new L.Icon.Default()}
                            >
                                <Popup>
                                    <div>
                                        <strong>{event.title}</strong>
                                        <p>Fecha: {new Date(event.date).toLocaleDateString()}</p>
                                        <p>Ubicación: {event.location}</p>
                                        <p>Categoría: {event.category}</p>
                                        <p>{event === nextEvent ? "Próximo evento" : "Evento personal"}</p>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </div>
            )}

            
            {/* Sección de eventos compartidos */}
            <h3 className="section-title" style={{marginTop: '20px', marginBottom: '15px', fontSize: '20px'}}>
                <FastForward size={20} className="section-icon" />
                Próximos eventos compartidos:
            </h3>
            {sharedEvents.length > 0 ? (
                <div className="shared-events">
                    {sharedEvents.slice(0, 3).map((event, index) => (
                        <div key={index} className="next-event">
                            <div className="event-details">
                                <p className="event-detail"><Edit3 size={18} className="detail-icon" /> <strong>{event.title}</strong></p>
                                <p className="event-detail"><CalendarFold size={18} className="detail-icon" /> Fecha: {new Date(event.date).toLocaleDateString()}</p>
                                <p className="event-detail"><MapPin size={18} className="detail-icon" /> Ubicación: {event.location}</p>
                                <p className="event-detail"><Paperclip size={18} className="detail-icon" /> Categoría: {event.category}</p>
                                <p className="event-detail"><AlertTriangle size={18} className="detail-icon" /> Prioridad: {event.priority || 'No especificada'}</p>
                                {event.tags && event.tags.length > 0 && (
                                    <p className="event-detail"><Tag size={18} className="detail-icon" /> Etiquetas: {event.tags.join(', ')}</p>
                                )}
                                <p className="event-detail">Lista con: {sharedListUsers[event.listId] || 'Cargando...'}</p>
                            </div>
                            {event.coordinates && Array.isArray(event.coordinates) && event.coordinates.length === 2 && (
                                <div style={{ height: '200px', width: '100%', marginTop: '10px' }}>
                                    <MapContainer center={event.coordinates} zoom={5} style={{ height: '100%', width: '100%' }}>
                                        <TileLayer
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        />
                                        <Marker 
                                            position={event.coordinates} 
                                            icon={nextEventIcon}
                                            className="shared-event-marker"
                                        >
                                            <Popup>
                                                <strong>{event.title}</strong><br />
                                                {event.location}
                                            </Popup>
                                        </Marker>
                                    </MapContainer>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <p>No tienes eventos compartidos próximos.</p>
            )}
        </div>
    );
};

export default Map;