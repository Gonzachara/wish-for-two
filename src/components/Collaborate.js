import React, { useState, useEffect } from 'react';
import { database, auth } from '../services/firebase';
import { ref, push, set, onValue, get, update, remove } from 'firebase/database';
import { Eye, LogOut, Check, X, Send, Mail, ExternalLink, Link, Inbox, Share2, Users, Edit2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateInvitationLink, shareLink } from '../utils/invitationUtils';
import '../styles/Collaborate.css';
import '../styles/Toastify.css';
import { toast } from 'react-toastify';
import { sendNotification } from '../services/notificationService';
import { subscribeUserToPush } from '../services/pushNotificationService';
import SmartReminders from './SmartReminders';

const Collaborate = () => {
    const [email, setEmail] = useState('');
    const [invitations, setInvitations] = useState([]);
    const [sharedLists, setSharedLists] = useState([]);
    const [hasWishList, setHasWishList] = useState(false);
    const [alertConfig, setAlertConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
    const [invitationLink, setInvitationLink] = useState(() => {
        return localStorage.getItem('invitationLink') || '';
    });
    const [hasSharedLists, setHasSharedLists] = useState(false);
    const navigate = useNavigate();
    const [pendingInvitations, setPendingInvitations] = useState([]);
    const [editingListId, setEditingListId] = useState(null);
    const [newListName, setNewListName] = useState('');

    useEffect(() => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            // Verificar si el usuario tiene una lista de deseos
            const userRef = ref(database, `users/${currentUser.uid}/wishlist`);
            get(userRef).then((snapshot) => {
                setHasWishList(snapshot.exists() && snapshot.val() !== null);
            });

            // Obtener invitaciones y listas compartidas
            const sharedListsRef = ref(database, 'sharedLists');
            onValue(sharedListsRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const invitationList = [];
                    const sharedListArray = [];
                    Object.entries(data).forEach(([key, value]) => {
                        if (value.invitedEmail === currentUser.email && !value.accepted) {
                            invitationList.push({ id: key, ...value });
                        } else if (value.owners && value.owners.includes(currentUser.uid)) {
                            sharedListArray.push({ id: key, ...value });
                        }
                    });
                    setInvitations(invitationList);
                    setPendingInvitations(invitationList);

                    // Modificar la parte de obtención de nombres de usuarios
                    Promise.all(sharedListArray.map(async list => {
                        if (list.owners) {
                            const ownerNames = await Promise.all(list.owners.map(async uid => {
                                try {
                                    const userSnapshot = await get(ref(database, `users/${uid}`));
                                    const userData = userSnapshot.val();
                                    return userData && userData.displayName ? userData.displayName : (userData && userData.email ? userData.email : uid);
                                } catch (error) {
                                    console.error(`Error al obtener el nombre del usuario ${uid}:`, error);
                                    return uid;
                                }
                            }));
                            return { ...list, ownerNames };
                        }
                        return list;
                    })).then(updatedSharedLists => {
                        setSharedLists(updatedSharedLists);
                        setHasSharedLists(updatedSharedLists.length > 0);
                    });

                    // Verificar si el usuario tiene listas compartidas
                    const userHasSharedLists = sharedListArray.length > 0;
                    setHasSharedLists(userHasSharedLists);

                    // Si el usuario no tiene listas compartidas, limpiar el enlace de invitación
                    if (!userHasSharedLists) {
                        setInvitationLink('');
                        localStorage.removeItem('invitationLink');
                    }

                    // Cargar los enlaces de invitación para cada lista compartida
                    sharedListArray.forEach(list => {
                        const storedLink = localStorage.getItem(`invitationLink_${list.id}`);
                        if (storedLink) {
                            list.invitationLink = storedLink;
                        }
                    });

                    setSharedLists(sharedListArray);
                } else {
                    setInvitations([]);
                    setSharedLists([]);
                    setHasSharedLists(false);
                    setInvitationLink('');
                    localStorage.removeItem('invitationLink');
                }
            });
        }
    }, [setHasWishList]);

    const showAlert = (title, message, onConfirm) => {
        setAlertConfig({ isOpen: true, title, message, onConfirm });
    };

    const closeAlert = () => {
        setAlertConfig({ ...alertConfig, isOpen: false });
    };

    const inviteUser = async () => {
        if (!email) {
            toast.error('Por favor, ingresa un correo electrónico válido.');
            return;
        }
    
        const currentUser = auth.currentUser;
        if (!currentUser) {
            toast.error('Debes estar autenticado para enviar invitaciones.');
            return;
        }
    
        try {
            const sharedListRef = ref(database, 'sharedLists');
            const newSharedListRef = push(sharedListRef);
            const sharedListId = newSharedListRef.key;
    
            await set(newSharedListRef, {
                owners: [currentUser.uid], // Asegúrate de que esto esté presente
                invitedEmail: email,
                senderEmail: currentUser.email,
                accepted: false,
                name: "Nueva lista compartida" // Puedes agregar un nombre por defecto
            });
    
            // Generar y guardar el enlace de invitación
            const invitationLink = generateInvitationLink(sharedListId);
            await update(newSharedListRef, { invitationLink });
    
            // Buscar el usuario invitado
            const usersRef = ref(database, 'users');
            const usersSnapshot = await get(usersRef);
            const usersData = usersSnapshot.val();
            const invitedUserId = Object.keys(usersData).find(key => usersData[key].email === email);
    
            if (invitedUserId) {
                try {
                    const notificationRef = ref(database, `users/${invitedUserId}/notifications`);
                    const newNotificationRef = push(notificationRef);
                    const notification = {
                        id: newNotificationRef.key,
                        type: 'invitation',
                        message: `${currentUser.email} te ha invitado a colaborar en una lista compartida.`,
                        createdAt: new Date().toISOString(),
                        sharedListId: sharedListId
                    };
                    await set(newNotificationRef, notification);
                } catch (error) {
                    console.error('Error al crear la notificación:', error);
                    // No lanzamos un error aquí para que la invitación aún se considere exitosa
                }
            }
    
            setEmail('');
            toast.success('Invitación enviada con éxito.');
        } catch (error) {
            console.error('Error al enviar la invitación:', error);
            if (error.code === 'PERMISSION_DENIED') {
                toast.error('No tienes permiso para realizar esta acción. Por favor, verifica tus permisos.');
            } else {
                toast.error('Error al enviar la invitación. Por favor, intenta de nuevo más tarde.');
            }
        }
    };

    const acceptInvitation = async (invitationId) => {
        const user = auth.currentUser;
        if (user) {
            try {
                const invitationRef = ref(database, `sharedLists/${invitationId}`);
                const snapshot = await get(invitationRef);
                const invitationData = snapshot.val();
                if (invitationData && invitationData.invitedEmail === user.email) {
                    const updateData = {
                        accepted: true,
                        owners: [...(invitationData.owners || []), user.uid]
                    };
                    await update(invitationRef, updateData);
                    toast.success('Invitación aceptada');
                    setInvitations(invitations.filter(inv => inv.id !== invitationId));
                } else {
                    throw new Error('No tienes permiso para aceptar esta invitación');
                }
            } catch (error) {
                console.error('Error al aceptar la invitación:', error);
                toast.error('Error al aceptar la invitación. Por favor, intenta de nuevo.');
            }
        } else {
            toast.error('Debes estar autenticado para aceptar invitaciones.');
        }
    };

    const declineInvitation = (invitationId) => {
        const handleConfirm = async () => {
            const currentUser = auth.currentUser;
            if (currentUser) {
                try {
                    const invitationRef = ref(database, `sharedLists/${invitationId}`);
                    await remove(invitationRef);
                    toast.success('Invitación rechazada');
                    setInvitations(invitations.filter(inv => inv.id !== invitationId));
                } catch (error) {
                    console.error('Error rechazando invitación:', error);
                    toast.error('Error al rechazar la invitación. Por favor, intenta de nuevo.');
                }
            } else {
                toast.error('Debes estar autenticado para rechazar invitaciones.');
            }
        };

        const closeToast = () => toast.dismiss();

        toast.warn(
            ({ closeToast }) => (
                <div className="custom-toast-content">
                    <p>¿Estás seguro que quieres rechazar esta invitación?</p>
                    <div className="custom-toast-buttons">
                        <button 
                            onClick={() => {
                                handleConfirm();
                                closeToast();
                            }} 
                            className="custom-toast-button confirm-button"
                        >
                            Confirmar
                        </button>
                        <button 
                            onClick={closeToast} 
                            className="custom-toast-button cancel-button"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            ),
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                pauseOnHover: true,
                draggable: false,
                closeButton: false,
                className: 'custom-toast'
            }
        );
    };

    const leaveSharedList = (listId) => {
        toast.warn(
            ({ closeToast }) => (
                <div className="custom-toast-content">
                    <p>¿Estás seguro que quieres salir de esta lista compartida?</p>
                    <div className="custom-toast-buttons">
                        <button 
                            onClick={async () => {
                                const currentUser = auth.currentUser;
                                if (currentUser) {
                                    try {
                                        const listRef = ref(database, `sharedLists/${listId}`);
                                        const snapshot = await get(listRef);
                                        const listData = snapshot.val();
        
                                        if (!listData) {
                                            throw new Error('La lista compartida no existe');
                                        }
        
                                        const updatedOwners = listData.owners.filter(uid => uid !== currentUser.uid);
                                        
                                        if (updatedOwners.length > 0) {
                                            // Actualizar la lista de propietarios
                                            await update(listRef, { owners: updatedOwners });
                                        } else {
                                            // Si no quedan propietarios, eliminar la lista compartida
                                            await remove(listRef);
                                        }
        
                                        // Eliminar los eventos del usuario de la lista compartida
                                        if (listData.events && listData.events[currentUser.uid]) {
                                            await remove(ref(database, `sharedLists/${listId}/events/${currentUser.uid}`));
                                        }
        
                                        // Eliminar el enlace de invitación específico de esta lista
                                        localStorage.removeItem(`invitationLink_${listId}`);
        
                                        // Actualizar el estado local inmediatamente
                                        setSharedLists(prevLists => {
                                            const updatedLists = prevLists.filter(list => list.id !== listId);
                                            setHasSharedLists(updatedLists.length > 0);
                                            if (updatedLists.length === 0) {
                                                setInvitationLink('');
                                                localStorage.removeItem('invitationLink');
                                            }
                                            return updatedLists;
                                        });
        
                                        toast.success('Has salido de la lista compartida');
                                    } catch (error) {
                                        console.error('Error al salir de la lista compartida:', error);
                                        toast.error(`Error al salir de la lista compartida: ${error.message}`);
                                    }
                                } else {
                                    toast.error('Debes estar autenticado para salir de una lista compartida.');
                                }
                                closeToast();
                            }}
                            className="custom-toast-button confirm-button"
                        >
                            Confirmar
                        </button>
                        <button onClick={closeToast} className="custom-toast-button cancel-button">Cancelar</button>
                    </div>
                </div>
            ),
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                pauseOnHover: true,
                draggable: false,
                closeButton: false,
                className: 'custom-toast-container'
            }
        );
    };

    const handleViewList = (listId) => {
        navigate(`/wishlist/${listId}`);
    };

    const generateAndShareLink = async () => {
        const currentUser = auth.currentUser;
        if (currentUser) {
            try {
                const newListRef = push(ref(database, 'sharedLists'));
                const newListId = newListRef.key;
                await set(newListRef, {
                    owners: [currentUser.uid],
                    invitedByLink: true,
                    senderEmail: currentUser.email,
                    events: {}
                });
    
                const link = generateInvitationLink(newListId);
                
                localStorage.setItem(`invitationLink_${newListId}`, link);
                
                toast.success(
                    ({ closeToast }) => (
                        <div className="custom-toast-content">
                            <p>Enlace de invitación generado</p>
                            <p>¿Deseas compartir este enlace ahora?</p>
                            <div className="custom-toast-buttons">
                                <button 
                                    onClick={() => {
                                        shareLink(link);
                                        closeToast();
                                    }}
                                    className="custom-toast-button confirm-button"
                                >
                                    Compartir
                                </button>
                                <button 
                                    onClick={closeToast} 
                                    className="custom-toast-button cancel-button"
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    ),
                    {
                        position: "top-center",
                        autoClose: false,
                        closeOnClick: false,
                        pauseOnHover: true,
                        draggable: false,
                        closeButton: false,
                        className: 'custom-toast-container'
                    }
                );
            } catch (error) {
                console.error('Error al generar el enlace de invitación:', error);
                toast.error('Error al generar el enlace de invitación. Por favor, intenta de nuevo.');
            }
        } else {
            toast.error('Debes estar autenticado para generar enlaces de invitación.');
        }
    };

    const handleRenameList = async (listId) => {
        const currentUser = auth.currentUser;
        if (currentUser && newListName.trim()) {
            try {
                const listRef = ref(database, `sharedLists/${listId}`);
                const snapshot = await get(listRef);
                const listData = snapshot.val();
    
                if (listData && listData.owners && listData.owners.includes(currentUser.uid)) {
                    await update(listRef, { name: newListName.trim() });
                    setSharedLists(prevLists => 
                        prevLists.map(list => 
                            list.id === listId ? { ...list, name: newListName.trim() } : list
                        )
                    );
                    setEditingListId(null);
                    setNewListName('');
                    toast.success('Nombre de la lista actualizado');
                } else {
                    toast.error('No tienes permiso para renombrar esta lista');
                }
            } catch (error) {
                console.error('Error al renombrar la lista:', error);
                toast.error('Error al renombrar la lista. Inténtalo de nuevo.');
            }
        }
    };

    return (
        <div className="page collaborate-container">
            <h2 className="page-title">
                <Users size={24} className="title-icon" />
                <span>Colaborar</span>
            </h2>
            
            {/* Formulario de invitación */}
            <div className="invite-form">
                <div className="input-with-icon">
                    <Mail size={18} className="input-icon" />
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email del colaborador"
                        className="input ios-input"
                    />
                </div>
                <button onClick={inviteUser} className="ios-button-invite">
                    <Send size={20} />
                    <span>Invitar</span>
                </button>
            </div>

            {/* Sección de enlace de invitación rediseñada */}
            <div className="invite-link-section">
                {!invitationLink ? (
                    <button onClick={generateAndShareLink} className="ios-button-invite generate-link-button">
                        <Link size={20} />
                        <span>Generar enlace</span>
                    </button>
                ) : (
                    <div className="invitation-link">
                        <div className="input-with-icon">
                            <Link size={18} className="input-icon" />
                            <input type="text" value={invitationLink} readOnly className="input ios-input" />
                        </div>
                        <button onClick={() => shareLink(invitationLink)} className="ios-button share-button">
                            <ExternalLink size={20} />
                        </button>
                    </div>
                )}
            </div>

            {/* Sección de invitaciones pendientes */}
            <div className="invitations-section">
                <h3 className="section-title">Invitaciones pendientes <Inbox className="invitation-icon" /></h3>
                {invitations.length === 0 ? (
                    <p className="no-invitations">No hay invitaciones pendientes.</p>
                ) : (
                    <ul className="invitation-list">
                        {invitations.map((invitation) => (
                            <li key={invitation.id} className="invitation-item">
                                <span className="invitation-sender">De: {invitation.senderEmail.split('@')[0].slice(0, 10)}...</span>
                                <div className="invitation-actions">
                                    <button onClick={() => acceptInvitation(invitation.id)} className="icon-button-invitation accept-button">
                                        <Check size={20} />
                                    </button>
                                    <button onClick={() => declineInvitation(invitation.id)} className="icon-button-invitation decline-button">
                                        <X size={20} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Sección de listas compartidas */}
            <div className="shared-lists-section">
                <h3 className="section-title">
                    Listas compartidas <Share2 size={20} className="section-icon" />
                </h3>
                {sharedLists.length === 0 ? (
                    <p className="no-shared-lists">No hay listas compartidas.</p>
                ) : (
                    <ul className="shared-list">
                        {sharedLists.map((list) => (
                            <li key={list.id} className="shared-list-item">
                                <div className="shared-list-content">
                                    <div className="shared-list-header">
                                    {editingListId === list.id ? (
                                        <div className="list-name-edit">
                                            <input
                                                type="text"
                                                value={newListName}
                                                onChange={(e) => setNewListName(e.target.value)}
                                                className="list-name-input"
                                            />
                                            <button onClick={() => handleRenameList(list.id)} className="rename-confirm-btn">
                                                <Check size={16} />
                                            </button>
                                            <button onClick={() => setEditingListId(null)} className="rename-cancel-btn">
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
<h4 className="list-name">
    {list.name || "Lista compartida sin nombre"}
    <button 
        onClick={() => {
            setEditingListId(list.id);
            setNewListName(list.name || "");
        }} 
        className="rename-btn"
    >
        <Edit2 size={16} />
    </button>
</h4>
                                    )}
                                    </div>
                                    <div className="shared-list-info">
                                        <div className="collaborators">
                                            <Users size={16} className="collaborators-icon" />
                                            <span className="collaborator-names">
                                                {list.ownerNames && list.ownerNames.length > 1
                                                    ? list.ownerNames
                                                        .filter(name => name !== auth.currentUser.email && name !== auth.currentUser.displayName)
                                                        .join(', ')
                                                    : "Sin colaboradores aún"
                                                }
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="shared-list-actions">
                                    <button className="icon-button view-list-button" onClick={() => handleViewList(list.id)}>
                                        <Eye size={20} />
                                    </button>
                                    <button className="icon-button share-button" onClick={() => shareLink(list.invitationLink)}>
                                        <ExternalLink size={20} />
                                    </button>
                                    <button className="icon-button leave-list-button" onClick={() => leaveSharedList(list.id)}>
                                        <LogOut size={20} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            
            <SmartReminders invitations={pendingInvitations} />
        </div>
    );
};

export default Collaborate;