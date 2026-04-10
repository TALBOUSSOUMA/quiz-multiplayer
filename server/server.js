// On importe Express pour créer un serveur web facilement
const express = require('express');
// On importe le module HTTP de base de Node.js
const http = require('http');

// On importe Socket.io pour la communication temps réel (web sockets)
const socketIo = require('socket.io');

// On importe le module Path pour manipuler les chemins de fichiers
const path = require('path');
// On importe notre fichier database.js qui gère la base de données SQLite
const db = require('./database');

// On crée l'application Express
const app = express();
// On crée un serveur HTTP à partir de l'application Express
const server = http.createServer(app);
// On attache Socket.io au serveur HTTP
const io = socketIo(server);


// On dit à Express de servir les fichiers du dossier "client"
// __dirname = le dossier courant (server/)
// On remonte d'un niveau (../) pour aller dans le dossier client
app.use(express.static(path.join(__dirname, '../client')));


// STOCKAGE DES PARTIES
// sessions est une Map (un dictionnaire) qui stocke toutes les parties en cours
// La clé est le code de session (ex: "ABC123")
// La valeur est un objet qui contient les infos de la partie
const sessions = new Map();

// FONCTION POUR GÉNÉRER UN CODE ALEATOIRE
// Cette fonction retourne un code de 6 caractères
function generateSessionCode() {

// Math.random() donne un nombre aléatoire
// toString(36) le convertit en base 36 (lettres + chiffres)
// substring(2,8) prend les caractères de la position 2 à 8
// toUpperCase() met tout en majuscules
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}


// io.on('connection') est appelé à chaque fois qu'un navigateur se connecte
io.on('connection', (socket) => {

// socket représente la connexion d'UN client 
// socket.id est un identifiant unique pour ce client
  console.log('🟢 Client connecté:', socket.id);

  socket.on('createGame', ({ nbQuestions }, callback) => {
  // nbQuestions = le nombre de questions choisi par le joueur
  // callback = une fonction pour répondre au client
    
    // On génère un code unique pour cette session
    const code = generateSessionCode();
    
// LIMIT ? limite le nombre de questions (remplace ? par nbQuestions)
    db.all("SELECT * FROM questions ORDER BY RANDOM() LIMIT ?", nbQuestions, (err, questions) => {

// Si erreur, on envoie un message d'erreur au client
      if (err) {
        callback({ error: "Erreur base de données" });
        return;
      }
  // On crée un objet pour stocker toutes les infos de la partie 
      sessions.set(code, {
        players: new Map(),
        questions: questions,
        currentQuestionIndex: 0,
        started: false,
        nbQuestions: nbQuestions,
        currentQuestionStart: null,
        answers: new Set(),
        creatorId: socket.id
      });
      
// On fait rejoindre le créateur dans la "salle" du code
      socket.join(code);
// On renvoie le code au client pour qu'il l'affiche
      callback({ code });
    });
  });

  // ÉVÉNEMENT "joinGame" (rejoindre une partie)
  socket.on('joinGame', ({ code, pseudo }, callback) => {
    const session = sessions.get(code);

// Si la session n'existe pas, on renvoie une erreur
    
    if (!session) {
      callback({ error: "Session inexistante" });
      return;
    }
    
  // Si la partie a déjà commencé, on ne peut pas rejoindre
    if (session.started) {
      callback({ error: "Partie déjà commencée" });
      return;
    }
    

// On vérifie si le pseudo n'est pas déjà pris
// On parcourt tous les joueurs de la session
    for (let [id, player] of session.players) {
      if (player.pseudo === pseudo) {
        callback({ error: "Pseudo déjà pris" });
        return;
      }
    }

// On fait rejoindre le client dans la salle
    socket.join(code);

// On ajoute le joueur à la liste des joueurs
// Chaque joueur a un pseudo et un score initial à 0
    session.players.set(socket.id, { pseudo, score: 0 });
    

// On crée la liste des pseudos pour l'afficher à tous les joueurs
    const playersList = Array.from(session.players.values()).map(p => p.pseudo);
// On envoie la liste mise à jour à tous les joueurs de la salle
    io.to(code).emit('playersUpdate', playersList);
    

// On confirme au client qu'il a bien rejoint
    callback({ success: true });
  });

  socket.on('startGame', ({ code }) => {
// On récupère la session
    const session = sessions.get(code);
// Si la session n'existe pas ou que la partie a déjà commencé, on ignore
    if (!session || session.started) return;
    // Seul le créateur (hôte) peut lancer la partie
    if (session.creatorId !== socket.id) return;
    
// On marque la partie comme commencée
    session.started = true;

// On prévient tous les joueurs que la partie commence
    io.to(code).emit('gameStarted');
// On envoie la première question
    sendNextQuestion(code);
  });

  function sendNextQuestion(code) {

// On récupère la session
    const session = sessions.get(code);
    if (!session) return;
    

// Si on a posé toutes les questions, la partie est finie
    if (session.currentQuestionIndex >= session.questions.length) {

// On construit l'objet des scores finaux
      const finalScores = {};
      for (let [id, player] of session.players) {
        finalScores[player.pseudo] = player.score;
      }

// On envoie le score final à tous les joueurs
      io.to(code).emit('gameOver', { finalScores });
      // On supprime la session
      sessions.delete(code);
      return;
    }
    
    // On récupère la question actuelle
    const question = session.questions[session.currentQuestionIndex];
    // On note l'heure à laquelle la question est posée pour calculer le score
    session.currentQuestionStart = Date.now();

    // On vide la liste des joueurs qui ont répondu pour cette question
    session.answers.clear();
    
    // On envoie la question à tous les joueurs
    io.to(code).emit('newQuestion', {
      question: question.question,
      reponses: [question.reponse1, question.reponse2, question.reponse3, question.reponse4],
      timeLimit: 10,
      questionNumber: session.currentQuestionIndex + 1,
      totalQuestions: session.nbQuestions
    });
    

// On programme la révélation de la réponse dans 10 secondes
    session.questionTimer = setTimeout(() => {
      revealAnswer(code);
    }, 10000); // 10000 millisecondes = 10 secondes
  }
  
  function revealAnswer(code) {
    const session = sessions.get(code);
    if (!session) return;
    
// On récupère la question en cours
    const currentQ = session.questions[session.currentQuestionIndex];
// On envoie la bonne réponse à tous les joueurs
    io.to(code).emit('showAnswer', {
      correctAnswer: currentQ.bonne_reponse,
      correctText: currentQ[`reponse${currentQ.bonne_reponse}`]
    });
    
// On attend 3 secondes pour que les joueurs voient la réponse
    setTimeout(() => {

// On passe à la question suivante
      session.currentQuestionIndex++;
// On envoie la prochaine question
      sendNextQuestion(code);
    }, 3000);
  }
  
  socket.on('submitAnswer', ({ code, answerIndex }) => {

  // On récupère la session
    const session = sessions.get(code);
  // Si la session n'existe pas ou que la partie n'a pas commencé, on ignore
    if (!session || !session.started) return;
    

  // On récupère le joueur qui a répondu
    const player = session.players.get(socket.id);
    if (!player) return;
    
  // Si le joueur a déjà répondu à cette question, on ignore
    if (session.answers.has(socket.id)) return;
  
  // On récupère la question en cours
    const currentQ = session.questions[session.currentQuestionIndex];
    // On vérifie si la réponse est correcte
    const isCorrect = (answerIndex === currentQ.bonne_reponse);
    
    if (!isCorrect) {
      session.answers.add(socket.id);
      return;
    }
  
    // Calcul du temps écoulé depuis que la question a été posée
    const elapsed = (Date.now() - session.currentQuestionStart) / 1000;
    // Calcul des points selon la rapidité
    let points = 0;
    if (elapsed <= 5) points = 10;
    else if (elapsed <= 10) points = 5;
    else points = 2;
    
  // On ajoute les points au score du joueur
    player.score += points;
  // On marque que ce joueur a répondu
    session.answers.add(socket.id);
    
  // On construit l'objet des scores pour tout le monde
    const scores = {};
    for (let [id, p] of session.players) {
      scores[p.pseudo] = p.score;
    }

    // On envoie le classement mis à jour à tous les joueurs
    io.to(code).emit('scoresUpdate', scores);
  });
  

// QUAND UN CLIENT SE DÉCONNECTE
  socket.on('disconnect', () => {
    console.log('🔴 Client déconnecté:', socket.id);

  // On parcourt toutes les sessions pour voir si ce joueur était dans une partie
    for (let [code, session] of sessions) {
      if (session.players.has(socket.id)) {
        // On retire le joueur de la partie
        session.players.delete(socket.id);


  // Si la partie n'a pas encore commencé, on met à jour la liste des joueurs
        if (!session.started) {
          const playersList = Array.from(session.players.values()).map(p => p.pseudo);
          io.to(code).emit('playersUpdate', playersList);
        }
      }
    }
  });
});

// On choisit le port 3000
const PORT = 3000;
// On lance le serveur sur ce port
server.listen(PORT, () => {
// Quand le serveur est prêt, on affiche ce message dans la console
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
});