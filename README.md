# 🎮 Quiz Multiplayer

> Jeu de questions-réponses multijoueur en temps réel

## 👥 Membres du binôme
- **TALBOUSSOUMA Benedicte**

## ✨ Fonctionnalités

| Fonctionnalité | Description |
|----------------|-------------|
| 🎯 Création de partie | Code unique généré automatiquement |
| 🔗 Rejoindre une partie | Avec un code et un pseudo |
| 📚 Questions | Tirées aléatoirement depuis une base SQLite |
| ⏱️ Chronomètre | 10 secondes pour répondre |
| 🏆 Score | 10/5/2 points selon la rapidité |
| 📊 Classement | Mis à jour en temps réel |

## 🛠️ Technologies utilisées

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

## 🚀 Installation

```bash
npm install
npm start
```

## 🎮 Jouer

Ouvrir http://localhost:3000 dans deux onglets ou plus

## 📁 Structure du projet

```
quiz-multiplayer/
├── server/
│   ├── server.js      # Serveur Socket.io
│   └── database.js    # Base de données SQLite
├── client/
│   ├── index.html     # Interface
│   ├── style.css      # Styles
│   └── script.js      # Logique client
├── database/
│   └── questions.db   # Base de données
└── package.json

```

## 📊 Système de score

| Temps de réponse | Points |
|-----------------|--------|
| ⚡ 0 - 5 secondes | 10 points |
| 🏃 5 - 10 secondes | 5 points |
| 🐢 Après 10 secondes | 2 points |
| ❌ Mauvaise réponse | 0 point |
