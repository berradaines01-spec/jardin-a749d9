// ============================================================
//  TOUT CE QUI SE PERSONNALISE EST ICI
//  (les photos et leurs légendes sont dans story.js, généré automatiquement)
// ============================================================
window.CONFIG = {
  // --- Accès (écran de mot de passe). Laisse "" pour le désactiver. ---
  password: "20112017",               // la date où tout a commencé : 20/11/2017
  passwordHint: "Le jour où tout a commencé (jj/mm/aaaa)",

  // --- Écran d'accueil ---
  title: "Joyeux anniversaire mon doudou !",
  subtitle: "Un jardin, tous nos souvenirs, et quelqu'un qui t'attend au bout du chemin…",

  // --- Gâteau : nombre de bougies à souffler (mets son âge si tu veux, 1 à 9) ---
  cakeCandles: 5,

  // --- Vos petits noms ---
  names: {
    him: "Mon doudou",
    her: "Mon chocolat chaud",
    chips: "ma chip champignon à la crème fraîche",
    narrator: "Le narrateur",
  },

  // --- Dialogue d'introduction (touche pour avancer) ---
  intro: [
    "Bienvenue, Karim. Voici l'histoire d'un garçon et d'une fille, voisins devenus amoureux… et de tous les chemins qu'ils ont parcourus ensemble.",
    "Suis le chemin du jardin : chaque panneau cache un souvenir. Et ramasse au passage les chips champignon à la crème fraîche de ton chocolat chaud 🍟 (une est cachée dans chaque chapitre).",
  ],


  // --- Apparence des personnages ---
  // hairStyle : "short" | "curly" | "long" | "bun" | "buzz"
  him: {
    skin: "#d6a27a",
    hair: "#2b1b14",
    hairStyle: "short",
    shirt: "#3f8f5a",      // son t-shirt vert préféré
    pants: "#34425f",
    beard: false,
    glasses: false,         // Karim ne porte pas de lunettes
  },
  her: {
    skin: "#e6b994",
    hair: "#33201a",
    hairStyle: "long",
    shirt: "#8e2f45",      // haut bordeaux
    pants: "#3a3f5c",
    dress: false,
    blush: true,
    beard: false,
    glasses: true,
  },

  // --- Secret : débloqué si toutes les chips sont trouvées ---
  secret: {
    title: "Toutes mes chips, bravo mon doudou !",
    text: "Je promets de toujours faire mon mieux pour venir te voir là où tu es.",
  },

  // --- La chanson (jouée dès le début, en boucle ; elle baisse pendant « Joyeux anniversaire » puis remonte au câlin) ---
  // Mets le fichier audio dans le dossier audio/ sous le nom chanson.mp3 : il se lancera tout seul.
  // Sans fichier, le bouton ouvre la chanson sur YouTube.
  song: {
    file: "audio/chanson.mp3",
    title: "On ne vit pas sans se dire adieu",
    artist: "Mireille Mathieu",
    link: "https://www.youtube.com/results?search_query=Mireille+Mathieu+On+ne+vit+pas+sans+se+dire+adieu",
  },


  // --- Message final (après le câlin) : À TOI D'ÉCRIRE ---
  finale: {
    title: "Joyeux anniversaire mon doudou ❤️",
    text:
      "Mon doudou, je te souhaite une nouvelle année remplie de bonheur, de santé et de réussite, inchaallah.\n" +
      "Je t'aime à l'infini des grandeurs.\n" +
      "Je suis très fière de toi, tu es le meilleur et je crois en toi.\n" +
      "Tu es l'amour de ma vie.",
    signature: "— Ton chocolat chaud",
  },

};
