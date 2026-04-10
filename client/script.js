// On se connecte au serveur Socket.io
const socket = io();

// État du jeu
// currentCode va stocker le code de la partie
let currentCode = null;

// isCreator dit si le joueur actuel est celui qui a créé la partie
let isCreator = false;

// currentTimerInterval sert à stocker l'identifiant du chronomètre pour pouvoir l'arrêter plus tard
let currentTimerInterval = null;

// Éléments DOM
// RÉCUPÉRATION DES ÉLÉMENTS DE LA PAGE HTML 
// On va chercher tous les blocs et boutons de la page pour pouvoir les manipuler
const elements = {
    menu: document.getElementById('menu'),
    lobby: document.getElementById('lobby'),
    game: document.getElementById('game'),
    gameOver: document.getElementById('gameOver'),
    sessionCode: document.getElementById('sessionCode'),
    playersList: document.getElementById('playersList'),
    startGameBtn: document.getElementById('startGameBtn'),
    waitingMsg: document.getElementById('waitingMsg'),
    questionText: document.getElementById('questionText'),
    questionCounter: document.getElementById('questionCounter'),
    timer: document.getElementById('timer'),
    answers: document.getElementById('answers'),
    scores: document.getElementById('scores'),
    finalScores: document.getElementById('finalScores')
};

//GESTIONNAIRES D'ÉVÉNEMENTS

// Quand on clique sur le bouton "Créer une partie"
document.getElementById('createBtn').addEventListener('click', () => {
    // On lit le nombre de questions choisi par l'utilisateur
    const nbQuestions = document.getElementById('nbQuestions').value;

    // On envoie un message au serveur pour créer une partie
    // Le serveur répondra dans la fonction handleCreateGameResponse
    socket.emit('createGame', { nbQuestions: parseInt(nbQuestions) }, handleCreateGameResponse);
});

// Quand on clique sur le bouton "Rejoindre une partie"
document.getElementById('joinBtn').addEventListener('click', () => {
    // On récupère le code (en majuscules) et le pseudo
    const code = document.getElementById('joinCode').value.toUpperCase();
    const pseudo = document.getElementById('pseudo').value;
    
// Vérification simple : si un des champs est vide, on alerte
    if (!code || !pseudo) {
        alert("Veuillez entrer un code et un pseudo");
        return;
    }
    
// On demande au serveur de nous faire rejoindre la partie
    socket.emit('joinGame', { code, pseudo }, (response) => handleJoinGameResponse(response, code));
});


// Quand l'hôte clique sur "Démarrer la partie" (seulement visible pour lui)
elements.startGameBtn.addEventListener('click', () => {
    // On envoie un message au serveur pour lancer le jeu
    socket.emit('startGame', { code: currentCode });
});

//FONCTIONS DE RÉPONSE

// Fonction appelée quand le serveur a créé la partie
function handleCreateGameResponse(response) {

    // Si le serveur a renvoyé une erreur, on l'affiche
    if (response.error) {
        alert(response.error);
        return;
    }
    
    // On mémorise le code de la partie
    currentCode = response.code;

    // Le joueur actuel est l'hôte (créateur)
    isCreator = true;
    
    // On affiche l'écran du lobby (salle d'attente) en mode "hôte"
    showLobby(true);
    
    // L'hôte rejoint automatiquement sa propre partie avec un pseudo "Hôte_XXXX"
    const creatorPseudo = `Hôte_${currentCode}`;
    socket.emit('joinGame', { code: currentCode, pseudo: creatorPseudo }, (res) => {
        if (res.error) alert(res.error);
    });
}

// Fonction appelée quand le serveur a accepté qu'on rejoigne une partie
function handleJoinGameResponse(response, code) {
    if (response.error) {
        alert(response.error);
        return;
    }
    
    // On mémorise le code
    currentCode = code;
    // Ce joueur n'est PAS l'hôte
    isCreator = false;
    // On affiche le lobby en mode "joueur normal"
    showLobby(false);
}

// AFFICHAGE DES VUES 
// AFFICHAGE DES DIFFÉRENTS ÉCRANS

// Affiche l'écran d'attente (lobby)
// isCreatorMode = true pour l'hôte (il voit le bouton Démarrer)
// isCreatorMode = false pour les autres (ils voient "En attente...")
function showLobby(isCreatorMode) {

    // On cache l'écran d'accueil et on montre le lobby
    elements.menu.style.display = 'none';
    elements.lobby.style.display = 'block';
    // On affiche le code de session à l'écran
    elements.sessionCode.textContent = currentCode;
    
    if (isCreatorMode) {

        // Si c'est l'hôte, on montre le bouton Démarrer
        elements.startGameBtn.style.display = 'block';
        elements.waitingMsg.style.display = 'none';
    } else {
        // Si c'est un joueur normal, on cache le bouton Démarrer
        elements.startGameBtn.style.display = 'none';
        // Et on montre le message "En attente que l'hôte démarre..."
        elements.waitingMsg.style.display = 'block';
    }
}

// Affiche l'écran de jeu (quand la partie commence)
function showGame() {
    elements.lobby.style.display = 'none';
    elements.game.style.display = 'block';
}

// Affiche l'écran de fin de partie
function showGameOver() {
    elements.game.style.display = 'none';
    elements.gameOver.style.display = 'block';
}

// FONCTIONS UTILITAIRES

// Arrête le chronomètre pour éviter qu'il continue de tourner
function stopTimer() {
    if (currentTimerInterval) {
        clearInterval(currentTimerInterval);
        currentTimerInterval = null;
    }
}

// Désactive tous les boutons de réponse pour qu'on ne puisse plus répondre
function disableAllAnswerButtons() {
    // On cherche tous les éléments avec la classe "answer-btn"
    const buttons = document.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
        btn.disabled = true; // disabled = true rend le bouton inactif
    });
}


// Vide la zone des réponses pour enlever les boutons de la question précédente
function clearAnswersContainer() {
    elements.answers.innerHTML = '';  // innerHTML = '' efface tout le contenu
}


// Ajoute un bouton de réponse dans la zone des réponses
function addAnswerButton(text, index) {
    // On crée un nouveau bouton
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.className = 'answer-btn';
    btn.addEventListener('click', () => {
        // Quand on clique sur ce bouton, on envoie la réponse au serveur
        socket.emit('submitAnswer', { code: currentCode, answerIndex: index + 1 });
        // Et on désactive tous les boutons car on ne peut répondre qu'une fois
        disableAllAnswerButtons();
    });

    // On ajoute le bouton dans la zone des réponses
    elements.answers.appendChild(btn);
}

// Affiche un message avec la bonne réponse
function displayCorrectAnswerMessage(correctText) {
    // On crée un nouveau div pour le message
    const msg = document.createElement('div');
    msg.textContent = `✅ Bonne réponse : ${correctText}`;
    msg.className = 'correct-answer-message';
    elements.answers.appendChild(msg);
    // On fait disparaître le message automatiquement au bout de 2 secondes
    setTimeout(() => msg.remove(), 2000);
}

// Met en vert le bouton de la bonne réponse
function highlightCorrectAnswer(correctIndex) {
    const buttons = document.querySelectorAll('.answer-btn');
    buttons.forEach((btn, idx) => {
        if (idx + 1 === correctIndex) {
            // Si c'est le bon index (1, 2, 3 ou 4)
            btn.style.background = '#4CAF50';  // On met le fond en vert
            btn.style.color = 'white';  // On met le texte en blanc
        }

        // On désactive tous les boutons
        btn.disabled = true;
    });
}

// ÉVÉNEMENTS SOCKET
// Ces fonctions s'exécutent quand le serveur nous envoie un message

// Le serveur envoie la liste mise à jour des joueurs dans le lobby
socket.on('playersUpdate', (players) => {
    // On transforme le tableau des pseudos en liste HTML
    elements.playersList.innerHTML = players.map(p => `<li>👤 ${p}</li>`).join('');
});


// Le serveur dit que la partie a commencé
socket.on('gameStarted', () => {
    // On passe à l'écran de jeu
    showGame();
});

// Le serveur envoie une nouvelle question
socket.on('newQuestion', (data) => {
    // Nettoyer l'état précédent
    stopTimer(); // On arrête l'ancien chronomètre
    clearAnswersContainer();  // On vide les anciens boutons
    
    // On affiche la nouvelle question
    elements.questionText.textContent = data.question;
    elements.questionCounter.textContent = `Question ${data.questionNumber}/${data.totalQuestions}`;
    elements.timer.textContent = `⏱️ ${data.timeLimit}s`;
    
    // Créer les boutons de réponse
    data.reponses.forEach((rep, index) => {
        addAnswerButton(rep, index);
    });
    
    // On démarre le chronomètre visuel qui descend de 10 à 0
    let timeLeft = data.timeLimit;
    currentTimerInterval = setInterval(() => {
        timeLeft--;
        elements.timer.textContent = `⏱️ ${timeLeft}s`;
        if (timeLeft <= 0) {
            // Quand on arrive à 0, on arrête le chrono
            stopTimer();
        }
    }, 1000);
    
    // Arrêter le timer à la fin du temps imparti
    setTimeout(() => {
        stopTimer();
    }, data.timeLimit * 1000);
});

// Le serveur révèle la bonne réponse après le temps imparti
socket.on('showAnswer', (data) => {
    stopTimer();
    highlightCorrectAnswer(data.correctAnswer);
    displayCorrectAnswerMessage(data.correctText);
});

// Le serveur envoie le classement mis à jour
socket.on('scoresUpdate', (scores) => {
    // On trie les scores du plus grand au plus petit
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    // On affiche le classement dans la zone dédiée
    elements.scores.innerHTML = '<h3>📊 Classement</h3>' + 
        sorted.map(([pseudo, score]) => `<div>${pseudo}: ${score} pts</div>`).join('');
});


// Le serveur dit que la partie est terminée
socket.on('gameOver', (data) => {
    showGameOver(); // On affiche l'écran de fin
    
    // On trie les scores finaux
    const sorted = Object.entries(data.finalScores).sort((a, b) => b[1] - a[1]);

    // On affiche le classement final avec les numéros (1., 2., 3., ...)
    elements.finalScores.innerHTML = sorted.map(([pseudo, score], idx) => 
        `<div>${idx + 1}. ${pseudo} : ${score} points</div>`
    ).join('');
});