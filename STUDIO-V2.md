# Studio V2 — prototype éditable

Ouvrir studio.html depuis un serveur statique (par exemple python -m http.server 8000, puis http://localhost:8000/studio.html). Le fichier index.html de la V1 reste inchangé.

## Disponible
- Éditeur SVG, sélection, déplacement, redimensionnement, rotation numérique, calques, verrouillage, visibilité, historique.
- 3 compositions déterministes à partir d'un brief et 5 palettes, 4 formats, pages multiples.
- Import d'images raster et JSON validé, sauvegarde multiprojets locale, exports SVG/PNG/JSON et impression PDF.
- Contrôle géométrique de débordements et commandes locales simples.

## IA (Gemini)
Deux modes, au choix, dans Direction artistique > Directeur artistique IA :
1. Mode direct, recommandé sur GitHub Pages et sur téléphone : saisissez votre clé Google AI Studio. Elle reste dans ce navigateur (même clé que le Studio V1), n'est jamais exportée ni versionnée. Modèles par défaut avec bascule automatique : texte gemini-3.5-flash, gemini-3.6-flash, gemini-3.1-flash-lite ; image gemini-3.1-flash-image, gemini-3-pro-image, gemini-2.5-flash-image.
2. Serveur local (studio-server.mjs) : la clé reste côté serveur, utile sur un poste partagé. Utilisé uniquement si aucune clé n'est saisie dans le navigateur.
Fonctions : proposition de brief, illustration, critique visuelle de la page, retouches ciblées validées avant application. Chaque appel est confirmé. L'ancien champ « URL du serveur IA » a été retiré.
## Limites
Stockage IndexedDB pour projets et images, historique sans données image incorporées, migration des anciens projets localStorage. Pas de synchronisation entre appareils ni d'édition collaborative : utilisez l'export JSON pour passer d'un appareil à l'autre. Les images non référencées ne sont pas encore purgées automatiquement. Les exports PowerPoint gardent les textes et formes simples éditables ; dégradés, images et formes complexes y sont des images. Le PDF multipage est un rendu raster haute définition. Les compositions locales et les fonds procéduraux ne sont pas de l'IA. Édition du texte sur la page : double-clic (ou deux appuis rapides), Échap pour annuler, Ctrl+Entrée pour valider. Aucune signature « Studio » n'est ajoutée aux créations.
## Dictée vocale
Le bouton Dicter du brief utilise SpeechRecognition / webkitSpeechRecognition en français. Prévisualisation en direct, Terminer pour ajouter le texte, Annuler pour conserver le brief intact. Aucune génération ni modification de composition automatique. Compatible uniquement avec les navigateurs qui proposent cette API (notamment certaines versions de Chrome et Edge); HTTPS ou localhost et autorisation microphone requis. Le navigateur peut transmettre l'audio à son service de reconnaissance; Studio ne stocke pas l'audio et n'envoie pas de requête audio à Gemini ou OpenAI. La dictée peut nécessiter une connexion, même si le reste de l'application fonctionne hors ligne. Tests navigateur réels encore nécessaires.

## Studio 2.1 — Director's Room
- 8 univers artistiques, 8 compositions éditables, 6 formats, 384 combinaisons possibles; galerie de trois alternatives, storyboard multipage et harmonisation des couleurs.
- Dégradés linéaires/radiaux, cadrage contain/cover, épaisseur des traits, éléments décoratifs vectoriels, centrage et mode présentation.
- PowerPoint : textes et formes simples éditables; dégradés, images, lignes et formes complexes exportés comme images individuelles; dimensions uniformisées sur la première page avec marges pour ratios différents. PDF multipage : rendu raster haute définition. Fidélité des exports à tester dans PowerPoint/lecteur PDF.
- Double-clic : détecté dès l'appui (deux appuis rapides sur un même texte), car le rendu au premier appui empêchait le navigateur d'émettre l'événement. Testé avec une souris réelle.
- Les compositions locales sont déterministes, pas de l'IA. Les modules graphiques et la dictée sont mis en cache; le service de reconnaissance et les appels IA peuvent nécessiter Internet.
- Les fonds procéduraux ne sont pas des images générées par IA. Les images Gemini exigent le serveur ci-dessous.
### Serveur IA local (Node.js 22+)
Le serveur est conçu uniquement pour une personne sur sa machine, écoute sur 127.0.0.1:8787 et ne doit pas être publié tel quel. Les clés restent dans l'environnement du serveur. L'API est à même origine. Aucun appel ni génération en arrière-plan.
Windows PowerShell :
```powershell
$env:GEMINI_API_KEY = "VOTRE_CLE_API"
$env:GEMINI_TEXT_MODEL = "gemini-3.5-flash"   # optionnel, valeur par défaut
$env:GEMINI_IMAGE_MODEL = "gemini-3.1-flash-image"   # optionnel, valeur par défaut
$env:STUDIO_MAX_CALLS = "20"
node studio-server.mjs
```
Ouvrir http://127.0.0.1:8787/studio.html. Les identifiants doivent être disponibles dans votre compte API Google; l'abonnement Gemini grand public ne garantit pas de crédits API. Documentation : https://ai.google.dev/api/generate-content ; https://ai.google.dev/gemini-api/docs/structured-output ; https://ai.google.dev/gemini-api/docs/image-generation.
Les fonctions IA proposent un brief, une illustration, une critique visuelle et des retouches ciblées. Chaque appel exige confirmation. Les retouches sont validées par liste de propriétés autorisées et refusées si la page a changé. En mode serveur, pas de clé dans le navigateur. Limite d'appels par session serveur (non persistante, pas un plafond financier), une requête à la fois. Aucun test avec une vraie clé n'a été exécuté.
### Contrôles effectués
Syntaxe JS des modules classiques, cohérence des identifiants HTML, 384 compositions générées avec doubles de test et vérifications structurelles (coordonnées finies, dimensions positives, textes de test préservés). Ce ne sont pas des captures ni des tests de rendu dans un navigateur. À faire avant fusion : souris/double-clic, dictée, persistance, hors ligne, gradients/cadrage, exports PNG/PDF/PPTX, appels Gemini réels, accessibilité et tests visuels. L'index.html V1 reste inchangé.

## Studio Express — branche studio-express
L'ouverture de studio.html privilégie le mode Express : brief écrit ou dicté, choix du format et de l'ambiance, 3 propositions éditables en quelques clics. Un brief de plus de trois blocs est réparti sur plusieurs pages sans troncature silencieuse. Les propositions ouvrent un nouveau projet après sauvegarde IndexedDB du projet courant. Le texte dicté est structuré par règles locales, sans compréhension sémantique IA. Les anciennes commandes Gemini sont retirées de cette interface et le script studio-ai.js n'est plus chargé ; une politique CSP interdit les connexions script vers des origines externes. Le code IA et le serveur sont conservés dans le dépôt historique mais non utilisés par le parcours Express. L'ancienne V1 reste séparée et peut utiliser ses propres API si l'utilisateur les configure. La reconnaissance vocale du navigateur peut utiliser Internet. Le prompt image est préparé localement, copiable vers un outil IA existant, puis l'image est importée manuellement. Aucun coût API dans la V2 Express. Aucune promesse de gratuité pour les outils externes ou la V1. Les exports sont conservés et un bouton PNG direct est ajouté. Tests navigateur à réaliser.