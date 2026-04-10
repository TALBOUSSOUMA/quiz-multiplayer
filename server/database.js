// sqlite3 est une librairie pour utiliser des bases de données SQLite
const sqlite3 = require('sqlite3').verbose();

// On importe le module "path" qui sert à manipuler les chemins de fichiers
const path = require('path');


// On construit le chemin vers le fichier de la base de données
// __dirname = le dossier où se trouve ce fichier (dossier "server")
// On remonte d'un niveau (..) pour aller dans le dossier "database"
// Puis on va dans le fichier "questions.db"
const dbPath = path.join(__dirname, '../database/questions.db');

// On crée la connexion à la base de données
// Si le fichier n'existe pas, SQLite le crée automatiquement
const db = new sqlite3.Database(dbPath);

// db.serialize() permet d'exécuter plusieurs requêtes SQL les unes après les autres
// C'est utile pour créer la table avant d'insérer des données
db.serialize(() => {

// On crée la table "questions" si elle n'existe pas déjà
// CREATE TABLE IF NOT EXISTS = crée la table seulement si elle n'existe pas
  db.run(`
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      reponse1 TEXT NOT NULL,
      reponse2 TEXT NOT NULL,
      reponse3 TEXT NOT NULL,
      reponse4 TEXT NOT NULL,
      bonne_reponse INTEGER NOT NULL
    )
  `);


// On compte combien de questions il y a dans la table
// SELECT COUNT(*) compte le nombre de lignes
// row.count contient le résultat
  db.get("SELECT COUNT(*) as count FROM questions", (err, row) => {
    if (err) return;
    if (row.count === 0) {

// db.prepare() prépare une requête d'insertion. Les points d'interrogation (?) sont des emplacements. 
// Ils seront remplacés par les valeurs plus tard
      const insert = db.prepare(`
        INSERT INTO questions (question, reponse1, reponse2, reponse3, reponse4, bonne_reponse)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
// Chaque tableau contient : [question, reponse1, reponse2, reponse3, reponse4, bonne_reponse]
      const questionsSample = [
        ["Quelle est la capitale de la France ?", "Berlin", "Madrid", "Paris", "Lisbonne", 3],
        ["Quel est le plus grand océan ?", "Atlantique", "Indien", "Arctique", "Pacifique", 4],
        ["Qui a peint La Joconde ?", "Van Gogh", "Picasso", "Léonard de Vinci", "Monet", 3],
        ["Combien de joueurs y a-t-il dans une équipe de football ?", "10", "11", "12", "9", 2],
        ["Quelle année a eu lieu la Révolution française ?", "1776", "1789", "1792", "1804", 2],
        ["Quel est le plus long fleuve du monde ?", "Amazone", "Nil", "Yangtsé", "Mississippi", 2],
        ["Quel est le symbole chimique de l'or ?", "Ag", "Fe", "Au", "Pb", 3],
        ["Dans quel pays se trouve la tour de Pise ?", "France", "Espagne", "Italie", "Grèce", 3],
        ["Quel est le plus petit pays du monde ?", "Monaco", "Saint-Marin", "Vatican", "Malte", 3],
        ["Quelle planète est surnommée la planète rouge ?", "Jupiter", "Mars", "Vénus", "Saturne", 2]
      ];


// On parcourt chaque question du tableau avec forEach
// Pour chaque question (q), on l'insère dans la base de données

      questionsSample.forEach(q => insert.run(q));

// insert.finalize() termine la préparation de la requête
      insert.finalize();

      // On affiche un message dans la console pour dire que tout s'est bien passé
      console.log("✅ Questions par défaut insérées");
    }
  });
});


// On exporte la connexion db pour pouvoir l'utiliser dans server.js
// Comme ça, server.js pourra faire des requêtes dans la base de données
module.exports = db;