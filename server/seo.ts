/**
 * Server-side SEO meta injection for SPA routes.
 * Replaces default title/description in index.html before sending to crawlers.
 * Also injects visible HTML content so search engines see real text, not an empty div.
 */

import { BLOG_POSTS_FULL, getBlogPostBySlug, markdownToHtml, type BlogPostFull } from './blogContent.js';
import { GAMES_HOME_DESCRIPTION, GAMES_HOME_TITLE, IMPOSTOR_PLAY_DESCRIPTION, IMPOSTOR_PLAY_PATH, IMPOSTOR_PLAY_TITLE } from '../shared/impostor-page';

interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  type?: string;
  publishedTime?: string;
  author?: string;
  articleSchema?: string;
  /** HTML content to inject inside the body for crawlers */
  bodyHtml?: string;
  /** hreflang alternate links */
  hreflangTags?: string;
  /** Override crawler indexing for private, transient or duplicate routes. */
  robots?: string;
}

const BASE_URL = 'https://tikjogos.com.br';

// Theme SEO data — must match client/src/data/themes.ts
const THEME_SEO: Record<string, { title: string; description: string }> = {
  classico: {
    title: 'Jogo do Impostor Clássico Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Clássico! Palavras do dia a dia para partidas de dedução social. Grátis e online.',
  },
  natal: {
    title: 'Jogo do Impostor Natal Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Natal! Palavras natalinas para partidas de dedução social. Grátis e online.',
  },
  'clash-royale': {
    title: 'Jogo do Impostor Clash Royale Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Clash Royale! Tropas, feitiços e termos do jogo da Supercell. Grátis e online.',
  },
  animes: {
    title: 'Jogo do Impostor Animes Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Animes! Personagens e termos do mundo dos animes. Grátis e online.',
  },
  herois: {
    title: 'Jogo do Impostor Super Heróis Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Super Heróis! Heróis, vilões e poderes do universo dos quadrinhos. Grátis e online.',
  },
  'super-herois': {
    title: 'Jogo do Impostor Super Heróis Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Super Heróis! Heróis, vilões e poderes do universo dos quadrinhos. Grátis e online.',
  },
  'stranger-things': {
    title: 'Jogo do Impostor Stranger Things Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Stranger Things! Personagens e termos da série da Netflix. Grátis e online.',
  },
  futebol: {
    title: 'Jogo do Impostor Futebol Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Futebol! Termos, jogadores e táticas do esporte mais popular do mundo. Grátis e online.',
  },
  disney: {
    title: 'Jogo do Impostor Disney Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Disney! Personagens e filmes do universo Disney. Grátis e online.',
  },
  valorant: {
    title: 'Jogo do Impostor Valorant Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Valorant! Agentes, mapas e termos do FPS tático da Riot Games. Grátis e online.',
  },
  roblox: {
    title: 'Jogo do Impostor Roblox Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Roblox! Termos e referências da plataforma de jogos. Grátis e online.',
  },
  supernatural: {
    title: 'Jogo do Impostor Supernatural Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Supernatural! Personagens e termos da série de caçadores. Grátis e online.',
  },
  'dragon-ball': {
    title: 'Jogo do Impostor Dragon Ball Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Dragon Ball! Personagens, golpes e transformações do anime. Grátis e online.',
  },
  naruto: {
    title: 'Jogo do Impostor Naruto Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Naruto! Ninjas, jutsus e termos do universo Naruto. Grátis e online.',
  },
  'bandas-de-rock': {
    title: 'Jogo do Impostor Bandas de Rock Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Bandas de Rock! Bandas lendárias e termos do rock. Grátis e online.',
  },
  minecraft: {
    title: 'Jogo do Impostor Minecraft Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Minecraft! Blocos, mobs e termos do jogo sandbox. Grátis e online.',
  },
  gta: {
    title: 'Jogo do Impostor GTA Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema GTA! Personagens e termos da franquia Grand Theft Auto. Grátis e online.',
  },
  fnaf: {
    title: 'Jogo do Impostor FNAF Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema FNAF! Animatrônicos e termos de Five Nights at Freddy\'s. Grátis e online.',
  },
  fortnite: {
    title: 'Jogo do Impostor Fortnite Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Fortnite! Battle Royale, skins e termos do jogo da Epic Games. Grátis e online.',
  },
  'free-fire': {
    title: 'Jogo do Impostor Free Fire Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Free Fire! Termos do Battle Royale da Garena. Grátis e online.',
  },
  'brawl-stars': {
    title: 'Jogo do Impostor Brawl Stars Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Brawl Stars! Brawlers, modos e termos do jogo da Supercell. Grátis e online.',
  },
  pokemon: {
    title: 'Jogo do Impostor Pokémon Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Pokémon! Treinadores, pokémons e termos do universo Pokémon. Grátis e online.',
  },
  'god-of-war': {
    title: 'Jogo do Impostor God of War Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema God of War! Kratos, mitologia e termos da saga épica. Grátis e online.',
  },
  kpop: {
    title: 'Jogo do Impostor K-POP Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema K-POP! Grupos como BTS, BLACKPINK, TWICE e mais. Grátis e online.',
  },
  bts: {
    title: 'Jogo do Impostor BTS Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema BTS! Membros, músicas e termos do grupo de K-POP. Grátis e online.',
  },
  'harry-potter': {
    title: 'Jogo do Impostor Harry Potter Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Harry Potter! Personagens, feitiços e locais do mundo bruxo. Grátis e online.',
  },
  'star-wars': {
    title: 'Jogo do Impostor Star Wars Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Star Wars! Jedis, Siths e termos da galáxia. Grátis e online.',
  },
  'the-walking-dead': {
    title: 'Jogo do Impostor The Walking Dead Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema The Walking Dead! Personagens e termos do apocalipse zumbi. Grátis e online.',
  },
  'la-casa-de-papel': {
    title: 'Jogo do Impostor La Casa de Papel Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema La Casa de Papel! Personagens e termos da série de assaltos. Grátis e online.',
  },
  'the-boys': {
    title: 'Jogo do Impostor The Boys Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema The Boys! Supes, Vought e termos da série de anti-heróis. Grátis e online.',
  },
  'game-of-thrones': {
    title: 'Jogo do Impostor Game of Thrones Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Game of Thrones! Casas, personagens e termos de Westeros. Grátis e online.',
  },
  'round-6': {
    title: 'Jogo do Impostor Round 6 Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Round 6 (Squid Game)! Jogos, personagens e termos da série coreana. Grátis e online.',
  },
  'one-piece': {
    title: 'Jogo do Impostor One Piece Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema One Piece! Piratas, Akuma no Mi e termos do Grand Line. Grátis e online.',
  },
  'attack-on-titan': {
    title: 'Jogo do Impostor Attack on Titan Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Attack on Titan! Titãs e termos de Shingeki no Kyojin. Grátis e online.',
  },
  'jujutsu-kaisen': {
    title: 'Jogo do Impostor Jujutsu Kaisen Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Jujutsu Kaisen! Feiticeiros, maldições e termos do anime. Grátis e online.',
  },
  'demon-slayer': {
    title: 'Jogo do Impostor Demon Slayer Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Demon Slayer! Caçadores e respirações de Kimetsu no Yaiba. Grátis e online.',
  },
  'my-hero-academia': {
    title: 'Jogo do Impostor My Hero Academia Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema My Hero Academia! Heróis, vilões e Quirks de Boku no Hero. Grátis e online.',
  },
  'tokyo-ghoul': {
    title: 'Jogo do Impostor Tokyo Ghoul Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Tokyo Ghoul! Ghouls, investigadores e termos do anime. Grátis e online.',
  },
  'chainsaw-man': {
    title: 'Jogo do Impostor Chainsaw Man Online – Tema Oficial | TikJogos',
    description: 'Jogue o jogo do Impostor com o tema Chainsaw Man! Demônios, caçadores e termos do anime. Grátis e online.',
  },
};

// Static page SEO data
const PAGE_SEO: Record<string, { title: string; description: string }> = {
  '/jogos-do-tiktok': {
    title: 'Jogos do TikTok para Jogar com Amigos Grátis | TikJogos',
    description: 'Jogue online os jogos do TikTok que viralizaram: Impostor, Stop, Bomba, Sincronia, Cronômetro e outros desafios grátis para amigos.',
  },
  '/como-jogar': {
    title: 'Como Jogar o Jogo do Impostor Online | TikJogos',
    description: 'Aprenda como jogar o Jogo do Impostor online. Regras, dicas e estratégias para jogar com amigos. Grátis e sem download.',
  },
  '/comojogar': {
    title: 'Como Jogar no TikJogos: Regras de Todos os Jogos | TikJogos',
    description: 'Veja como jogar todos os jogos do TikJogos: Impostor, Desenho, Bomba, Cronômetro, Sincronia, Rankify, Aproximação e Desafio da Palavra.',
  },
  '/bomba': {
    title: 'Jogo da Bomba Online Grátis para Amigos | TikJogos',
    description: 'Jogue Bomba online com amigos: responda ao tema, escolha uma letra e passe a vez antes que a bomba exploda.',
  },
  '/stop': {
    title: 'Stop Online Grátis para Jogar com Amigos | TikJogos',
    description: 'Jogue Stop online por categorias, sorteie uma letra, responda antes dos amigos e valide as palavras em grupo.',
  },
  '/rankmaster': {
    title: 'Rankify Online: Jogo de Ranking com Amigos | TikJogos',
    description: 'Jogue Rankify online grátis, organize itens na ordem certa e descubra quem chega mais perto do ranking verdadeiro.',
  },
  '/aproximacao': {
    title: 'Jogo da Aproximação Online Grátis | TikJogos',
    description: 'Dê palpites para perguntas numéricas, chegue mais perto da resposta e dispute corações com seus amigos.',
  },
  '/approximation': {
    title: 'Approximation Game Online Free | TikJogos',
    description: 'Submit numerical guesses, get closer to the correct answer and compete for hearts with your friends online.',
  },
  '/aproximacion': {
    title: 'Juego de Aproximación Online Gratis | TikJogos',
    description: 'Envía estimaciones numéricas, acércate a la respuesta correcta y compite por corazones con tus amigos.',
  },
  '/desafio-da-palavra': {
    title: 'Desafio da Palavra Online Grátis | TikJogos',
    description: 'Adicione letras, forme palavras possíveis e desafie os blefes dos adversários no Desafio da Palavra online.',
  },
  '/desenho-impostor': {
    title: 'Desenho do Impostor Online Grátis | TikJogos',
    description: 'Todos desenham a mesma palavra, menos o impostor. Compare os desenhos e descubra quem está fingindo.',
  },
  '/respostas-em-comum': {
    title: 'Sincronia: Jogo de Respostas em Comum | TikJogos',
    description: 'Responda pensando como seus amigos e ganhe pontos quando o grupo escrever respostas iguais.',
  },
  '/common-answers': {
    title: 'Sincronia: Common Answers Game Online | TikJogos',
    description: 'Think like your friends and score points whenever the group submits the same answer in this free online party game.',
  },
  '/respuestas-en-comun': {
    title: 'Sincronia: Juego de Respuestas en Común | TikJogos',
    description: 'Piensa como tus amigos y gana puntos cuando el grupo escribe la misma respuesta en este juego online gratuito.',
  },
  '/sincronia-br': {
    title: 'Sincronia Battle Royale Online | TikJogos',
    description: 'Jogue Sincronia Battle Royale online, compare respostas e sobreviva às rodadas com seus amigos.',
  },
  '/how-to-play': {
    title: 'How to Play on TikJogos: Rules for Every Game | TikJogos',
    description: 'Learn how to play every TikJogos game: Impostor, Drawing, Bomba, Timer, Sincronia, Rankify, Approximation and Word Challenge.',
  },
  '/como-jugar': {
    title: 'Cómo Jugar en TikJogos: Reglas de Todos los Juegos | TikJogos',
    description: 'Aprende a jugar todos los juegos de TikJogos: Impostor, Dibujo, Bomba, Cronómetro, Sincronia, Rankify, Aproximación y Desafío de la Palabra.',
  },
  '/como-jogar/jogo-do-impostor': {
    title: 'Como Jogar o Jogo do Impostor Online | TikJogos',
    description: 'Aprenda como jogar o Jogo do Impostor online. Regras, dicas e estratégias para jogar com amigos. Grátis e sem download.',
  },
  '/como-jogar/jogo-do-impostor-desenho': {
    title: 'Como Jogar Desenho do Impostor | TikJogos',
    description: 'Aprenda como jogar o Desenho do Impostor. Todos desenham a mesma palavra, menos o impostor! Regras, dicas e estratégias.',
  },
  '/como-jogar/sincronia': {
    title: 'Como Jogar Sincronia - Respostas em Comum | TikJogos',
    description: 'Aprenda como jogar Sincronia, o jogo onde você ganha pontos ao dar a mesma resposta que outros jogadores. Regras e estratégias.',
  },
  '/como-jogar/desafio-da-palavra': {
    title: 'Como Jogar Desafio da Palavra | TikJogos',
    description: 'Aprenda como jogar Desafio da Palavra online. Veja as regras, como avançar nas rodadas e dicas para vencer com seus amigos.',
  },
  '/como-jogar/bomba': {
    title: 'Como Jogar Bomba Online | TikJogos',
    description: 'Aprenda como jogar Bomba no TikJogos: escolha letras, responda ao tema antes do cronômetro e evite ser eliminado.',
  },
  '/cronometro': {
    title: 'Jogo do Cronômetro Online Grátis | TikJogos',
    description: 'Pare o cronômetro no tempo sorteado e dispute com seus amigos para ver quem chega mais perto do alvo.',
  },
  '/como-jogar/cronometro': {
    title: 'Jogo do Tempo e Jogo do Cronômetro: Como Jogar | TikJogos',
    description: 'Aprenda a jogar o jogo do tempo, também conhecido como jogo do cronômetro ou jogo do relógio, e tente parar no instante exato.',
  },
  '/how-to-play/timer-game': {
    title: 'How to Play the Timer Game | TikJogos',
    description: 'Learn the Timer Game rules, how to stop at the exact target and beat your friends by approximation.',
  },
  '/como-jugar/juego-del-cronometro': {
    title: 'Cómo Jugar al Juego del Cronómetro | TikJogos',
    description: 'Aprende las reglas del Juego del Cronómetro, cómo detenerlo en el objetivo y ganar por aproximación.',
  },
  '/como-jogar/rankify': {
    title: 'Como Jogar Rankify Online | TikJogos',
    description: 'Aprenda como jogar Rankify: organize o ranking, compare com o gabarito e marque mais pontos que seus amigos.',
  },
  '/como-jogar/aproximacao': {
    title: 'Como Jogar o Jogo da Aproximação | TikJogos',
    description: 'Aprenda como jogar o Jogo da Aproximação: envie palpites, ganhe corações ao chegar mais perto e evite a eliminação.',
  },
  '/how-to-play/impostor-game': {
    title: 'How to Play Impostor Game Online | TikJogos',
    description: 'Learn how to play the Impostor Game online. Rules, tips and strategies to play with friends. Free, no download.',
  },
  '/how-to-play/impostor-drawing-game': {
    title: 'How to Play Impostor Drawing Game | TikJogos',
    description: 'Learn how to play Impostor Drawing. Everyone draws the same word except the impostor! Rules, tips and strategies.',
  },
  '/how-to-play/sincronia': {
    title: 'How to Play Sincronia - Common Answers | TikJogos',
    description: 'Learn how to play Sincronia, the game where you score by giving the same answer as other players. Rules and strategies.',
  },
  '/how-to-play/word-challenge': {
    title: 'How to Play Word Challenge | TikJogos',
    description: 'Learn how to play Word Challenge online. See the rules, how to advance through rounds and tips to win with friends.',
  },
  '/how-to-play/bomba': {
    title: 'How to Play Bomba Online | TikJogos',
    description: 'Learn how to play Bomba: choose letters, answer the theme before time runs out and avoid elimination.',
  },
  '/how-to-play/rankify': {
    title: 'How to Play Rankify Online | TikJogos',
    description: 'Learn how to play Rankify: order the ranking, compare it with the answer and score more points than your friends.',
  },
  '/how-to-play/approximation': {
    title: 'How to Play the Approximation Game | TikJogos',
    description: 'Learn how to play the Approximation Game: submit guesses, earn hearts by getting closest and avoid elimination.',
  },
  '/como-jugar/juego-del-impostor': {
    title: 'Cómo Jugar al Juego del Impostor Online | TikJogos',
    description: 'Aprende a jugar al Juego del Impostor online. Reglas, consejos y estrategias para jugar con amigos. Gratis y sin descarga.',
  },
  '/como-jugar/juego-del-impostor-dibujo': {
    title: 'Cómo Jugar Dibujo del Impostor | TikJogos',
    description: 'Aprende a jugar Dibujo del Impostor. ¡Todos dibujan la misma palabra menos el impostor! Reglas, consejos y estrategias.',
  },
  '/como-jugar/sincronia': {
    title: 'Cómo Jugar Sincronia - Respuestas en Común | TikJogos',
    description: 'Aprende a jugar Sincronia, el juego donde ganas puntos al dar la misma respuesta que otros jugadores. Reglas y estrategias.',
  },
  '/como-jugar/desafio-de-la-palabra': {
    title: 'Cómo Jugar Desafío de la Palabra | TikJogos',
    description: 'Aprende a jugar Desafío de la Palabra online. Consulta las reglas, cómo avanzar de ronda y consejos para ganar con amigos.',
  },
  '/como-jugar/bomba': {
    title: 'Cómo Jugar Bomba Online | TikJogos',
    description: 'Aprende a jugar Bomba: elige letras, responde al tema antes de que se acabe el tiempo y evita ser eliminado.',
  },
  '/como-jugar/rankify': {
    title: 'Cómo Jugar Rankify Online | TikJogos',
    description: 'Aprende a jugar Rankify: ordena el ranking, compáralo con la respuesta y suma más puntos que tus amigos.',
  },
  '/como-jugar/aproximacion': {
    title: 'Cómo Jugar el Juego de Aproximación | TikJogos',
    description: 'Aprende a jugar el Juego de Aproximación: envía estimaciones, gana corazones al acercarte y evita la eliminación.',
  },
  '/modo-local': {
    title: 'Jogo do Impostor Modo Local – Jogar Offline | TikJogos',
    description: 'Jogue o Jogo do Impostor no modo local, passando o celular entre amigos. Sem internet necessária.',
  },
  '/local-mode': {
    title: 'Impostor Game Local Mode | TikJogos',
    description: 'Play the Impostor Game locally by passing one phone between friends. Quick setup with no room code required.',
  },
  '/criar-tema': {
    title: 'Crie seu Tema para o Jogo do Impostor | TikJogos',
    description: 'Crie um tema personalizado com personagens, séries ou piadas internas e jogue com seus amigos no TikJogos.',
  },
  '/create-theme': {
    title: 'Create an Impostor Game Theme | TikJogos',
    description: 'Create a custom theme using characters, series or inside jokes and play it with your friends on TikJogos.',
  },
  '/crear-tema': {
    title: 'Crea un Tema para el Juego del Impostor | TikJogos',
    description: 'Crea un tema personalizado con personajes, series o bromas internas y juega con tus amigos en TikJogos.',
  },
  '/personagem': {
    title: 'Crie seu Personagem no TikJogos',
    description: 'Personalize seu personagem para jogar com seus amigos nas salas online do TikJogos.',
  },
  '/doacoes': {
    title: 'Apoie o TikJogos e os Próximos Jogos',
    description: 'Ajude o TikJogos a criar novos jogos online gratuitos e veja quem está apoiando o projeto.',
  },
  '/privacidade': {
    title: 'Política de Privacidade | TikJogos',
    description: 'Saiba como o TikJogos trata dados, cookies e informações usadas durante a navegação e as partidas.',
  },
  '/privacy': {
    title: 'Privacy Policy | TikJogos',
    description: 'Learn how TikJogos handles data, cookies and information used while browsing and playing online.',
  },
  '/privacidad': {
    title: 'Política de Privacidad | TikJogos',
    description: 'Conoce cómo TikJogos trata los datos, las cookies y la información utilizada durante la navegación y las partidas.',
  },
  '/termos': {
    title: 'Termos de Uso | TikJogos',
    description: 'Consulte os termos e condições para utilizar os jogos, salas e recursos da plataforma TikJogos.',
  },
  '/terms': {
    title: 'Terms of Use | TikJogos',
    description: 'Read the terms and conditions for using TikJogos games, rooms and online features.',
  },
  '/terminos': {
    title: 'Términos de Uso | TikJogos',
    description: 'Consulta los términos y condiciones para utilizar los juegos, salas y recursos online de TikJogos.',
  },
  '/donations': {
    title: 'Support TikJogos and Upcoming Games',
    description: 'Help TikJogos create more free online party games and support the continued development of the platform.',
  },
  '/donaciones': {
    title: 'Apoya TikJogos y los Próximos Juegos',
    description: 'Ayuda a TikJogos a crear nuevos juegos online gratuitos y apoya el desarrollo continuo de la plataforma.',
  },
  '/outros-jogos': {
    title: 'Outros Jogos Online Grátis | TikJogos',
    description: 'Descubra outros jogos online grátis no TikJogos. Jogos de dedução, estratégia e diversão com amigos.',
  },
  '/other-games': {
    title: 'Other Free Online Party Games | TikJogos',
    description: 'Discover free online social, deduction and word games to play instantly with friends on TikJogos.',
  },
  '/otros-juegos': {
    title: 'Otros Juegos Online Gratis | TikJogos',
    description: 'Descubre juegos sociales, de deducción y de palabras para jugar gratis con amigos en TikJogos.',
  },
  '/temas': {
    title: 'Todos os Temas do Jogo do Impostor | TikJogos',
    description: 'Explore todos os temas disponíveis no Jogo do Impostor. Animes, séries, games e muito mais. Grátis e online.',
  },
  '/themes': {
    title: 'All Impostor Game Themes | TikJogos',
    description: 'Explore Impostor Game themes including anime, series, games and more. Play online free with friends.',
  },
  '/temas-del-juego': {
    title: 'Temas del Juego del Impostor | TikJogos',
    description: 'Explora temas del Juego del Impostor de anime, series, videojuegos y mucho más. Juega gratis con amigos.',
  },
  '/jogo-do-impostor/temas': {
    title: 'Todos os Temas do Jogo do Impostor | TikJogos',
    description: 'Explore todos os temas disponíveis no Jogo do Impostor. Animes, séries, games e muito mais. Grátis e online.',
  },
  '/blog': {
    title: 'Blog do Jogo do Impostor | TikJogos',
    description: 'Dicas, estratégias e novidades sobre o Jogo do Impostor. Leia artigos sobre dedução social e jogos online.',
  },
  '/modos-de-jogo': {
    title: 'Modos de Jogo do Impostor | TikJogos',
    description: 'Conheça todos os modos de jogo do Impostor: Palavra Secreta, Quem Sou Eu e mais. Grátis e online.',
  },
  '/game-modes': {
    title: 'Impostor Game Modes | TikJogos',
    description: 'Discover every Impostor Game mode available on TikJogos and play online free with your friends.',
  },
  '/modos-de-juego': {
    title: 'Modos del Juego del Impostor | TikJogos',
    description: 'Descubre todos los modos del Juego del Impostor disponibles en TikJogos y juega gratis con amigos.',
  },
  '/modos': {
    title: 'Modos de Jogo do Impostor | TikJogos',
    description: 'Conheça todos os modos de jogo do Impostor: Palavra Secreta, Quem Sou Eu e mais. Grátis e online.',
  },
  '/termo': {
    title: 'Termo – Jogo de Palavras Online | TikJogos',
    description: 'Jogue Termo online grátis no TikJogos. Descubra a palavra do dia em 6 tentativas.',
  },
};

// Bidirectional hreflang mapping: PT base path -> [pt, en, es] full paths
// Used to inject hreflang tags on all language versions of a page
const HREFLANG_MAP: Array<[string, string, string]> = [
  ['/comojogar', '/en/how-to-play', '/es/como-jugar'],
  ['/como-jogar/jogo-do-impostor', '/en/how-to-play/impostor-game', '/es/como-jugar/juego-del-impostor'],
  ['/como-jogar/jogo-do-impostor-desenho', '/en/how-to-play/impostor-drawing-game', '/es/como-jugar/juego-del-impostor-dibujo'],
  ['/como-jogar/sincronia', '/en/how-to-play/sincronia', '/es/como-jugar/sincronia'],
  ['/como-jogar/desafio-da-palavra', '/en/how-to-play/word-challenge', '/es/como-jugar/desafio-de-la-palabra'],
  ['/como-jogar/bomba', '/en/how-to-play/bomba', '/es/como-jugar/bomba'],
  ['/como-jogar/cronometro', '/en/how-to-play/timer-game', '/es/como-jugar/juego-del-cronometro'],
  ['/como-jogar/rankify', '/en/how-to-play/rankify', '/es/como-jugar/rankify'],
  ['/como-jogar/aproximacao', '/en/how-to-play/approximation', '/es/como-jugar/aproximacion'],
  ['/desenho-impostor', '/en/desenho-impostor', '/es/desenho-impostor'],
  ['/respostas-em-comum', '/en/common-answers', '/es/respuestas-en-comun'],
  ['/modo-local', '/en/local-mode', '/es/modo-local'],
  ['/jogo-do-impostor/temas', '/en/themes', '/es/temas-del-juego'],
  ['/criar-tema', '/en/create-theme', '/es/crear-tema'],
  ['/modos-de-jogo', '/en/game-modes', '/es/modos-de-juego'],
  ['/outros-jogos', '/en/other-games', '/es/otros-juegos'],
  ['/privacidade', '/en/privacy', '/es/privacidad'],
  ['/termos', '/en/terms', '/es/terminos'],
  ['/doacoes', '/en/donations', '/es/donaciones'],
];

// Build a lookup: any path -> hreflang tags string
const hreflangLookup = new Map<string, string>();
for (const [pt, en, es] of HREFLANG_MAP) {
  const tags = [
    `<link rel="alternate" hreflang="pt" href="${BASE_URL}${pt}" />`,
    `<link rel="alternate" hreflang="en" href="${BASE_URL}${en}" />`,
    `<link rel="alternate" hreflang="es" href="${BASE_URL}${es}" />`,
    `<link rel="alternate" hreflang="x-default" href="${BASE_URL}${pt}" />`,
  ].join('\n    ');
  hreflangLookup.set(pt, tags);
  hreflangLookup.set(en, tags);
  hreflangLookup.set(es, tags);
}

/** Parse a "DD Mon YYYY" date string into an ISO date */
function parseBlogDate(dateStr: string): string {
  const months: Record<string, string> = {
    'Jan': '01', 'Fev': '02', 'Mar': '03', 'Abr': '04',
    'Mai': '05', 'Jun': '06', 'Jul': '07', 'Ago': '08',
    'Set': '09', 'Out': '10', 'Nov': '11', 'Dez': '12',
  };
  const parts = dateStr.split(' ');
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = months[parts[1]] || '01';
    const year = parts[2];
    return `${year}-${month}-${day}T00:00:00.000Z`;
  }
  return new Date().toISOString();
}

/** Get localized title/excerpt for a blog post */
function getLocalizedPost(post: BlogPostFull, lang: string) {
  if (lang === 'en') return { title: post.titleEn, excerpt: post.excerptEn, slug: post.slugEn };
  if (lang === 'es') return { title: post.titleEs, excerpt: post.excerptEs, slug: post.slugEs };
  return { title: post.title, excerpt: post.excerpt, slug: post.slug };
}

/** Build visible article HTML for crawlers */
function buildArticleHtml(post: BlogPostFull, lang: string): string {
  const loc = getLocalizedPost(post, lang);
  const contentHtml = markdownToHtml(post.content);
  return `<article data-seo-prerender="article" itemscope itemtype="https://schema.org/BlogPosting">
      <h1 itemprop="headline">${escapeHtml(loc.title)}</h1>
      <p itemprop="description">${escapeHtml(loc.excerpt)}</p>
      <meta itemprop="image" content="${post.image}" />
      <meta itemprop="datePublished" content="${parseBlogDate(post.date)}" />
      <span itemprop="author" itemscope itemtype="https://schema.org/Person">
        <meta itemprop="name" content="${escapeHtml(post.authorName)}" />
      </span>
      <div itemprop="articleBody">${contentHtml}</div>
    </article>`;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildPageHtml(title: string, description: string): string {
  return `<main data-seo-prerender="page">
      <h1>${escapeHtml(title.replace(/\s*\|\s*TikJogos$/, ''))}</h1>
      <p>${escapeHtml(description)}</p>
      <p><a href="${BASE_URL}/jogos-do-tiktok">Conheça todos os jogos do TikJogos</a></p>
    </main>`;
}

function buildImpostorHtml(): string {
  return `<main data-seo-prerender="impostor">
      <h1>${IMPOSTOR_PLAY_TITLE}</h1>
      <p>${IMPOSTOR_PLAY_DESCRIPTION}</p>
      <section>
        <h2>Como jogar o Jogo do Impostor</h2>
        <ol>
          <li>Crie uma sala e compartilhe o código com o grupo.</li>
          <li>Cada jogador recebe uma palavra secreta; o impostor precisa fingir que também a conhece.</li>
          <li>Todos dão pistas, discutem e votam em quem acreditam ser o impostor.</li>
        </ol>
        <p><a href="${BASE_URL}/como-jogar/jogo-do-impostor">Veja as regras completas e estratégias do Jogo do Impostor</a>.</p>
      </section>
      <section>
        <h2>Temas para cada grupo</h2>
        <p>Escolha temas de anime, futebol, filmes, séries e games ou crie um tema personalizado para sua turma.</p>
        <p><a href="${BASE_URL}/jogo-do-impostor/temas">Explore todos os temas do Jogo do Impostor</a>.</p>
      </section>
      <section>
        <h2>Mais jogos para jogar com amigos</h2>
        <p>Além do Impostor, o TikJogos reúne Stop, Bomba, Sincronia, Cronômetro e outros jogos sociais gratuitos.</p>
        <p><a href="${BASE_URL}/jogos-do-tiktok">Conheça os jogos do TikTok disponíveis no TikJogos</a>.</p>
      </section>
    </main>`;
}

/**
 * Get SEO metadata for a given URL path.
 * Returns null if no specific SEO data exists (use default).
 */
export function getSeoForPath(urlPath: string): SeoMeta | null {
  // Strip trailing slash (except root) and query string
  let path = urlPath.split('?')[0];
  path = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;

  if (path === IMPOSTOR_PLAY_PATH) {
    return {
      title: `${IMPOSTOR_PLAY_TITLE} | TikJogos`,
      description: IMPOSTOR_PLAY_DESCRIPTION,
      canonical: `${BASE_URL}${IMPOSTOR_PLAY_PATH}`,
      bodyHtml: buildImpostorHtml(),
    };
  }

  // These pages are private, temporary, test-only, or room-specific. They
  // must never compete with the public landing pages in search results.
  if (/^\/(?:en\/|es\/)?(?:entrar|conta|dashboard|dashadmin|ad-test|prototipo)(?:\/|$)/.test(path)
      || /^\/(?:en\/|es\/)?(?:sala|desafio|jogar|play|jugar)\//.test(path)
      || /^\/(?:en\/|es\/)?(?:modo-local\/jogo|local-mode\/game)(?:\/|$)/.test(path)
      || /^\/api\//.test(path)) {
    return {
      title: 'TikJogos',
      description: 'Área interna do TikJogos.',
      canonical: `${BASE_URL}${path}`,
      robots: 'noindex, nofollow, noarchive',
    };
  }

  // Blog post pages: /blog/{slug}, /en/blog/{slug}, /es/blog/{slug}
  const blogMatch = path.match(/^(?:\/(en|es))?\/blog\/([a-z0-9-]+)$/);
  if (blogMatch) {
    const lang = blogMatch[1] || 'pt';
    const slug = blogMatch[2];
    const post = getBlogPostBySlug(slug);
    if (post) {
      const loc = getLocalizedPost(post, lang);
      const langPrefix = lang === 'pt' ? '' : `/${lang}`;
      const canonical = `${BASE_URL}${langPrefix}/blog/${loc.slug}`;
      const isoDate = parseBlogDate(post.date);

      const articleSchema = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        'headline': loc.title,
        'description': loc.excerpt,
        'image': post.image,
        'datePublished': isoDate,
        'dateModified': isoDate,
        'author': { '@type': 'Person', 'name': post.authorName },
        'publisher': {
          '@type': 'Organization',
          'name': 'TikJogos',
          'url': BASE_URL,
          'logo': { '@type': 'ImageObject', 'url': `${BASE_URL}/logo.png` },
        },
        'mainEntityOfPage': { '@type': 'WebPage', '@id': canonical },
      });

      const isUntranslatedVersion = lang !== 'pt';
      return {
        title: `${loc.title} - TikJogos Blog`,
        description: loc.excerpt,
        // Article bodies currently exist only in Portuguese. Do not present
        // translated slugs as independent translations until their full body
        // content is translated as well.
        canonical: isUntranslatedVersion ? `${BASE_URL}/blog/${post.slug}` : canonical,
        robots: isUntranslatedVersion ? 'noindex, follow' : undefined,
        image: post.image,
        type: 'article',
        publishedTime: isoDate,
        author: post.authorName,
        articleSchema,
        bodyHtml: buildArticleHtml(post, lang),
      };
    }
  }

  // Blog index: /blog, /en/blog, /es/blog
  const blogIndexMatch = path.match(/^(?:\/(en|es))?\/blog$/);
  if (blogIndexMatch) {
    const pageSeo = PAGE_SEO['/blog'];
    if (pageSeo) {
      // Build a list of blog posts as visible HTML for crawlers
      const listHtml = BLOG_POSTS_FULL.map(p => {
        return `<li><a href="${BASE_URL}/blog/${p.slug}">${escapeHtml(p.title)}</a> - ${escapeHtml(p.excerpt)}</li>`;
      }).join('\n        ');

      return {
        title: pageSeo.title,
        description: pageSeo.description,
        canonical: blogIndexMatch[1] ? `${BASE_URL}/blog` : `${BASE_URL}${path}`,
        robots: blogIndexMatch[1] ? 'noindex, follow' : undefined,
        bodyHtml: `<nav data-seo-prerender="blog-index" aria-label="Artigos do blog">
      <h1>${escapeHtml(pageSeo.title)}</h1>
      <ul>
        ${listHtml}
      </ul>
    </nav>`,
      };
    }
  }

  // Theme pages: /jogo-do-impostor/temas/{slug}
  const themeMatch = path.match(/^\/jogo-do-impostor\/temas\/([a-z0-9-]+)$/);
  if (themeMatch) {
    const slug = themeMatch[1];
    const seo = THEME_SEO[slug];
    if (seo) {
      return {
        title: seo.title,
        description: seo.description,
        canonical: `${BASE_URL}/jogo-do-impostor/temas/${slug}`,
        bodyHtml: buildPageHtml(seo.title, seo.description),
      };
    }
  }

  // Landing page for the main Portuguese search. Supply useful content in the
  // first HTML response instead of depending on client-side JavaScript.
  if (path === '/jogos-do-tiktok') {
    const pageSeo = PAGE_SEO[path];
    return {
      title: pageSeo.title,
      description: pageSeo.description,
      canonical: `${BASE_URL}${path}`,
      bodyHtml: `<main data-seo-prerender="jogos-do-tiktok">
        <h1>Jogos do TikTok para jogar com amigos</h1>
        <p>Jogue gratuitamente brincadeiras e desafios que ficaram populares no TikTok. Crie uma sala online, compartilhe o código e jogue pelo celular ou computador.</p>
        <h2>Jogos virais disponíveis no TikJogos</h2>
        <ul>
          <li><a href="${BASE_URL}${IMPOSTOR_PLAY_PATH}">Jogo do Impostor</a> — descubra quem não recebeu a palavra secreta.</li>
          <li><a href="${BASE_URL}/stop">Stop online</a> — responda às categorias antes dos amigos.</li>
          <li><a href="${BASE_URL}/bomba">Jogo da Bomba</a> — responda e passe a vez antes do tempo acabar.</li>
          <li><a href="${BASE_URL}/respostas-em-comum">Sincronia</a> — tente pensar igual ao seu grupo.</li>
          <li><a href="${BASE_URL}/cronometro">Jogo do Cronômetro</a> — pare o relógio no instante certo.</li>
          <li><a href="${BASE_URL}/aproximacao">Jogo da Aproximação</a> — dê o palpite mais próximo.</li>
          <li><a href="${BASE_URL}/desenho-impostor">Desenho do Impostor</a> — desenhe e encontre quem não conhece o tema.</li>
          <li><a href="${BASE_URL}/rankmaster">Rankify</a> — organize os itens na ordem correta.</li>
          <li><a href="${BASE_URL}/desafio-da-palavra">Desafio da Palavra</a> — complete palavras e desafie os blefes.</li>
        </ul>
        <h2>Como jogar</h2>
        <p>Escolha um jogo, digite seu apelido, crie uma sala e envie o código aos seus amigos. O TikJogos é independente e não possui vínculo oficial com o TikTok.</p>
      </main>`,
    };
  }

  // Static pages (check with and without lang prefix)
  const langPageMatch = path.match(/^\/(en|es)(\/.*)?$/);
  if (langPageMatch) {
    const basePath = langPageMatch[2] || '/';
    const pageSeo = PAGE_SEO[basePath];
    if (pageSeo) {
      return {
        title: pageSeo.title,
        description: pageSeo.description,
        canonical: `${BASE_URL}${path}`,
        hreflangTags: hreflangLookup.get(path),
        bodyHtml: buildPageHtml(pageSeo.title, pageSeo.description),
      };
    }
  }

  const pageSeo = PAGE_SEO[path];
  if (pageSeo) {
    return {
      title: pageSeo.title,
      description: pageSeo.description,
      canonical: `${BASE_URL}${path}`,
      hreflangTags: hreflangLookup.get(path),
      bodyHtml: buildPageHtml(pageSeo.title, pageSeo.description),
    };
  }

  // Homepage
  if (path === '/' || path === '/en' || path === '/es') {
    const hreflang = [
      `<link rel="alternate" hreflang="pt" href="${BASE_URL}/" />`,
      `<link rel="alternate" hreflang="en" href="${BASE_URL}/en" />`,
      `<link rel="alternate" hreflang="es" href="${BASE_URL}/es" />`,
      `<link rel="alternate" hreflang="x-default" href="${BASE_URL}/" />`,
    ].join('\n    ');

    return {
      title: path === '/' ? GAMES_HOME_TITLE : 'Jogo do Impostor Online Grátis com Amigos | TikJogos',
      description: path === '/' ? GAMES_HOME_DESCRIPTION : 'Jogue o Jogo do Impostor online grátis com seus amigos. Crie uma sala, compartilhe o código e descubra quem recebeu a palavra diferente.',
      canonical: `${BASE_URL}${path === '/' ? '/' : path}`,
      hreflangTags: hreflang,
      bodyHtml: path === '/' ? `<main data-seo-prerender="homepage">
        <h1>Jogos online grátis para jogar com amigos</h1>
        <p>${GAMES_HOME_DESCRIPTION}</p>
        <p><a href="${BASE_URL}${IMPOSTOR_PLAY_PATH}">Jogar Jogo do Impostor online</a></p>
        <p><a href="${BASE_URL}/jogos-do-tiktok">Conheça todos os jogos do TikJogos</a></p>
      </main>` : buildPageHtml(
        'Jogo do Impostor Online Grátis com Amigos | TikJogos',
        'Jogue o Jogo do Impostor online grátis com seus amigos. Crie uma sala, compartilhe o código e descubra quem recebeu a palavra diferente.',
      ),
    };
  }

  return null;
}

/**
 * Inject SEO meta tags into HTML string, replacing defaults.
 */
export function injectSeoIntoHtml(html: string, seo: SeoMeta): string {
  const canonicalPath = new URL(seo.canonical).pathname;
  const documentLanguage = canonicalPath === '/en' || canonicalPath.startsWith('/en/')
    ? 'en'
    : canonicalPath === '/es' || canonicalPath.startsWith('/es/')
      ? 'es'
      : 'pt-BR';
  html = html.replace(/<html\s+lang="[^"]*">/, `<html lang="${documentLanguage}">`);
  html = html.replace(
    /<meta\s+http-equiv="content-language"\s+content="[^"]*"\s*\/?>/,
    `<meta http-equiv="content-language" content="${documentLanguage}" />`,
  );

  // Replace <title>
  html = html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${seo.title}</title>`
  );

  // Replace meta description
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${seo.description}" />`
  );

  // Replace canonical
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${seo.canonical}" />`
  );

  if (seo.robots) {
    html = html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      `<meta name="robots" content="${seo.robots}" />`,
    );
    html = html.replace(
      /<meta\s+name="googlebot"\s+content="[^"]*"\s*\/?>/,
      `<meta name="googlebot" content="${seo.robots}" />`,
    );
  }

  // Replace og:title
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${seo.title}" />`
  );

  // Replace og:description
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${seo.description}" />`
  );

  // Replace og:url
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${seo.canonical}" />`
  );

  // Replace og:type for articles
  if (seo.type) {
    html = html.replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:type" content="${seo.type}" />`
    );
  }

  // Replace og:image if provided
  if (seo.image) {
    html = html.replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:image" content="${seo.image}" />`
    );
    html = html.replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:image" content="${seo.image}" />`
    );
  }

  // Replace twitter:title
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${seo.title}" />`
  );

  // Replace twitter:description
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${seo.description}" />`
  );

  // Replace twitter:url
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:url" content="${seo.canonical}" />`
  );

  // Inject extra tags before </head>
  {
    let extraHead = '';

    if (seo.publishedTime) {
      extraHead += `\n    <meta property="article:published_time" content="${seo.publishedTime}" />`;
    }
    if (seo.author) {
      extraHead += `\n    <meta property="article:author" content="${seo.author}" />`;
    }
    if (seo.articleSchema) {
      extraHead += `\n    <script type="application/ld+json">${seo.articleSchema}</script>`;
    }
    if (seo.hreflangTags) {
      extraHead += `\n    ${seo.hreflangTags}`;
    }

    if (extraHead) {
      html = html.replace('</head>', `${extraHead}\n  </head>`);
    }
  }

  if (seo.bodyHtml) {
    html = html.replace('<div id="root"></div>', `<div id="root">${seo.bodyHtml}</div>`);
  }

  return html;
}
