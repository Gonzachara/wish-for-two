import React, { useState, useEffect, useContext } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getMessaging, onMessage } from "firebase/messaging";
import { auth, database, app } from './services/firebase';
import { ref, get, set, push } from 'firebase/database';
import Auth from './components/Auth';
import WishList from './components/WishList';
import Map from './components/Map';
import Reminders from './components/Reminders';
import Navigation from './components/Navigation';
import Profile from './components/Profile';
import SharedWishList from './components/SharedWishList';
import Collaborate from './components/Collaborate';
import CalendarPage from './components/CalendarPage';
import SearchPage from './components/SearchPage';
import { ThemeProvider, ThemeContext } from './contexts/ThemeContext';
import JoinSharedList from './components/JoinSharedList';
import Rewards from './components/Rewards';
import './styles/NeonTheme.css';
import './App.css';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTransition, animated } from 'react-spring';
import Tour from 'reactour';
import { Notifications } from 'react-push-notification';
import addNotification from 'react-push-notification';
import BiometricAuth from './components/BiometricAuth';
import SmartReminders from './components/SmartReminders';
import SmartReminderButton from './components/SmartReminderButton';
import { requestNotificationPermission } from './services/notificationService';
import { subscribeUserToPush } from './services/pushNotificationService';
import { setupReminderListeners } from './services/reminderService';

const steps = [
  // Página principal (WishList)
  {
    selector: '.wishlist-container',
    content: 'Bienvenido a tu Lista de Deseos. Esta es la página principal donde puedes gestionar todos tus eventos y deseos.',
  },
  {
    selector: '.wishlist-actions',
    content: 'Aquí encontrarás acciones rápidas para gestionar tu lista de deseos.',
  },
  {
    selector: '.button',
    content: 'Para añadir un nuevo evento, haz clic en este botón. Se abrirá un formulario donde podrás ingresar los detalles del evento.',
  },
  {
    selector: '.event-form',
    content: 'Este es el formulario para añadir un nuevo evento. Ingresa los detalles del evento aquí.',
  },
  {
    selector: '.event-list',
    content: 'Aquí se muestran todos tus eventos. Puedes editarlos, eliminarlos o añadir comentarios haciendo clic en los botones correspondientes.',
  },
  
  // Página de Calendario
  {
    selector: '.calendar-container',
    content: 'Esta es la página de Calendario. Aquí puedes ver todos tus eventos organizados por fecha.',
  },
  {
    selector: '.rbc-month-view',
    content: 'El calendario muestra tus eventos en sus respectivas fechas. Puedes navegar entre meses y años.',
  },
  {
    selector: '.rbc-month-view',
    content: 'Al hacer clic en un evento en el calendario, puedes ver sus detalles completos y realizar acciones como editar o eliminar.',
  },
  
  // Página de Búsqueda
  {
    selector: '.search-container-tuto',
    content: 'Esta es la página de Búsqueda. Aquí puedes buscar eventos específicos.',
  },
  {
    selector: '.search-input',
    content: 'Usa esta barra de búsqueda para ingresar palabras clave, fechas o categorías y encontrar eventos específicos.',
  },
  {
    selector: '.filter-button',
    content: 'Usa este botón para abrir los filtros y buscar eventos específicos.',
  },
  {
    selector: '.event-list',
    content: 'Los resultados de tu búsqueda aparecerán aquí. Puedes hacer clic en cualquier evento para ver más detalles o editarlo.',
  },
  
  // Página de Mapa
  {
    selector: '.page.map-container',
    content: 'Esta es la página de Mapa. Aquí puedes ver la ubicación de tus eventos.',
  },
  {
    selector: '.section-title:nth-of-type(1)',
    content: 'En esta sección verás los detalles de tu próximo evento personal.',
  },
  {
    selector: '.no-events-message-map',
    content: 'Aquí se mostrará un mapa con la ubicación de tus eventos personales. Los marcadores azules son eventos regulares, mientras que el marcador rojo indica tu próximo evento.',
  },
  {
    selector: '.section-title:nth-of-type(2)',
    content: 'En esta sección podrás ver los próximos eventos compartidos y su ubicación en mapas individuales.',
  },

  
  // Página de Recordatorios
  {
    selector: '.reminders-container',
    content: 'Esta es la página de Recordatorios. Aquí puedes gestionar tus recordatorios para eventos futuros.',
  },
  {
    selector: '.ios-empty-message',
    content: 'Aquí se muestran todos tus recordatorios. Puedes marcarlos como completados o eliminarlos.',
  },
  {
    selector: '.add-reminder-button-container .ios-button-reminder',
    content: 'Usa este botón para crear un nuevo recordatorio. Puedes establecer la fecha y hora del recordatorio.',
  },

    // Página de Recordatorios Inteligentes
    {
      selector: '.smart-reminders-container',
      content: 'Esta es la página de Recordatorios Inteligentes. Aquí puedes ver recordatorios generados automáticamente basados en tus eventos y ubicación.',
    },
    {
      selector: '.smart-reminder-item',
      content: 'Estos son tus recordatorios inteligentes. Se generan automáticamente basados en la proximidad de tus eventos y tu ubicación actual.',
    },
  
  // Página de Colaboración
  {
    selector: '.collaborate-container',
    content: 'Esta es la página de Colaboración. Aquí puedes compartir y colaborar en listas de deseos con otros usuarios.',
  },
  {
    selector: '.invite-form .ios-button-invite',
    content: 'Usa este botón para invitar a otros usuarios a colaborar en tu lista de deseos.',
  },
  {
    selector: '.invite-link-section .generate-link-button',
    content: 'Genera un enlace para compartir tu lista de deseos con otros usuarios.',
  },
  {
    selector: '.shared-lists-section',
    content: 'Aquí puedes ver las listas compartidas contigo por otros usuarios. Puedes contribuir a estas listas según los permisos que te hayan otorgado.',
  },

  // Final del tutorial
  {
    selector: 'body',
    content: '¡Felicidades! Has completado el tour por todas las funciones de la app. Ahora puedes comenzar a usar todas estas características para organizar tus deseos y eventos de manera efectiva. Si necesitas revisar el tutorial en cualquier momento, puedes hacerlo haciendo clic en el botón "Cómo usar la app" en tu perfil.',
  },
];

const AppContent = () => {
  const [user, setUser] = useState(null);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const { theme } = useContext(ThemeContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAuthenticated, setBiometricAuthenticated] = useState(false);
  const [isSmartRemindersOpen, setIsSmartRemindersOpen] = useState(false);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    // Obtener la ubicación del usuario
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error("Error obteniendo la ubicación:", error);
        }
      );
    }
  }, []);

  useEffect(() => {
    const setupNotifications = async () => {
        try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                await requestNotificationPermission();
                await subscribeUserToPush();
            } else {
                console.log('Permiso de notificación denegado');
            }
        } catch (error) {
            console.error('Error al configurar notificaciones:', error);
        }
    };
    setupNotifications();
}, []);

  useEffect(() => {
    console.log('Configurando el listener de mensajes');
    const messaging = getMessaging(app);
    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Mensaje recibido:', payload);
      const currentUser = auth.currentUser;
      if (currentUser) {
        console.log('Usuario autenticado:', currentUser.uid);
        const remindersRef = ref(database, `users/${currentUser.uid}/smartReminders`);
        const newReminderRef = push(remindersRef);
        set(newReminderRef, {
          type: payload.data.type || 'general',
          message: payload.notification.body,
          eventId: payload.data.eventId,
          invitationId: payload.data.invitationId,
          createdAt: new Date().toISOString()
        }).then(() => {
          console.log('Recordatorio guardado en la base de datos');
        }).catch((error) => {
          console.error('Error al guardar el recordatorio:', error);
        });
      } else {
        console.log('No hay usuario autenticado');
      }
  
      console.log('Intentando mostrar notificación push');
      addNotification({
        title: payload.notification.title,
        message: payload.notification.body,
        theme: 'darkblue',
        native: true
      });
  
      console.log('Intentando mostrar notificación toast');
      toast.info(payload.notification.body, {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
      });
    });
  
    return () => {
      console.log('Desuscribiendo del listener de mensajes');
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userRef = ref(database, `users/${user.uid}`);
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          const userData = snapshot.val();
          const isBiometricEnabled = userData.biometricEnabled || false;
          setBiometricEnabled(isBiometricEnabled);
          
          if (isBiometricEnabled && !biometricAuthenticated) {
            setUser(null);
          } else {
            setUser(user);
            requestNotificationPermission().then(() => {
              subscribeUserToPush();
            });
          }
        } else {
          await set(userRef, {
            email: user.email,
            biometricEnabled: false
          });
          setUser(user);
          setBiometricEnabled(false);
          requestNotificationPermission().then(() => {
            subscribeUserToPush();
          });
        }
      } else {
        setUser(null);
        setBiometricEnabled(false);
        setBiometricAuthenticated(false);
      }
    });
  
    return () => unsubscribe();
  }, [biometricAuthenticated]);

  useEffect(() => {
    if (isTourOpen) {
      const step = steps[stepIndex];
      if (step) {
        let nextRoute = '/';
        if (step.content.toLowerCase().includes('calendario')) nextRoute = '/calendar';
        else if (step.content.toLowerCase().includes('búsqueda')) nextRoute = '/search';
        else if (step.content.toLowerCase().includes('mapa')) nextRoute = '/map';
        else if (step.content.toLowerCase().includes('recordatorios')) nextRoute = '/reminders';
        else if (step.content.toLowerCase().includes('colaboración')) nextRoute = '/collaborate';
        
        // No cambiamos de ruta si ya estamos en la página de recordatorios y es el paso del botón de recordatorio
        if (location.pathname === '/reminders' && step.selector.includes('ios-button-reminder')) {
          return;
        }
        
        // No cambiamos de ruta si ya estamos en la página de colaboración y es uno de los pasos específicos
        if (location.pathname === '/collaborate' && (
          step.selector.includes('ios-button-invite') ||
          step.selector.includes('generate-link-button') ||
          step.selector.includes('shared-lists-section')
        )) {
          return;
        }
        
        // No cambiamos de ruta si ya estamos en la página de mapa y es uno de los pasos específicos
        if (location.pathname === '/map' && (
          step.selector.includes('page.map-container') ||
          step.selector.includes('section-title') ||
          step.selector.includes('no-events-message-map')
        )) {
          return;
        }
        
        // No cambiamos de ruta si ya estamos en la página de búsqueda y es el paso del botón de filtro
        if (location.pathname === '/search' && step.selector.includes('filter-button')) {
          return;
        }
        
        if (location.pathname !== nextRoute) {
          navigate(nextRoute);
        }
      }
    }
  }, [stepIndex, isTourOpen, navigate, location]);

  const closeTour = () => {
    setIsTourOpen(false);
    setStepIndex(0);
    navigate('/');
  };

  const handleTourCallback = (data) => {
    const { action, index, status, type } = data;
    if (status === 'finished' || status === 'skipped') {
      // No cerramos el tour automáticamente
    } else if (type === 'step:after' || type === 'target:not:found') {
      const currentStep = steps[index];
      if (currentStep && (
        currentStep.selector.includes('ios-button-reminder') ||
        currentStep.selector.includes('ios-button-invite') ||
        currentStep.selector.includes('generate-link-button') ||
        currentStep.selector.includes('shared-lists-section') ||
        currentStep.selector.includes('page.map-container') ||
        currentStep.selector.includes('section-title') ||
        currentStep.selector.includes('filter-button') ||
        currentStep.selector.includes('no-events-message-map')
      )) {
        // No avanzamos automáticamente en estos pasos
        return;
      }
      
      setTimeout(() => {
        setStepIndex(prevIndex => index + (action === 'prev' ? -1 : 1));
      }, 500);
    }
  };

  const transitions = useTransition(location, {
    from: { opacity: 0, transform: 'translate3d(100%,0,0)' },
    enter: { opacity: 1, transform: 'translate3d(0%,0,0)' },
    leave: { opacity: 0, transform: 'translate3d(-50%,0,0)' },
    config: { duration: 300 },
  });

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (currentUser && userLocation) {
      setupReminderListeners(userLocation);
    }
  }, [auth.currentUser, userLocation]);

  if (!user) {
    if (biometricEnabled && !biometricAuthenticated) {
      return <BiometricAuth onAuthSuccess={() => {
        setBiometricAuthenticated(true);
        setUser(auth.currentUser);
      }} />;
    }
    return <Auth />;
  }

  return (
    <div className={`app ${theme}`}>
      {transitions((style, item) => (
        <animated.div style={{
          ...style,
          position: 'absolute',
          width: '100%',
          height: '100%',
        }}>
          <Routes location={item}>
            <Route path="/" element={<WishList />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/map" element={<Map />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/smart-reminders" element={<SmartReminders />} />
            <Route path="/profile" element={<Profile openTutorial={() => setIsTourOpen(true)} />} />
            <Route path="/collaborate" element={<Collaborate />} />
            <Route path="/shared-wish-list" element={<SharedWishList />} />
            <Route path="/join/:listId" element={<JoinSharedList />} />
            <Route path="/wishlist/:listId" element={<WishList />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </animated.div>
      ))}
      <Navigation />
      <ToastContainer />
      <Tour
        steps={steps}
        isOpen={isTourOpen}
        onRequestClose={closeTour}
        accentColor="#007aff"
        rounded={8}
        showNavigation={true}
        showButtons={true}
        showCloseButton={true}
        onAfterOpen={() => {}}
        onBeforeClose={closeTour}
        getCurrentStep={(curr) => setStepIndex(curr)}
        callback={handleTourCallback}
        disableInteraction={false}
        disableKeyboardNavigation={false}
      />
      <Notifications />
      <SmartReminders 
        isOpen={isSmartRemindersOpen}
        onClose={() => setIsSmartRemindersOpen(false)}
        userLocation={userLocation}
        onReminderClick={(eventId) => {
          if (eventId) {
            navigate(`/event/${eventId}`);
          }
          setIsSmartRemindersOpen(false);
        }}
      />
      <SmartReminderButton onClick={() => setIsSmartRemindersOpen(true)} />
    </div>
  );
};

const App = () => (
  <ThemeProvider>
    <Router>
      <AppContent />
    </Router>
  </ThemeProvider>
);

export default App;