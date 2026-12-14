# Studio Exécutif

Outil web de création de supports exécutifs : visuel de synthèse, présentation 16:9, plaquette A4 et carrousel LinkedIn, à partir de notes brutes.

## Fonctionnalités

1. Neuf schémas vectoriels (flux, piliers, matrice, entonnoir, cascade, feuille de route, cycle, pyramide, hub), trois directions artistiques et six palettes.
2. Édition en direct, annulation, glisser-déposer, contrôle qualité de lisibilité.
3. Exports : PowerPoint éditable, PDF, plaquette A4, carrousel LinkedIn PDF, PNG, SVG, Markdown, projet JSON, avec un centre d'export multi-formats.
4. Assistant Gemini (structuration des notes, plan de visuels) et studio images OpenAI GPT Image et Gemini, avec bascule automatique et secours gratuit Pollinations.
5. Bibliothèque : structures réutilisables, 34 fonds génératifs aux couleurs de la palette, photos libres Openverse, idées de scènes IA.
6. Studio créatif (bouton en haut de l'écran) : éditeur libre sur la page (texte, formes, images, calques, pages multiples), 8 univers visuels et 8 mises en scène, storyboard, mode présentation, dictée vocale, exports PNG, SVG, PDF et PowerPoint. « Reprendre mon contenu » y importe le titre et les messages du document ; « Vers mes images » renvoie la page créée dans vos images, utilisable dans tous les formats.
7. Directeur artistique IA (dans le studio créatif) : proposition de mise en scène, illustration, critique de la page et retouches ciblées, chaque appel étant confirmé.

## Édition sur la page

Dans le studio créatif, double-cliquez sur un texte pour le modifier ; Échap annule, Ctrl+Entrée valide. Aucune signature n'est ajoutée aux créations.

## Installation

Application web installable (PWA) : ouvrez le site dans Chrome ou Edge et cliquez sur « Installer l'app », ou sur iPhone : Partager puis « Sur l'écran d'accueil ». Elle s'ouvre ensuite sans réseau ; seules les fonctions IA et la recherche de photos nécessitent une connexion.

## Confidentialité

Les clés API (OpenAI, Gemini) sont saisies par chaque utilisateur et restent dans son navigateur. Elles ne figurent ni dans ce dépôt, ni dans les sauvegardes, ni dans les exports. Le contenu et les images restent stockés localement (localStorage et IndexedDB).

## Gemini

Saisissez votre clé Google AI Studio une fois : elle sert à l'assistant et au studio créatif, sur ordinateur comme sur téléphone. Modèles par défaut, avec bascule automatique : texte gemini-3.5-flash, image gemini-3.1-flash-image.

Option poste local : `studio-server.mjs` (Node.js 22+) garde la clé côté serveur. Lancez `GEMINI_API_KEY=... node studio-server.mjs`, puis ouvrez http://127.0.0.1:8787/. Il n'est utilisé que si aucune clé n'est saisie dans le navigateur, et ne doit pas être publié sur Internet.

## Limites

Pas de synchronisation entre appareils : passez par l'export JSON. Dans le PowerPoint du studio créatif, textes et formes simples restent éditables ; dégradés et images y sont des images. La dictée vocale dépend du navigateur (Chrome, Edge).

## Licences des composants

PptxGenJS (MIT), html2canvas (MIT), jsPDF (MIT), Tailwind CSS compilé (MIT), polices Inter et Playfair Display (SIL Open Font License).
