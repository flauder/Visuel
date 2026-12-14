# Studio V2 — prototype éditable

Ouvrir studio.html depuis un serveur statique (par exemple python -m http.server 8000, puis http://localhost:8000/studio.html). Le fichier index.html de la V1 reste inchangé.

## Disponible
- Éditeur SVG, sélection, déplacement, redimensionnement, rotation numérique, calques, verrouillage, visibilité, historique.
- 3 compositions déterministes à partir d'un brief et 5 palettes, 4 formats, pages multiples.
- Import d'images raster et JSON validé, sauvegarde multiprojets locale, exports SVG/PNG/JSON et impression PDF.
- Contrôle géométrique de débordements et commandes locales simples.

## IA optionnelle
Le bouton IA requiert un serveur HTTPS fourni par l'utilisateur, acceptant POST JSON {brief,width,height}, et renvoyant {concepts:[{w,h,bg,objects:[...]}]}. Les types de calques sont text,rect,ellipse,line,image. Propriétés communes x,y,w,h,fill (#RRGGBB),opacity,rotation; texte: text,size,font,weight,align; image: src (data URL PNG/JPEG/WebP). Le serveur doit autoriser CORS pour l'origine du studio et gérer authentification, quotas, clés API et validation. Aucun serveur ni fournisseur IA V2 n'est déployé. Les trois compositions locales ne sont pas de l'IA.

## Limites
Stockage IndexedDB pour projets et images; historique par snapshots sans données image incorporées; migration des anciens projets localStorage sans effacement de la source; pas de synchronisation cloud, édition collaborative, export PPTX natif V2, génération d'images intégrée, ni critique visuelle multimodale. Ces fonctions nécessitent une phase suivante. La V1 reste accessible. Tests navigateur et exports à effectuer avant fusion. Les images non référencées ne sont pas encore purgées automatiquement. Les polices Inter sont intégrées aux SVG exportés; les PNG utilisent désormais un rendu Canvas direct après chargement des polices. La fidélité visuelle doit être vérifiée dans un navigateur. Double-clic sur un texte pour édition directe, Échap pour annuler et Ctrl+Entrée pour valider.

## Dictée vocale
Le bouton Dicter du brief utilise SpeechRecognition / webkitSpeechRecognition en français. Prévisualisation en direct, Terminer pour ajouter le texte, Annuler pour conserver le brief intact. Aucune génération ni modification de composition automatique. Compatible uniquement avec les navigateurs qui proposent cette API (notamment certaines versions de Chrome et Edge); HTTPS ou localhost et autorisation microphone requis. Le navigateur peut transmettre l'audio à son service de reconnaissance; Studio ne stocke pas l'audio et n'envoie pas de requête audio à Gemini ou OpenAI. La dictée peut nécessiter une connexion, même si le reste de l'application fonctionne hors ligne. Tests navigateur réels encore nécessaires.

## Studio 2.1 — Director's Room
- 8 univers artistiques, 8 compositions éditables, 6 formats, 384 combinaisons possibles; galerie de trois alternatives, storyboard multipage et harmonisation des couleurs.
- Dégradés linéaires/radiaux, cadrage contain/cover, épaisseur des traits, éléments décoratifs vectoriels, centrage et mode présentation.
- PowerPoint : textes et formes simples éditables; dégradés, images, lignes et formes complexes exportés comme images individuelles; dimensions uniformisées sur la première page avec marges pour ratios différents. PDF multipage : rendu raster haute définition. Fidélité des exports à tester dans PowerPoint/lecteur PDF.
- Double-clic : correction par recherche de l'objet sous le curseur. À retester avec une souris réelle.
- Les compositions locales sont déterministes, pas de l'IA. Les modules graphiques et la dictée sont mis en cache; le service de reconnaissance et les appels IA peuvent nécessiter Internet.
- Les fonds procéduraux ne sont pas des images générées par IA. Les images Gemini exigent le serveur ci-dessous.
### Serveur IA local (Node.js 22+)
Le serveur est conçu uniquement pour une personne sur sa machine, écoute sur 127.0.0.1:8787 et ne doit pas être publié tel quel. Les clés restent dans l'environnement du serveur. L'API est à même origine. Aucun appel ni génération en arrière-plan.
Windows PowerShell :
```powershell
$env:GEMINI_API_KEY = "VOTRE_CLE_API"
$env:GEMINI_TEXT_MODEL = "IDENTIFIANT_MODELE_TEXTE_COMPATIBLE_JSON"
$env:GEMINI_IMAGE_MODEL = "IDENTIFIANT_MODELE_IMAGE_COMPATIBLE"
$env:STUDIO_MAX_CALLS = "20"
node studio-server.mjs
```
Ouvrir http://127.0.0.1:8787/studio.html. Les identifiants doivent être disponibles dans votre compte API Google; l'abonnement Gemini grand public ne garantit pas de crédits API. Documentation : https://ai.google.dev/api/generate-content ; https://ai.google.dev/gemini-api/docs/structured-output ; https://ai.google.dev/gemini-api/docs/image-generation.
Les fonctions IA proposent un brief, une illustration, une critique visuelle et des retouches ciblées. Chaque appel exige confirmation. Les retouches sont validées par liste de propriétés autorisées et refusées si la page a changé. Pas de clé dans le navigateur, pas de bascule automatique vers un autre fournisseur. Limite d'appels par session serveur (non persistante, pas un plafond financier), une requête à la fois. Aucun test avec une vraie clé n'a été exécuté.
### Contrôles effectués
Syntaxe JS des modules classiques, cohérence des identifiants HTML, 384 compositions générées avec doubles de test et vérifications structurelles (coordonnées finies, dimensions positives, textes de test préservés). Ce ne sont pas des captures ni des tests de rendu dans un navigateur. À faire avant fusion : souris/double-clic, dictée, persistance, hors ligne, gradients/cadrage, exports PNG/PDF/PPTX, appels Gemini réels, accessibilité et tests visuels. L'index.html V1 reste inchangé.
