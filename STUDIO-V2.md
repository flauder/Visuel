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
