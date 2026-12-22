/**
 * Configuración editable de la experiencia navideña.
 * Textos, música y mensajes se pueden cambiar aquí fácilmente.
 */
window.GIFT_CONFIG = {
  // Tiempo antes de pasar automáticamente del árbol 3D al regalo verde (puedes tocar antes para avanzar)
  treeAutoAdvanceMs: 11000,

  // Escena 2: Envoltorio verde
  unwrapTag: "Para Patricia ♡",
  unwrapPrompt: "Jala el lazo para abrir",

  // Escena 3: Menú principal
  pickGiftTitle: "Elige un regalo",
  giftLabels: {
    snowglobe: "Mundo nevado",
    wishjar: "Frasco de deseos",
    letter: "Carta para ti"
  },

  // Escena 4A: Bola de nieve y reproductor
  snowGlobePlaque: "Feliz Navidad",
  snowGlobeBubbles: [
    { position: "top-left", text: "Eres mi tipo favorito de magia." },
    { position: "bottom-left", text: "Haces que mis inviernos sean más cálidos." },
    { position: "top-right", text: "Todo lo que quiero para Navidad eres tú." },
    { position: "bottom-right", text: "Un pequeño mundo, solo tú y yo." }
  ],
  playlistTitle: "NAVIDAD CONTIGO 2026",
  playlistSubtitle: "Mix Especial",
  tracks: [
    {
      title: "Snowman",
      artist: "Sia",
      duration: "0:30",
      src: "assets/music.mp3",
      melodyId: "snowman"
    },
    {
      title: "Until I Found You",
      artist: "Stephen Sanchez",
      duration: "0:32",
      src: "assets/music2.mp3",
      melodyId: "wonderful"
    },
    {
      title: "Mujer Amante",
      artist: "Rata Blanca",
      duration: "0:28",
      src: "assets/music3.mp3",
      melodyId: "fairytale"
    }
  ],

  // Escena 4B: Frasco de los Deseos / Mensajes Diarios
  wishJarTitle: "Frasco de los Deseos",
  wishJarSubtitle: "Toca el frasco para sacar un mensaje ✨",
  wishJarTag: "Para ti ♡",
  wishMessages: [
    "Aunque estemos lejos, tus mensajes siempre logran alegrarme el día entero.",
    "Mis partidas favoritas nunca son por el juego… sino por pasar ese rato contigo.",
    "Eres más especial y rara de encontrar que un bloque de diamante a la primera. 💎",
    "No importa la distancia cuando hablar contigo se siente tan cerca.",
    "Gracias por todas esas horas entre risas, chats y partidas que hacen que el tiempo vuele.",
    "Eres mi dupla favorita para jugar y la persona con la que más disfruto hablar.",
    "Si el mundo fuera de bloques, construiría mi lugar favorito justo al lado del tuyo. ♡",
    "Me encanta cómo logras hacer especial hasta una charla cualquiera por mensaje.",
    "Si pudiera pedir un deseo navideño, sería seguir compartiendo mil partidas y pláticas contigo.",
    "Te quiero mucho más de lo que te imaginas… y me alegra muchísimo haberte conocido. ¡Feliz Navidad! ♡"
  ],

  // Escena 4C: Carta de Navidad
  letterLines: [
    "Feliz Navidad, para ti, Patricia. ♡",
    "Aunque estemos a distancia, entre mensajes,",
    "risas y partidas juntos, tenerte en mis",
    "días es mi parte favorita; siempre espero",
    "con ansias un mensaje tuyo.",
    "Haces que la distancia parezca pequeña",
    "y que cada rato contigo se vuelva especial.",
    "Espero que sigamos compartiendo muchos más",
    "días y noches de pláticas largas, juegos",
    "y risas sin fin.",
    "Gracias por ser tan bonita compañía desde",
    "lejos, te quiero mucho y te deseo unas",
    "felices fiestas. ♡"
  ],
  letterSignature: "Con todo mi cariño ♡"
};
