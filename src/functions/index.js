const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

exports.sendInvitationEmail = functions.database.ref('/sharedLists/{listId}')
    .onCreate(async (snapshot, context) => {
        // Eliminar esta función si no es necesaria
    });