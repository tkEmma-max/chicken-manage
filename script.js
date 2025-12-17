// =============================================
// CHICKEN MANAGE - VERSION UNIFIÉE ET OPTIMISÉE
// =============================================

// 1. CONFIGURATION ET CONSTANTES
// =============================================

// Configuration Firebase
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCCGKOdi9t7Q4mXwNh6e31fUAUFLTSOILE",
    authDomain: "chicken-manage.firebaseapp.com",
    projectId: "chicken-manage",
    storageBucket: "chicken-manage.firebasestorage.app",
    messagingSenderId: "1005855228670",
    appId: "1:1005855228670:web:b904210d5bb875fcff9baf",
    measurementId: "G-EFWB77SJNG"
};

// Constantes métier
const AGES_CLES = {
    FIN_CHAUFFAGE: 21,
    CONSOMMATION: 45,
    AGE_CRITIQUE: 60
};

// Types de dépenses
const TYPES_DEPENSES = {
    alimentation: { nom: 'Alimentation', couleur: '#4CAF50' },
    sante: { nom: 'Santé/Vétérinaire', couleur: '#F44336' },
    equipement: { nom: 'Équipement', couleur: '#2196F3' },
    maintenance: { nom: 'Maintenance', couleur: '#FF9800' },
    transport: { nom: 'Transport', couleur: '#9C27B0' },
    autre: { nom: 'Autre', couleur: '#607D8B' },
    achat_poussins: { nom: 'Achat Poussins', couleur: '#FFD93D' }
};

// Poulaillers
const POULAILLERS = [
    { id: 'poulailler-a', nom: 'Poulailler A' },
    { id: 'poulailler-b', nom: 'Poulailler B' },
    { id: 'poulailler-c', nom: 'Poulailler C' },
    { id: 'autre', nom: 'Autre' }
];

// Paramètres par défaut
const PARAMS_DEFAUT = {
    devise: 'FCFA',
    dateFormat: 'fr-FR',
    seuilBenefice: 10,
    bloquerVentesPerte: true,
    sauvegardeAuto: true
};

// Variables globales
let utilisateur = null;
let currentUserId = null;
let tours = [];
let ventes = [];
let depenses = [];
let mortalites = [];
let parametres = { ...PARAMS_DEFAUT };

// =============================================
// 2. FONCTIONS UTILITAIRES DE BASE
// =============================================

// Initialisation Firebase avec Persistance Offline
function initialiserFirebase() {
    console.log('🔧 Initialisation Firebase...');
    try {
        if (typeof firebase === 'undefined') {
            alert('❌ Erreur : Le SDK Firebase est manquant. Vérifiez votre connexion.');
            return false;
        }
        
        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
            // Activation de la sauvegarde locale automatique de Firebase
            firebase.firestore().enablePersistence().catch(err => {
                console.warn("Persistance non activée:", err.code);
            });
            console.log('✅ Firebase initialisé');
        }
        return true;
    } catch (error) {
        console.error('❌ Erreur:', error);
        return false;
    }
}

// Formatage des dates
function formatDate(dateString) {
    if (!dateString) return 'Date inconnue';
    try {
        return new Date(dateString).toLocaleDateString(parametres.dateFormat || 'fr-FR');
    } catch {
        return dateString;
    }
}

// Formatage des montants
function formatMontant(montant) {
    if (isNaN(montant)) return '0 ' + parametres.devise;
    return new Intl.NumberFormat('fr-FR').format(Math.round(montant)) + ' ' + parametres.devise;
}

// Gestion des modals
function ouvrirModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
}

function fermerModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
}

// Gestion des écrans
function afficherEcran(nomEcran) {
    console.log('📱 Affichage écran:', nomEcran);
    
    // Cacher tous les écrans
    document.querySelectorAll('.ecran').forEach(ecran => {
        ecran.classList.remove('active');
    });
    
    // Afficher l'écran demandé
    const ecran = document.getElementById(nomEcran);
    if (ecran) {
        ecran.classList.add('active');
        console.log('✅ Écran affiché:', nomEcran);
    } else {
        console.error('❌ Écran non trouvé:', nomEcran);
    }
}

// Initialiser les dates dans les formulaires
function initialiserDatesFormulaires() {
    const aujourdhui = new Date().toISOString().split('T')[0];
    
    const elements = [
        'tour-date-debut', 'vente-date', 'depense-date', 'mortalite-date'
    ];
    
    elements.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = aujourdhui;
    });
}

// =============================================
// 3. AUTHENTIFICATION ET GESTION UTILISATEURS
// =============================================

// Initialiser l'authentification Firebase
function initialiserAuth() {
    console.log('🔐 Initialisation auth...');
    
    if (typeof firebase === 'undefined') {
        console.error('❌ Firebase non disponible');
        afficherEcran('ecran-bienvenue');
        return;
    }
    
    firebase.auth().onAuthStateChanged(async (user) => {
        console.log('🔄 État auth changé:', user ? 'Connecté' : 'Déconnecté');
        
        if (user) {
            currentUserId = user.uid;
            console.log('✅ User connecté:', currentUserId);
            
            // Charger les données utilisateur avant d'afficher l'écran principal
            try {
                await chargerDonneesUtilisateur(currentUserId);
                afficherEcranPrincipal();
            } catch (error) {
                console.error('❌ Erreur chargement utilisateur:', error);
                // En cas d'erreur, montrer l'écran de connexion
                afficherEcran('ecran-connexion');
            }
            
        } else {
            console.log('🚪 User déconnecté');
            currentUserId = null;
            utilisateur = null;
            
            // Toujours montrer l'écran de bienvenue si déconnecté
            setTimeout(() => {
                afficherEcran('ecran-bienvenue');
            }, 100);
        }
    });
}

// Charger les données utilisateur depuis Firestore
async function chargerDonneesUtilisateur(userId) {
    try {
        console.log('📂 Chargement utilisateur...');
        
        const userDoc = await firebase.firestore()
            .collection('users')
            .doc(userId)
            .get();
        
        if (userDoc.exists) {
            utilisateur = { id: userId, ...userDoc.data() };
            console.log('✅ Utilisateur chargé:', utilisateur.prenom);
            return true;
        }
        
        // Créer utilisateur si pas trouvé
        console.log('⚠️ Création nouvel utilisateur...');
        const userData = {
            email: firebase.auth().currentUser.email,
            nom: 'Non défini',
            prenom: 'Éleveur',
            budget: 0,
            elevageNom: 'Mon Élevage',
            localisation: 'Non spécifiée',
            dateCreation: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await firebase.firestore()
            .collection('users')
            .doc(userId)
            .set(userData);
        
        utilisateur = { id: userId, ...userData };
        console.log('✅ Utilisateur créé');
        return true;
        
    } catch (error) {
        console.error('❌ Erreur chargement utilisateur:', error.code);
        throw error;
    }
}

// Connexion utilisateur
async function connecterUtilisateur(email, password) {
    console.log('🔐 Tentative de connexion...');
    
    // Vérification réseau avant de commencer
    if (!navigator.onLine) {
        alert('⚠️ Aucune connexion Internet. Activez vos données mobiles.');
        return { success: false, error: 'Pas de connexion Internet' };
    }
    
    try {
        // Timeout de 15 secondes (plus long pour A-Code)
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Timeout - Réseau trop lent')), 15000);
        });
        
        console.log('🌐 Connexion à Firebase...');
        const userCredential = await Promise.race([
            firebase.auth().signInWithEmailAndPassword(email, password),
            timeoutPromise
        ]);
        
        console.log('✅ Connecté avec succès, ID:', userCredential.user.uid);
        return { success: true, userId: userCredential.user.uid };
        
    } catch (error) {
        console.error('❌ Erreur connexion:', error.code || error.message);
        
        let message = "Erreur de connexion";
        if (error.code === 'auth/network-request-failed') {
            message = "Problème réseau. Réessayez dans quelques secondes.";
        } else if (error.code === 'auth/user-not-found') {
            message = "Email non trouvé";
        } else if (error.code === 'auth/wrong-password') {
            message = "Mot de passe incorrect";
        } else if (error.message === 'Timeout - Réseau trop lent') {
            message = "Connexion trop lente. Vérifiez votre réseau.";
        } else if (error.code === 'auth/too-many-requests') {
            message = "Trop de tentatives. Réessayez plus tard.";
        }
        
        return { success: false, error: message };
    }
}

// Inscription utilisateur
async function inscrireUtilisateur(email, password, userData) {
    console.log('📝 Création de compte...');
    try {
        const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
        const userId = userCredential.user.uid;
        
        await firebase.firestore().collection('users').doc(userId).set({
            ...userData,
            email: email,
            dateCreation: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log('✅ Compte créé avec succès');
        return { success: true, userId: userId };
    } catch (error) {
        console.error('❌ Erreur inscription:', error);
        let message = "Erreur lors de l'inscription";
        if (error.code === 'auth/email-already-in-use') {
            message = "Cet email est déjà utilisé";
        } else if (error.code === 'auth/weak-password') {
            message = "Mot de passe trop faible";
        } else if (error.code === 'auth/invalid-email') {
            message = "Email invalide";
        }
        return { success: false, error: message };
    }
}

// Réinitialiser les données
function reinitialiserDonnees() {
    currentUserId = null;
    utilisateur = null;
    tours = [];
    ventes = [];
    depenses = [];
    mortalites = [];
}

// Charger les données locales
function chargerDonneesLocale() {
    try {
        const utilisateurData = localStorage.getItem('utilisateur');
        const toursData = localStorage.getItem('tours');
        const ventesData = localStorage.getItem('ventes');
        const depensesData = localStorage.getItem('depenses');
        const mortalitesData = localStorage.getItem('mortalites');
        const parametresData = localStorage.getItem('parametres');
        
        if (utilisateurData) utilisateur = JSON.parse(utilisateurData);
        if (toursData) tours = JSON.parse(toursData);
        if (ventesData) ventes = JSON.parse(ventesData);
        if (depensesData) depenses = JSON.parse(depensesData);
        if (mortalitesData) mortalites = JSON.parse(mortalitesData);
        if (parametresData) parametres = JSON.parse(parametresData);
        
        console.log('📂 Données locales chargées');
        return true;
    } catch (error) {
        console.error('❌ Erreur chargement données locales:', error);
        return false;
    }
}

// Sauvegarder dans le localStorage
function sauvegarderDonneesLocale() {
    try {
        localStorage.setItem('utilisateur', JSON.stringify(utilisateur));
        localStorage.setItem('tours', JSON.stringify(tours));
        localStorage.setItem('ventes', JSON.stringify(ventes));
        localStorage.setItem('depenses', JSON.stringify(depenses));
        localStorage.setItem('mortalites', JSON.stringify(mortalites));
        localStorage.setItem('parametres', JSON.stringify(parametres));
        console.log('💾 Données sauvegardées localement');
    } catch (error) {
        console.error('❌ Erreur sauvegarde locale:', error);
    }
}

// =============================================
// 4. CALCULS MÉTIER AVANCÉS
// =============================================

// Calculer l'âge d'un tour en jours
function calculerAgeTour(tour) {
    if (!tour || !tour.dateDebut) return 0;
    
    const dateDebut = new Date(tour.dateDebut);
    const aujourdhui = new Date();
    const difference = aujourdhui - dateDebut;
    return Math.max(0, Math.floor(difference / (1000 * 60 * 60 * 24)));
}

// Calculer l'investissement total d'un tour
function calculerInvestissementTotalTour(tourId) {
    const tour = tours.find(t => t.id === tourId);
    if (!tour) return 0;

    // Coût initial des poussins
    const coutPoussins = tour.coutTotalPoussins || 0;

    // Dépenses spécifiques au tour
    const depensesTour = depenses.filter(d => d.tourId === tourId);
    const totalDepenses = depensesTour.reduce((sum, d) => sum + (d.montant || 0), 0);

    return coutPoussins + totalDepenses;
}

// Calculer le prix de revient par poulet
function calculerPrixRevientParPoulet(tourId) {
    const tour = tours.find(t => t.id === tourId);
    if (!tour || !tour.nombrePoussins || tour.nombrePoussins <= 0) return 0;

    const investissementTotal = calculerInvestissementTotalTour(tourId);
    const prixRevientInitial = tour.coutTotalPoussins / tour.nombrePoussins;
    
    const ventesTour = ventes.filter(v => v.tourId === tourId);
    const valeurVendue = ventesTour.reduce((total, vente) => {
        return total + (prixRevientInitial * vente.quantite);
    }, 0);
    
    const prixRevientDuReste = investissementTotal - valeurVendue;
    
    if (tour.poussinsRestants <= 0) return prixRevientDuReste > 0 ? Infinity : 0;
    
    return prixRevientDuReste / tour.poussinsRestants;
}

// Calculer le bénéfice réel d'une vente
function calculerBeneficeReelVente(vente) {
    const prixRevient = vente.prixRevient || calculerPrixRevientParPoulet(vente.tourId);
    const beneficeUnitaire = vente.prixUnitaire - prixRevient;
    
    return beneficeUnitaire * vente.quantite;
}

// Calculer le bénéfice net d'un tour
function calculerBeneficeNetTour(tourId) {
    const ventesTour = ventes.filter(v => v.tourId === tourId);
    return ventesTour.reduce((total, vente) => total + calculerBeneficeReelVente(vente), 0);
}

// Obtenir les informations d'âge d'un tour
function getInfosAgeTour(tour) {
    const age = calculerAgeTour(tour);
    let prochainAge = null;
    let joursRestants = null;
    let niveauAlerte = 'normal';

    if (age < AGES_CLES.FIN_CHAUFFAGE) {
        prochainAge = AGES_CLES.FIN_CHAUFFAGE;
        joursRestants = AGES_CLES.FIN_CHAUFFAGE - age;
        niveauAlerte = joursRestants <= 3 ? 'alerte' : 'normal';
    } else if (age < AGES_CLES.CONSOMMATION) {
        prochainAge = AGES_CLES.CONSOMMATION;
        joursRestants = AGES_CLES.CONSOMMATION - age;
        niveauAlerte = joursRestants <= 7 ? 'alerte' : 'normal';
    } else if (age < AGES_CLES.AGE_CRITIQUE) {
        prochainAge = AGES_CLES.AGE_CRITIQUE;
        joursRestants = AGES_CLES.AGE_CRITIQUE - age;
        niveauAlerte = joursRestants <= 10 ? 'critique' : 'alerte';
    } else {
        prochainAge = null;
        joursRestants = age - AGES_CLES.AGE_CRITIQUE;
        niveauAlerte = 'critique';
    }

    return { age, prochainAge, joursRestants, niveauAlerte };
}

// Calculer les statistiques globales
function calculerStatistiquesGlobales() {
    const toursActifs = tours.filter(tour => {
        return (tour.poussinsRestants && tour.poussinsRestants > 0) && 
               (tour.statut === 'Actif' || !tour.statut);
    }).length;
    
    const pouletsEnVie = tours
        .filter(tour => (tour.poussinsRestants && tour.poussinsRestants > 0) && 
                       (tour.statut === 'Actif' || !tour.statut))
        .reduce((total, tour) => total + (tour.poussinsRestants || 0), 0);
    
    const investissementTotal = tours.reduce((total, tour) => {
        return total + calculerInvestissementTotalTour(tour.id);
    }, 0);
    
    const beneficeNet = ventes.reduce((total, vente) => {
        return total + calculerBeneficeReelVente(vente);
    }, 0);

    return { 
        toursActifs, 
        pouletsEnVie, 
        investissementTotal: isNaN(investissementTotal) ? 0 : investissementTotal, 
        beneficeNet: isNaN(beneficeNet) ? 0 : beneficeNet 
    };
}

// =============================================
// 5. GESTION DES DONNÉES (TOURS, VENTES, DÉPENSES)
// =============================================

// ========== TOURS ==========

// Sauvegarder un tour
async function sauvegarderTour(tourData) {
    try {
        const tourRef = await firebase.firestore()
            .collection('tours')
            .add({
                ...tourData,
                userId: currentUserId,
                dateCreation: firebase.firestore.FieldValue.serverTimestamp()
            });
        
        const tour = { id: tourRef.id, ...tourData };
        tours.push(tour);
        
        sauvegarderDonneesLocale();
        return { success: true, tourId: tourRef.id, tour: tour };
        
    } catch (error) {
        console.error('❌ Erreur sauvegarde tour:', error);
        return { success: false, error: error.message };
    }
}

// ========== VENTES ==========

// Sauvegarder une vente
async function sauvegarderVente(venteData) {
    try {
        const venteRef = await firebase.firestore()
            .collection('ventes')
            .add({
                ...venteData,
                userId: currentUserId,
                dateCreation: firebase.firestore.FieldValue.serverTimestamp()
            });
        
        const vente = { id: venteRef.id, ...venteData };
        ventes.push(vente);
        
        // Mettre à jour le tour dans Firestore
        try {
            await firebase.firestore()
                .collection('tours')
                .doc(venteData.tourId)
                .update({
                    poussinsRestants: venteData.poussinsRestantsApres,
                    dateModification: firebase.firestore.FieldValue.serverTimestamp()
                });
        } catch (tourError) {
            console.warn('⚠️ Erreur mise à jour tour:', tourError);
        }
        
        sauvegarderDonneesLocale();
        return { success: true, venteId: venteRef.id, vente: vente };
        
    } catch (error) {
        console.error('❌ Erreur sauvegarde vente:', error);
        return { success: false, error: error.message };
    }
}

// Charger toutes les données depuis Firestore
async function chargerToutesDonnees() {
    if (!currentUserId) {
        console.error('❌ Pas d\'utilisateur connecté');
        return false;
    }
    
    console.log('🔄 Chargement données...');
    
    try {
        // Charger tours
        const toursSnapshot = await firebase.firestore()
            .collection('tours')
            .where('userId', '==', currentUserId)
            .get();
        
        tours = toursSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Charger ventes
        const ventesSnapshot = await firebase.firestore()
            .collection('ventes')
            .where('userId', '==', currentUserId)
            .get();
        
        ventes = ventesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Charger dépenses
        const depensesSnapshot = await firebase.firestore()
            .collection('depenses')
            .where('userId', '==', currentUserId)
            .get();
        
        depenses = depensesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        console.log(`✅ Données chargées: ${tours.length} tours, ${ventes.length} ventes`);
        return true;
        
    } catch (error) {
        console.error('❌ Erreur chargement données:', error.code);
        if (error.code === 'failed-precondition') {
            alert('⚠️ Erreur Firestore. Les données seront chargées localement.');
            return true; // Continuer avec données locales
        }
        return false;
    }
}

// =============================================
// 6. AFFICHAGE DES DONNÉES (INTERFACE)
// =============================================

// ========== TABLEAU DE BORD ==========

function afficherTableauDeBord() {
    console.log('📊 Affichage tableau de bord');
    
    const stats = calculerStatistiquesGlobales();
    const container = document.getElementById('stats-container');
    
    if (!container) {
        console.error('❌ Conteneur stats non trouvé');
        return;
    }
    
    container.innerHTML = `
        <div class="stat-card">
            <div class="stat-titre">TOURS ACTIFS</div>
            <div class="stat-valeur" style="color: var(--whatsapp-green)">${stats.toursActifs}</div>
        </div>
        <div class="stat-card">
            <div class="stat-titre">POULETS EN VIE</div>
            <div class="stat-valeur" style="color: var(--whatsapp-light-green)">${stats.pouletsEnVie}</div>
        </div>
        <div class="stat-card">
            <div class="stat-titre">BÉNÉFICE NET</div>
            <div class="stat-valeur" style="color: ${stats.beneficeNet >= 0 ? 'var(--accent-blue)' : 'var(--accent-red)'}">${formatMontant(stats.beneficeNet)}</div>
        </div>
        <div class="stat-card">
            <div class="stat-titre">INVESTISSEMENT</div>
            <div class="stat-valeur" style="color: var(--whatsapp-dark-green)">${formatMontant(stats.investissementTotal)}</div>
        </div>
    `;
}

// ========== LISTE DES TOURS ==========

function afficherListeTours() {
    console.log('📋 Affichage liste tours');
    
    const containers = {
        'tous': 'liste-tours-tous',
        'actifs': 'liste-tours-actifs', 
        'termines': 'liste-tours-termines'
    };
    
    for (const [type, containerId] of Object.entries(containers)) {
        const container = document.getElementById(containerId);
        if (!container) continue;
        
        let toursFiltres = [];
        
        switch(type) {
            case 'actifs':
                toursFiltres = tours.filter(t => 
                    (t.poussinsRestants && t.poussinsRestants > 0) && 
                    (t.statut === 'Actif' || !t.statut)
                );
                break;
                
            case 'termines':
                toursFiltres = tours.filter(t => 
                    (t.poussinsRestants === 0) || 
                    (t.statut === 'Terminé')
                );
                break;
                
            default:
                toursFiltres = [...tours];
        }
        
        afficherToursDansContainer(container, toursFiltres, type);
    }
}

function afficherToursDansContainer(container, toursListe, type) {
    if (toursListe.length === 0) {
        let message = '', icon = '';
        
        switch(type) {
            case 'actifs':
                message = 'Aucun tour actif';
                icon = '🐔';
                break;
            case 'termines':
                message = 'Aucun tour terminé';
                icon = '✅';
                break;
            default:
                message = 'Aucun tour';
                icon = '📋';
        }
        
        container.innerHTML = `
            <div class="liste-item" style="text-align: center; padding: 30px 20px">
                <div style="font-size: 48px; margin-bottom: 20px">${icon}</div>
                <h3 style="color: var(--whatsapp-grey); margin-bottom: 10px">${message}</h3>
                <p style="color: var(--whatsapp-light-grey)">
                    ${type === 'actifs' ? 'Créez un nouveau tour pour commencer' : 
                      type === 'termines' ? 'Les tours terminés apparaîtront ici' : 
                      'Commencez par créer un tour'}
                </p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = toursListe.map(tour => {
        const infosAge = getInfosAgeTour(tour);
        const prixRevient = calculerPrixRevientParPoulet(tour.id);
        const totalInvesti = calculerInvestissementTotalTour(tour.id);
        const beneficeNet = calculerBeneficeNetTour(tour.id);
        
        let statut = tour.statut;
        if (!statut) {
            statut = (tour.poussinsRestants && tour.poussinsRestants > 0) ? 'Actif' : 'Terminé';
        }
        
        const pourcentageComplet = tour.nombrePoussins > 0 ? 
            ((tour.nombrePoussins - tour.poussinsRestants) / tour.nombrePoussins * 100).toFixed(0) : 0;
        
        return `
            <div class="liste-item">
                <div class="liste-item-content">
                    <div class="liste-item-titre">${tour.nom}</div>
                    <div class="liste-item-details">
                        <span>📅 Début: ${formatDate(tour.dateDebut)}</span> • 
                        <span>🎯 Âge: ${infosAge.age} jours</span>
                    </div>
                    <div class="liste-item-details">
                        <span>🐔 ${tour.poussinsRestants}/${tour.nombrePoussins} poulets</span> • 
                        <span>📊 ${pourcentageComplet}% complété</span>
                    </div>
                    <div class="liste-item-details">
                        <span>💰 Prix revient: ${formatMontant(prixRevient)}/poulet</span>
                    </div>
                    <div class="liste-item-details">
                        <span>💵 Investi: ${formatMontant(totalInvesti)}</span> • 
                        <span>📈 Bénéfice: 
                            <strong style="color: ${beneficeNet >= 0 ? 'green' : 'red'}">
                                ${formatMontant(beneficeNet)}
                            </strong>
                        </span>
                    </div>
                </div>
                <div class="liste-item-actions">
                    <span class="badge ${statut === 'Actif' ? 'actif' : 'termine'}">
                        ${statut}
                    </span>
                    <button class="icon-action voir" onclick="voirDetailsTour('${tour.id}')" title="Voir détails">👁️</button>
                    <button class="icon-action supprimer" onclick="confirmerSuppressionTour('${tour.id}')" title="Supprimer">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

// ========== LISTE DES VENTES ==========

function afficherListeVentes() {
    console.log('💰 Affichage liste ventes');
    
    const container = document.getElementById('liste-ventes');
    if (!container) return;
    
    if (ventes.length === 0) {
        container.innerHTML = `
            <div class="liste-item" style="text-align: center; padding: 40px 20px">
                <div style="font-size: 48px; margin-bottom: 20px">💰</div>
                <h3 style="color: var(--whatsapp-grey); margin-bottom: 10px">Aucune vente enregistrée</h3>
                <p style="color: var(--whatsapp-light-grey)">Créez votre première vente</p>
            </div>
        `;
        return;
    }
    
    const ventesTriees = [...ventes].sort((a, b) => {
        return new Date(b.dateVente || b.dateCreation) - new Date(a.dateVente || a.dateCreation);
    });
    
    container.innerHTML = ventesTriees.map(vente => {
        const tour = tours.find(t => t.id === vente.tourId);
        const nomTour = tour ? tour.nom : 'Tour inconnu';
        
        const benefice = vente.benefice || calculerBeneficeReelVente(vente);
        const montantTotal = vente.montantTotal || (vente.prixUnitaire * vente.quantite) || 0;
        const dateFormatee = formatDate(vente.dateVente || vente.dateCreation);
        
        return `
            <div class="liste-item">
                <div class="liste-item-content">
                    <div class="liste-item-titre">
                        <strong>${nomTour}</strong>
                        ${vente.acheteur ? `• Client: ${vente.acheteur}` : ''}
                    </div>
                    <div class="liste-item-details">
                        <span>📅 ${dateFormatee}</span> • 
                        <span>🐔 ${vente.quantite} poulets × ${formatMontant(vente.prixUnitaire || 0)}/unité</span>
                    </div>
                    <div class="liste-item-details">
                        <span>💰 Total: <strong>${formatMontant(montantTotal)}</strong></span>
                    </div>
                    <div class="liste-item-details">
                        <span>📊 Bénéfice: 
                            <strong style="color: ${benefice >= 0 ? 'var(--whatsapp-green)' : 'var(--accent-red)'}">
                                ${formatMontant(benefice)}
                            </strong>
                        </span>
                    </div>
                </div>
                <div class="liste-item-actions">
                    <span class="badge vente" style="background-color: #4CAF50; color: white">VENTE</span>
                    <button class="icon-action voir" onclick="voirDetailsVente('${vente.id}')" title="Voir détails">👁️</button>
                    <button class="icon-action supprimer" onclick="confirmerSuppressionVente('${vente.id}')" title="Supprimer">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

// =============================================
// 7. DÉTAILS, SUPPRESSION ET FORMULAIRES
// =============================================

// ========== DÉTAILS DES TOURS ==========

window.voirDetailsTour = function(tourId) {
    console.log('🔍 Détails tour:', tourId);
    
    const tour = tours.find(t => t.id === tourId);
    if (!tour) {
        alert('Tour non trouvé');
        return;
    }
    
    const infosAge = getInfosAgeTour(tour);
    const prixRevient = calculerPrixRevientParPoulet(tour.id);
    const totalInvesti = calculerInvestissementTotalTour(tour.id);
    const beneficeNet = calculerBeneficeNetTour(tour.id);
    
    const detailsHTML = `
        <div class="modal-details">
            <h3>📋 ${tour.nom}</h3>
            
            <div class="details-section">
                <h4>📊 Informations</h4>
                <div class="form-group">
                    <label>Nom :</label>
                    <input type="text" value="${tour.nom}" readonly class="form-input"/>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Date début :</label>
                        <input type="text" value="${formatDate(tour.dateDebut)}" readonly class="form-input"/>
                    </div>
                    <div class="form-group">
                        <label>Âge :</label>
                        <input type="text" value="${infosAge.age} jours" readonly class="form-input" style="color: ${infosAge.niveauAlerte === 'critique' ? 'red' : 'orange'}"/>
                    </div>
                </div>
            </div>
            
            <div class="details-section">
                <h4>🐔 Élevage</h4>
                <div class="form-row">
                    <div class="form-group">
                        <label>Poussins initiaux :</label>
                        <input type="text" value="${tour.nombrePoussins}" readonly class="form-input"/>
                    </div>
                    <div class="form-group">
                        <label>Poulets en vie :</label>
                        <input type="text" value="${tour.poussinsRestants || 0}" readonly class="form-input" style="color: ${tour.poussinsRestants > 0 ? 'green' : 'red'}"/>
                    </div>
                </div>
            </div>
            
            <div class="details-section">
                <h4>💰 Finances</h4>
                <div class="form-row">
                    <div class="form-group">
                        <label>Investissement total :</label>
                        <input type="text" value="${formatMontant(totalInvesti)}" readonly class="form-input"/>
                    </div>
                    <div class="form-group">
                        <label>Prix de revient/poulet :</label>
                        <input type="text" value="${formatMontant(prixRevient)}" readonly class="form-input" style="color: ${prixRevient > 0 ? 'black' : 'green'}"/>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Bénéfice net :</label>
                        <input type="text" value="${formatMontant(beneficeNet)}" readonly class="form-input" style="color: ${beneficeNet >= 0 ? 'green' : 'red'}"/>
                    </div>
                    <div class="form-group">
                        <label>Statut :</label>
                        <input type="text" value="${tour.statut || 'Actif'}" readonly class="form-input" style="color: ${(tour.statut || 'Actif') === 'Actif' ? 'green' : 'blue'}"/>
                    </div>
                </div>
            </div>
            
            <div class="details-actions">
                <button class="btn-secondaire" onclick="fermerModal('modal-details-tour')">Fermer</button>
                <button class="btn-principal" onclick="creerVentePourTour('${tour.id}')">📈 Vendre</button>
            </div>
        </div>
    `;
    
    document.getElementById('details-tour-titre').textContent = 'Détails du Tour';
    document.getElementById('details-tour-contenu').innerHTML = detailsHTML;
    ouvrirModal('modal-details-tour');
};

// ========== SUPPRESSION ==========

window.confirmerSuppressionTour = function(tourId) {
    const tour = tours.find(t => t.id === tourId);
    if (!tour) return;
    
    if (!confirm(`Supprimer le tour "${tour.nom}" ? Cette action est irréversible.`)) {
        return;
    }
    
    // Supprimer le tour
    tours = tours.filter(t => t.id !== tourId);
    
    // Supprimer les données associées
    ventes = ventes.filter(v => v.tourId !== tourId);
    depenses = depenses.filter(d => d.tourId !== tourId);
    mortalites = mortalites.filter(m => m.tourId !== tourId);
    
    sauvegarderDonneesLocale();
    
    // Mettre à jour l'affichage
    afficherListeTours();
    afficherTableauDeBord();
    
    alert('✅ Tour supprimé avec succès');
};

window.confirmerSuppressionVente = function(venteId) {
    const vente = ventes.find(v => v.id === venteId);
    if (!vente) return;
    
    const tour = tours.find(t => t.id === vente.tourId);
    const nomTour = tour ? tour.nom : 'Tour inconnu';
    
    const message = `Supprimer cette vente ?
    
• Tour: ${nomTour}
• Quantité: ${vente.quantite} poulets
• Montant: ${formatMontant(vente.montantTotal || (vente.prixUnitaire * vente.quantite))}
    
Attention: Les poulets seront remis dans le tour !`;
    
    if (!confirm(message)) return;
    
    supprimerVente(venteId).then(success => {
        if (success) {
            afficherListeVentes();
            afficherListeTours();
            afficherTableauDeBord();
            alert('✅ Vente supprimée avec succès');
        } else {
            alert('❌ Erreur lors de la suppression');
        }
    });
};

// Supprimer une vente
async function supprimerVente(venteId) {
    try {
        const vente = ventes.find(v => v.id === venteId);
        if (!vente) return false;
        
        await firebase.firestore()
            .collection('ventes')
            .doc(venteId)
            .delete();
        
        // Supprimer localement
        ventes = ventes.filter(v => v.id !== venteId);
        
        // Restaurer les poulets dans le tour
        const tour = tours.find(t => t.id === vente.tourId);
        if (tour) {
            tour.poussinsRestants += vente.quantite;
            if (tour.poussinsRestants > 0) {
                tour.statut = 'Actif';
            }
        }
        
        sauvegarderDonneesLocale();
        return true;
        
    } catch (error) {
        console.error('❌ Erreur suppression vente:', error);
        return false;
    }
}

// =============================================
// 8. FORMULAIRES
// =============================================

// Initialiser le formulaire de connexion
function initialiserFormulaireConnexion() {
    const form = document.getElementById('form-connexion');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email-connexion')?.value.trim();
        const password = document.getElementById('motdepasse-connexion')?.value;
        
        if (!email || !password) {
            alert('Veuillez remplir tous les champs');
            return;
        }
        
        const btn = this.querySelector('button[type="submit"]');
        const texteOriginal = btn.textContent;
        btn.textContent = 'Connexion...';
        btn.disabled = true;
        
        try {
            const result = await connecterUtilisateur(email, password);
            
            if (result.success) {
                console.log('✅ Connexion réussie');
                // Le reste est géré par Firebase
            } else {
                alert('Erreur: ' + result.error);
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
            
        } catch (error) {
            console.error('❌ Erreur connexion:', error);
            alert('Erreur technique lors de la connexion');
            btn.textContent = texteOriginal;
            btn.disabled = false;
        }
    });
}

// Initialiser le formulaire d'inscription
function initialiserFormulaireInscription() {
    const form = document.getElementById('form-inscription');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log('📝 Formulaire inscription soumis');
        
        const nom = document.getElementById('nom').value;
        const prenom = document.getElementById('prenom').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('motdepasse').value;
        const budget = document.getElementById('budget').value;
        const elevageNom = document.getElementById('elevage-nom').value;
        const localisation = document.getElementById('localisation').value;
        
        if (!nom || !prenom || !email || !password || !budget || !elevageNom) {
            alert('Veuillez remplir tous les champs obligatoires (*)');
            return;
        }
        
        const btn = this.querySelector('button[type="submit"]');
        const texteOriginal = btn.textContent;
        btn.textContent = 'Création...';
        btn.disabled = true;
        
        const userData = {
            nom: nom,
            prenom: prenom,
            budget: parseFloat(budget) || 0,
            elevageNom: elevageNom,
            localisation: localisation || 'Non spécifiée'
        };
        
        try {
            console.log('📝 Tentative d\'inscription:', email);
            const result = await inscrireUtilisateur(email, password, userData);
            
            if (result.success) {
                console.log('✅ Inscription réussie:', result.userId);
                // Le reste est géré par l'observateur d'authentification
            } else {
                alert('Erreur: ' + result.error);
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
            
        } catch (error) {
            console.error('❌ Erreur inscription:', error);
            alert('Une erreur est survenue lors de l\'inscription');
            btn.textContent = texteOriginal;
            btn.disabled = false;
        }
    });
}
function afficherEcranPrincipal() {
    console.log('🏠 Tentative d\'affichage écran principal');
    
    // Vérifier si on a un utilisateur
    if (!currentUserId && firebase.auth().currentUser) {
        currentUserId = firebase.auth().currentUser.uid;
        console.log('👤 User ID récupéré:', currentUserId);
    }
    
    // Cacher tous les écrans
    document.querySelectorAll('.ecran').forEach(ecran => {
        ecran.classList.remove('active');
    });
    
    // Afficher l'écran principal
    const ecranPrincipal = document.getElementById('ecran-principal');
    if (ecranPrincipal) {
        ecranPrincipal.classList.add('active');
        console.log('✅ Écran principal affiché');
    } else {
        console.error('❌ Écran principal non trouvé');
        return;
    }
    
    // Mettre à jour la salutation
    const salutation = document.getElementById('salutation');
    if (salutation) {
        if (utilisateur && utilisateur.prenom) {
            salutation.textContent = `Bonjour ${utilisateur.prenom} !`;
        } else {
            // Essayer de charger l'utilisateur
            if (currentUserId) {
                chargerDonneesUtilisateur(currentUserId).then(() => {
                    if (utilisateur && utilisateur.prenom) {
                        salutation.textContent = `Bonjour ${utilisateur.prenom} !`;
                    } else {
                        salutation.textContent = 'Bonjour Éleveur !';
                    }
                });
            } else {
                salutation.textContent = 'Bonjour Éleveur !';
            }
        }
    }
    
    // Afficher le tableau de bord
    setTimeout(() => {
        afficherTableauDeBord();
        console.log('📊 Tableau de bord mis à jour');
    }, 100);
}

// Initialiser le formulaire de tour
function initialiserFormulaireTour() {
    const form = document.getElementById('form-tour');
    if (!form) return;
    
    // Gestion du poulailler "autre"
    const selectPoulailler = document.getElementById('tour-poulailler');
    const autrePoulaillerDiv = document.getElementById('tour-autre-poulailler');
    
    if (selectPoulailler && autrePoulaillerDiv) {
        selectPoulailler.addEventListener('change', function() {
            autrePoulaillerDiv.style.display = this.value === 'autre' ? 'block' : 'none';
        });
    }
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const nom = document.getElementById('tour-nom')?.value.trim();
        const nombrePoussins = parseInt(document.getElementById('tour-poussins')?.value) || 0;
        const coutPoussin = parseFloat(document.getElementById('tour-cout-poussin')?.value) || 0;
        const poulailler = document.getElementById('tour-poulailler')?.value;
        const autrePoulailler = document.getElementById('tour-nom-poulailler')?.value;
        const dateDebut = document.getElementById('tour-date-debut')?.value;
        
        if (!nom || nombrePoussins <= 0 || coutPoussin <= 0 || !dateDebut) {
            alert('Veuillez remplir tous les champs obligatoires');
            return;
        }
        
        let poulaillerFinal = poulailler;
        if (poulailler === 'autre' && autrePoulailler) {
            poulaillerFinal = autrePoulailler;
        } else if (poulailler === 'autre' && !autrePoulailler) {
            alert('Veuillez spécifier le nom du poulailler');
            return;
        }
        
        const btn = this.querySelector('button[type="submit"]');
        const texteOriginal = btn.textContent;
        btn.textContent = 'Création...';
        btn.disabled = true;
        
        const tourData = {
            nom: nom,
            nombrePoussins: nombrePoussins,
            poussinsRestants: nombrePoussins,
            coutPoussin: coutPoussin,
            coutTotalPoussins: nombrePoussins * coutPoussin,
            poulailler: poulaillerFinal || 'Non spécifié',
            dateDebut: dateDebut,
            statut: 'Actif'
        };
        
        try {
            const result = await sauvegarderTour(tourData);
            
            if (result.success) {
                alert(`✅ Tour "${nom}" créé !`);
                fermerModal('modal-tour');
                form.reset();
                
                afficherListeTours();
                afficherTableauDeBord();
                
            } else {
                alert('Erreur: ' + result.error);
            }
            
        } catch (error) {
            console.error('❌ Erreur création tour:', error);
            alert('Une erreur est survenue');
        } finally {
            btn.textContent = texteOriginal;
            btn.disabled = false;
        }
    });
}

// =============================================
// 9. NAVIGATION ET FONCTIONS GLOBALES
// =============================================

// ========== NAVIGATION PRINCIPALE ==========

window.commencerMaintenant = function() {
    console.log('🎬 Commencer maintenant');
    afficherEcran('ecran-connexion');
};

window.afficherEcranConnexion = function() {
    afficherEcran('ecran-connexion');
};

window.afficherEcranInscription = function() {
    afficherEcran('ecran-inscription');
};

window.afficherEcranPrincipal = function() {
    afficherEcran('ecran-principal');
    
    // Mettre à jour la salutation
    const salutation = document.getElementById('salutation');
    if (salutation && utilisateur && utilisateur.prenom) {
        salutation.textContent = `Bonjour ${utilisateur.prenom} !`;
    }
    
    // Afficher le tableau de bord
    setTimeout(afficherTableauDeBord, 100);
};

// ========== NAVIGATION MODULES ==========

window.ouvrirGestionTours = function() {
    console.log('📋 Ouvrir gestion tours');
    afficherEcran('ecran-tours');
    setTimeout(afficherListeTours, 100);
};

window.ouvrirGestionVentes = function() {
    console.log('💰 Ouvrir gestion ventes');
    afficherEcran('ecran-ventes');
    setTimeout(afficherListeVentes, 100);
};

window.ouvrirGestionDepenses = function() {
    console.log('📊 Ouvrir gestion dépenses');
    afficherEcran('ecran-depenses');
};

window.ouvrirGestionMortalites = function() {
    console.log('💀 Ouvrir gestion mortalités');
    afficherEcran('ecran-mortalites');
};

window.ouvrirRapports = function() {
    console.log('📈 Ouvrir rapports');
    afficherEcran('ecran-rapports');
};

window.ouvrirParametres = function() {
    console.log('⚙️ Ouvrir paramètres');
    afficherEcran('ecran-parametres');
};

// ========== ACTIONS RAPIDES ==========

window.creerNouveauTour = function() {
    console.log('➕ Créer nouveau tour');
    
    // Initialiser la date
    document.getElementById('tour-date-debut').value = new Date().toISOString().split('T')[0];
    
    // Initialiser les poulaillers
    const selectPoulailler = document.getElementById('tour-poulailler');
    if (selectPoulailler) {
        selectPoulailler.innerHTML = '<option value="">Sélectionnez un poulailler</option>' +
            POULAILLERS.map(p => `<option value="${p.id}">${p.nom}</option>`).join('');
    }
    
    ouvrirModal('modal-tour');
};

window.creerNouvelleVente = function() {
    console.log('💰 Créer nouvelle vente');
    
    // Initialiser la date
    document.getElementById('vente-date').value = new Date().toISOString().split('T')[0];
    
    // Remplir la liste des tours
    const selectTour = document.getElementById('vente-tour');
    if (selectTour) {
        const toursActifs = tours.filter(tour => 
            (tour.poussinsRestants && tour.poussinsRestants > 0) && 
            (tour.statut === 'Actif' || !tour.statut)
        );
        
        selectTour.innerHTML = '<option value="">Sélectionnez un tour</option>' +
            toursActifs.map(tour => 
                `<option value="${tour.id}">${tour.nom} (${tour.poussinsRestants} restants)</option>`
            ).join('');
    }
    
    ouvrirModal('modal-vente');
};

window.creerNouvelleDepense = function() {
    console.log('📊 Créer nouvelle dépense');
    
    document.getElementById('depense-date').value = new Date().toISOString().split('T')[0];
    ouvrirModal('modal-depense');
};

window.declarerMortalite = function() {
    console.log('💀 Déclarer mortalité');
    
    document.getElementById('mortalite-date').value = new Date().toISOString().split('T')[0];
    ouvrirModal('modal-mortalite');
};

// ========== FONCTIONS UTILITAIRES GLOBALES ==========

window.fermerModal = fermerModal;

window.deconnecter = function() {
    if (confirm('Voulez-vous vous déconnecter ?')) {
        if (typeof firebase !== 'undefined') {
            firebase.auth().signOut();
        }
        utilisateur = null;
        afficherEcran('ecran-bienvenue');
    }
};

window.exporterDonnees = function() {
    const data = {
        utilisateur: utilisateur,
        tours: tours,
        ventes: ventes,
        depenses: depenses,
        mortalites: mortalites,
        parametres: parametres,
        dateExport: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chicken-manage-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert('✅ Données exportées avec succès !');
};

window.quitterApplication = function() {
    if (confirm('Voulez-vous vraiment quitter l\'application ?')) {
        window.close();
        alert('Pour fermer l\'application, fermez l\'onglet ou la fenêtre.');
    }
};

// ========== FONCTIONS DE DÉTAILS ==========

window.voirDetailsVente = function(venteId) {
    console.log('🔍 Détails vente:', venteId);
    
    const vente = ventes.find(v => v.id === venteId);
    if (!vente) {
        alert('Vente non trouvée');
        return;
    }
    
    alert(`Détails de la vente:
    
Tour: ${tours.find(t => t.id === vente.tourId)?.nom || 'Inconnu'}
Quantité: ${vente.quantite} poulets
Prix unitaire: ${formatMontant(vente.prixUnitaire)}
Montant total: ${formatMontant(vente.montantTotal || (vente.prixUnitaire * vente.quantite))}
Date: ${formatDate(vente.dateVente)}`);
};

window.creerVentePourTour = function(tourId) {
    const tour = tours.find(t => t.id === tourId);
    if (!tour) return;
    
    const select = document.getElementById('vente-tour');
    if (select) {
        select.value = tourId;
    }
    
    fermerModal('modal-details-tour');
    ouvrirModal('modal-vente');
};

// =============================================
// 10. INITIALISATION ET DÉMARRAGE
// =============================================

// Initialiser tous les formulaires
function initialiserFormulaires() {
    console.log('📝 Initialisation des formulaires');
    
// REMPLACEZ SEULEMENT la partie connexion (environ lignes 1390-1430) :
const formConnexion = document.getElementById('form-connexion');
if (formConnexion) {
    formConnexion.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email-connexion')?.value.trim();
        const password = document.getElementById('motdepasse-connexion')?.value;
        
        if (!email || !password) {
            alert('Veuillez remplir tous les champs');
            return;
        }
        
        const btn = this.querySelector('button[type="submit"]');
        const texteOriginal = btn.textContent;
        const htmlOriginal = btn.innerHTML;
        
        // Désactiver le bouton et montrer l'état "chargement"
        btn.disabled = true;
        btn.textContent = 'Connexion en cours...';
        
        try {
            const result = await connecterUtilisateur(email, password);
            
            if (result.success) {
                console.log('✅ Connexion réussie, attente redirection Firebase...');
                // Le bouton reste désactivé - Firebase va rediriger automatiquement
                // Attendre un peu puis vérifier si Firebase a redirigé
                setTimeout(() => {
                    // Si après 3 secondes on est toujours sur l'écran de connexion
                    const ecranActif = document.querySelector('.ecran.active');
                    if (ecranActif && ecranActif.id === 'ecran-connexion') {
                        console.log('🔄 Redirection manuelle...');
                        afficherEcranPrincipal();
                    }
                }, 3000);
                
            } else {
                // EN CAS D'ERREUR : réactiver le bouton
                alert('❌ ' + result.error);
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
            
        } catch (error) {
            console.error('❌ Erreur inattendue:', error);
            alert('Erreur technique inattendue');
            // TOUJOURS réactiver le bouton en cas d'erreur
            btn.textContent = texteOriginal;
            btn.disabled = false;
        }
    });
}
    // 2. FORMULAIRE D'INSCRIPTION
    const formInscription = document.getElementById('form-inscription');
    if (formInscription) {
        formInscription.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const nom = document.getElementById('nom').value;
            const prenom = document.getElementById('prenom').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('motdepasse').value;
            const budget = document.getElementById('budget').value;
            const elevageNom = document.getElementById('elevage-nom').value;
            
            if (!nom || !prenom || !email || !password || !budget || !elevageNom) {
                alert('Veuillez remplir tous les champs obligatoires');
                return;
            }
            
            const btn = this.querySelector('button');
            btn.disabled = true;
            btn.textContent = 'Création...';
            
            const userData = {
                nom: nom,
                prenom: prenom,
                budget: parseFloat(budget),
                elevageNom: elevageNom,
                localisation: document.getElementById('localisation').value || 'Non spécifiée'
            };
            
            const result = await inscrireUtilisateur(email, password, userData);
            
            if (!result.success) {
                alert('Erreur: ' + result.error);
                btn.disabled = false;
                btn.textContent = 'CREER MON COMPTE';
            }
        });
    }
    
    // 3. FORMULAIRE TOUR
    const formTour = document.getElementById('form-tour');
    if (formTour) {
        // Gestion poulailler autre
        const selectPoulailler = document.getElementById('tour-poulailler');
        const autrePoulaillerDiv = document.getElementById('tour-autre-poulailler');
        
        if (selectPoulailler && autrePoulaillerDiv) {
            selectPoulailler.addEventListener('change', function() {
                autrePoulaillerDiv.style.display = this.value === 'autre' ? 'block' : 'none';
            });
        }
        
        formTour.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const nom = document.getElementById('tour-nom')?.value.trim();
            const nombrePoussins = parseInt(document.getElementById('tour-poussins')?.value) || 0;
            const coutPoussin = parseFloat(document.getElementById('tour-cout-poussin')?.value) || 0;
            const poulailler = document.getElementById('tour-poulailler')?.value;
            const autrePoulailler = document.getElementById('tour-nom-poulailler')?.value;
            const dateDebut = document.getElementById('tour-date-debut')?.value;
            
            if (!nom || nombrePoussins <= 0 || coutPoussin <= 0 || !dateDebut) {
                alert('Veuillez remplir tous les champs obligatoires');
                return;
            }
            
            let poulaillerFinal = poulailler;
            if (poulailler === 'autre' && autrePoulailler) {
                poulaillerFinal = autrePoulailler;
            } else if (poulailler === 'autre' && !autrePoulailler) {
                alert('Veuillez spécifier le nom du poulailler');
                return;
            }
            
            const btn = this.querySelector('button[type="submit"]');
            const texteOriginal = btn.textContent;
            btn.textContent = 'Création...';
            btn.disabled = true;
            
            const tourData = {
                nom: nom,
                nombrePoussins: nombrePoussins,
                poussinsRestants: nombrePoussins,
                coutPoussin: coutPoussin,
                coutTotalPoussins: nombrePoussins * coutPoussin,
                poulailler: poulaillerFinal || 'Non spécifié',
                dateDebut: dateDebut,
                statut: 'Actif'
            };
            
            try {
                const result = await sauvegarderTour(tourData);
                
                if (result.success) {
                    alert(`✅ Tour "${nom}" créé !`);
                    fermerModal('modal-tour');
                    formTour.reset();
                    afficherListeTours();
                    afficherTableauDeBord();
                } else {
                    alert('Erreur: ' + result.error);
                }
                
            } catch (error) {
                console.error('❌ Erreur création tour:', error);
                alert('Une erreur est survenue');
            } finally {
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
        });
    }
    
    // 4. FORMULAIRE VENTE
    const formVente = document.getElementById('form-vente');
    if (formVente) {
        // Calcul bénéfice prévisionnel
        const quantiteInput = document.getElementById('vente-quantite');
        const prixInput = document.getElementById('vente-prix-unitaire');
        const tourSelect = document.getElementById('vente-tour');
        
        const calculerBeneficePrevisionnel = () => {
            const tourId = tourSelect.value;
            const quantite = parseInt(quantiteInput.value) || 0;
            const prixUnitaire = parseFloat(prixInput.value) || 0;
            
            if (!tourId || quantite <= 0 || prixUnitaire <= 0) return;
            
            const tour = tours.find(t => t.id === tourId);
            if (!tour) return;
            
            const prixRevient = calculerPrixRevientParPoulet(tourId);
            const beneficeParPoulet = prixUnitaire - prixRevient;
            const beneficeTotal = beneficeParPoulet * quantite;
            
            const prixRevientEl = document.getElementById('prix-revient-info');
            const beneficeEl = document.getElementById('benefice-previsionnel');
            if (prixRevientEl) prixRevientEl.textContent = formatMontant(prixRevient);
            if (beneficeEl) beneficeEl.textContent = formatMontant(beneficeTotal);
            
            const alerte = document.getElementById('alerte-vente-perte');
            const btnConfirmer = document.getElementById('btn-confirmer-vente');
            
            if (beneficeTotal < 0) {
                if (alerte) alerte.style.display = 'block';
                if (btnConfirmer && parametres.bloquerVentesPerte) {
                    btnConfirmer.disabled = true;
                }
            } else {
                if (alerte) alerte.style.display = 'none';
                if (btnConfirmer) btnConfirmer.disabled = false;
            }
        };
        
        if (quantiteInput) quantiteInput.addEventListener('input', calculerBeneficePrevisionnel);
        if (prixInput) prixInput.addEventListener('input', calculerBeneficePrevisionnel);
        if (tourSelect) tourSelect.addEventListener('change', calculerBeneficePrevisionnel);
        
        formVente.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const tourId = document.getElementById('vente-tour').value;
            const quantite = parseInt(document.getElementById('vente-quantite').value) || 0;
            const prixUnitaire = parseFloat(document.getElementById('vente-prix-unitaire').value) || 0;
            const vendeur = document.getElementById('vente-vendeur').value.trim();
            const acheteur = document.getElementById('vente-acheteur').value.trim();
            const contact = document.getElementById('vente-contact').value.trim();
            const dateVente = document.getElementById('vente-date').value;
            
            if (!tourId || quantite <= 0 || prixUnitaire <= 0 || !vendeur || !acheteur || !dateVente) {
                alert('Veuillez remplir tous les champs obligatoires');
                return;
            }
            
            const tour = tours.find(t => t.id === tourId);
            if (!tour) {
                alert('Tour non trouvé');
                return;
            }
            
            if (quantite > tour.poussinsRestants) {
                alert(`Quantité insuffisante ! Seulement ${tour.poussinsRestants} poulets disponibles`);
                return;
            }
            
            const prixRevient = calculerPrixRevientParPoulet(tourId);
            const beneficeParPoulet = prixUnitaire - prixRevient;
            const beneficeTotal = beneficeParPoulet * quantite;
            
            if (beneficeTotal < 0 && parametres.bloquerVentesPerte) {
                if (!confirm(`ATTENTION: Perte de ${formatMontant(-beneficeTotal)} ! Continuer ?`)) {
                    return;
                }
            }
            
            const btn = this.querySelector('button[type="submit"]');
            const texteOriginal = btn.textContent;
            btn.textContent = 'Enregistrement...';
            btn.disabled = true;
            
            const venteData = {
                tourId: tourId,
                quantite: quantite,
                prixUnitaire: prixUnitaire,
                montantTotal: prixUnitaire * quantite,
                vendeur: vendeur,
                acheteur: acheteur,
                contact: contact || '',
                dateVente: dateVente,
                prixRevient: prixRevient,
                benefice: beneficeTotal,
                poussinsRestantsApres: tour.poussinsRestants - quantite
            };
            
            try {
                const result = await sauvegarderVente(venteData);
                
                if (result.success) {
                    alert(`✅ Vente enregistrée !\n${quantite} poulets\nTotal: ${formatMontant(venteData.montantTotal)}\nBénéfice: ${formatMontant(beneficeTotal)}`);
                    
                    fermerModal('modal-vente');
                    formVente.reset();
                    afficherListeVentes();
                    afficherListeTours();
                    afficherTableauDeBord();
                    
                } else {
                    alert('Erreur: ' + result.error);
                }
                
            } catch (error) {
                console.error('❌ Erreur vente:', error);
                alert('Erreur technique');
            } finally {
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
        });
    }
    
    // 5. FORMULAIRE DÉPENSE
    const formDepense = document.getElementById('form-depense');
    if (formDepense) {
        // Remplir liste tours
        const selectTour = document.getElementById('depense-tour');
        if (selectTour) {
            const updateToursList = () => {
                selectTour.innerHTML = '<option value="">Dépense générale</option>' +
                    tours.map(t => `<option value="${t.id}">${t.nom}</option>`).join('');
            };
            updateToursList();
        }
        
        formDepense.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const type = document.getElementById('depense-type').value;
            const tourId = document.getElementById('depense-tour').value || null;
            const description = document.getElementById('depense-description').value.trim();
            const montant = parseFloat(document.getElementById('depense-montant').value) || 0;
            const fournisseur = document.getElementById('depense-fournisseur').value.trim();
            const date = document.getElementById('depense-date').value;
            
            if (!type || !description || montant <= 0 || !date) {
                alert('Veuillez remplir tous les champs obligatoires');
                return;
            }
            
            const btn = this.querySelector('button[type="submit"]');
            const texteOriginal = btn.textContent;
            btn.textContent = 'Enregistrement...';
            btn.disabled = true;
            
            const depenseData = {
                type: type,
                tourId: tourId,
                description: description,
                montant: montant,
                fournisseur: fournisseur || '',
                date: date,
                notes: document.getElementById('depense-notes').value.trim() || ''
            };
            
            try {
                const result = await sauvegarderDepense(depenseData);
                
                if (result.success) {
                    alert(`✅ Dépense enregistrée !\nType: ${TYPES_DEPENSES[type]?.nom || type}\nMontant: ${formatMontant(montant)}`);
                    
                    fermerModal('modal-depense');
                    formDepense.reset();
                    afficherStatistiquesDepenses();
                    afficherTableauDeBord();
                    
                } else {
                    alert('Erreur: ' + result.error);
                }
                
            } catch (error) {
                console.error('❌ Erreur dépense:', error);
                alert('Erreur technique');
            } finally {
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
        });
    }
    
    // 6. FORMULAIRE MORTALITÉ
    const formMortalite = document.getElementById('form-mortalite');
    if (formMortalite) {
        // Gestion cause autre
        const selectCause = document.getElementById('mortalite-cause');
        const autreCauseDiv = document.getElementById('mortalite-autre-cause');
        
        if (selectCause && autreCauseDiv) {
            selectCause.addEventListener('change', function() {
                autreCauseDiv.style.display = this.value === 'autre' ? 'block' : 'none';
            });
        }
        
        formMortalite.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const tourId = document.getElementById('mortalite-tour').value;
            const quantite = parseInt(document.getElementById('mortalite-quantite').value) || 0;
            const cause = document.getElementById('mortalite-cause').value;
            const date = document.getElementById('mortalite-date').value;
            
            if (!tourId || quantite <= 0 || !cause || !date) {
                alert('Veuillez remplir tous les champs obligatoires');
                return;
            }
            
            let causeFinale = cause;
            if (cause === 'autre') {
                const autreCause = document.getElementById('mortalite-cause-autre')?.value.trim();
                if (!autreCause) {
                    alert('Veuillez spécifier la cause');
                    return;
                }
                causeFinale = autreCause;
            }
            
            const btn = this.querySelector('button[type="submit"]');
            const texteOriginal = btn.textContent;
            btn.textContent = 'Déclaration...';
            btn.disabled = true;
            
            const mortaliteData = {
                tourId: tourId,
                quantite: quantite,
                cause: causeFinale,
                date: date,
                actions: document.getElementById('mortalite-actions').value.trim() || ''
            };
            
            try {
                // Ici vous ajouterez la fonction sauvegarderMortalite
                alert('✅ Mortalité déclarée !\nQuantité: ' + quantite + '\nCause: ' + causeFinale);
                
                fermerModal('modal-mortalite');
                formMortalite.reset();
                
            } catch (error) {
                console.error('❌ Erreur mortalité:', error);
                alert('Erreur technique');
            } finally {
                btn.textContent = texteOriginal;
                btn.disabled = false;
            }
        });
    }
    
    console.log('✅ Tous les formulaires initialisés');
}

// Initialiser l'application
function initialiserApplication() {
    console.log('🚀 Initialisation de l\'application');
    
    // Vérifier la connexion réseau
    verifierConnexionReseau();
    
    // 1. Initialiser Firebase
    const firebaseInitialise = initialiserFirebase();
    
    // 2. Initialiser les dates dans les formulaires
    initialiserDatesFormulaires();
    
    // 3. Initialiser les formulaires
    initialiserFormulaires();
    
    // 4. Initialiser l'authentification (cela gère déjà la redirection)
    initialiserAuth();
    
    // 5. Charger les données locales
    chargerDonneesLocale();
    
    // 6. Vérifier l'état initial
    setTimeout(() => {
        const ecranActif = document.querySelector('.ecran.active');
        if (!ecranActif) {
            // Si aucun écran n'est actif, afficher l'écran de bienvenue
            const bienvenue = document.getElementById('ecran-bienvenue');
            if (bienvenue) {
                bienvenue.classList.add('active');
            }
        }
    }, 500);
    
    console.log('✅ Application initialisée');
}

// Démarrer quand le DOM est chargé
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Démarrage de l\'application');
    
    // Attendre que tout soit chargé
    setTimeout(() => {
        initialiserApplication();
    }, 100);
});

// Gestion des erreurs globales
window.addEventListener('error', function(event) {
    console.error('❌ Erreur globale:', event.error);
});

window.addEventListener('unhandledrejection', function(event) {
    console.error('❌ Promise rejetée:', event.reason);
});

// REMPLACEZ cette fonction (ajoutez une vérification de sécurité) :
function verifierConnexionReseau() {
    console.log('📡 État réseau:', navigator.onLine ? 'En ligne' : 'Hors ligne');
    
    // Écouter les changements d'état réseau
    window.addEventListener('online', () => {
        console.log('✅ Connexion Internet rétablie');
    });
    
    window.addEventListener('offline', () => {
        console.log('❌ Connexion Internet perdue');
        // Vérification de sécurité avant d'accéder à document.querySelector
        try {
            const ecranActif = document.querySelector('.ecran.active');
            if (ecranActif && ecranActif.id === 'ecran-connexion') {
                console.log('⚠️ Connexion perdue pendant la connexion');
            }
        } catch (error) {
            console.log('⚠️ Erreur lors de la vérification réseau:', error);
        }
    });
    
    return navigator.onLine;
}

// Ajoutez cette fonction pour tester
window.forcerRedirection = function() {
    console.log('🔄 Forçage redirection manuelle');
    
    // Vérifier l'état Firebase
    const user = firebase.auth().currentUser;
    if (user) {
        console.log('✅ User Firebase trouvé:', user.uid);
        currentUserId = user.uid;
        afficherEcranPrincipal();
    } else {
        alert('❌ Aucun utilisateur Firebase connecté');
        console.log('ℹ️ État Firebase:', firebase.auth().currentUser);
    }
};

// Dans votre HTML, ajoutez un bouton de test (temporaire)
// <button onclick="forcerRedirection()" style="position:fixed;top:10px;right:10px;z-index:9999">TEST</button>
console.log("✅ Partie 10/10 : Initialisation chargée");
console.log("=========================================");
console.log("🎉 CHICKEN MANAGE - CODE UNIFIÉ PRÊT !");
console.log("=========================================");