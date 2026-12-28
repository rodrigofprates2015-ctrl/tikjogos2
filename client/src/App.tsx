import { Link, Redirect, Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { useEffect, lazy, Suspense } from "react";
import NotFound from "@/pages/not-found";
import FeedbackPopup from "@/components/FeedbackPopup";
import { useFeedback } from "@/hooks/useFeedback";
// ImpostorGame is the home page — keep it eager so there's no lazy waterfall on /
import ImpostorGame from "@/pages/ImpostorGame";
import { IMPOSTOR_PLAY_PATH } from "@shared/impostor-page";
import RoomRedirect from "@/pages/RoomRedirect";
import DesafioDaPalavra from "@/pages/DesafioDaPalavra";
import AproximacaoGame from "@/pages/AproximacaoGame";
import RankMasterGame from "@/pages/RankMasterGame";
import { useAuth } from "@/hooks/useAuth";
import { LanguageProvider } from "@/hooks/useLanguage";
import { isNativeApp } from "@/lib/nativeApp";
import { ArrowLeft } from "lucide-react";
import { LobbyInactivityGuard } from "@/components/LobbyInactivityGuard";
import { useGameStore } from "@/lib/gameStore";
import { useDrawingGameStore } from "@/lib/drawingGameStore";
import { useDesafioStore } from "@/lib/desafioStore";
import { useAproximacaoStore } from "@/lib/aproximacaoStore";
import { useRankMasterStore } from "@/lib/rankMasterStore";
import { useRCGameStore } from "@/lib/rcGameStore";

// Lazy-loaded pages - reduces initial JS bundle for faster LCP on mobile
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const TermsOfUse = lazy(() => import("@/pages/TermsOfUse"));
const ComoJogar = lazy(() => import("@/pages/ComoJogar"));
const ComoJogarDesenho = lazy(() => import("@/pages/ComoJogarDesenho"));
const ComoJogarSincronia = lazy(() => import("@/pages/ComoJogarSincronia"));
const ComoJogarDesafioPalavra = lazy(() => import("@/pages/ComoJogarDesafioPalavra"));
const ComoJogarHub = lazy(() => import("@/pages/ComoJogarHub"));
const ComoJogarOutros = lazy(() => import("@/pages/ComoJogarOutros"));
const ComoJogarCronometro = lazy(() => import("@/pages/ComoJogarCronometro"));
const JogosDoTikTok = lazy(() => import("@/pages/JogosDoTikTok"));
const CriarTema = lazy(() => import("@/pages/CriarTema"));
const Doacoes = lazy(() => import("@/pages/Doacoes"));
const OutrosJogos = lazy(() => import("@/pages/OutrosJogos"));
const Termo = lazy(() => import("@/pages/Termo"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const Blog = lazy(() => import("@/pages/Blog"));
const BlogPost = lazy(() => import("@/pages/BlogPost"));
const PlayGame = lazy(() => import("@/pages/PlayGame"));
const CommunityThemes = lazy(() => import("@/pages/CommunityThemes"));
const Prototipo = lazy(() => import("@/pages/Prototipo"));
const ModoLocal = lazy(() => import("@/pages/ModoLocal"));
const ModoLocalJogo = lazy(() => import("@/pages/ModoLocalJogo"));
const AdTest = lazy(() => import("@/pages/AdTest"));
const ThemePage = lazy(() => import("@/pages/ThemePage"));
const Temas = lazy(() => import("@/pages/Temas"));
const GameModes = lazy(() => import("@/pages/GameModes"));
const BombaGame = lazy(() => import("@/pages/BombaGame"));
const CronometroGame = lazy(() => import("@/pages/CronometroGame"));
const StopGame = lazy(() => import("@/pages/StopGame"));
const DesenhoImpostor = lazy(() => import("@/pages/DesenhoImpostor"));
const RespostasEmComum = lazy(() => import("@/pages/RespostasEmComum"));
const SincBrGame = lazy(() => import("@/pages/SincBrGame"));
const Personagem = lazy(() => import("@/pages/Personagem"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Login = lazy(() => import("@/pages/Login"));
const Account = lazy(() => import("@/pages/Account"));

function VersionManager() {
  useEffect(() => {
    const CURRENT_VERSION = "1.0.1";
    const storedVersion = localStorage.getItem("app_version");

    if (storedVersion !== CURRENT_VERSION) {
      console.log("New version detected, clearing cache...");
      
      const nickname = localStorage.getItem("tikjogos_saved_nickname");
      localStorage.clear();
      sessionStorage.clear();
      
      if (nickname) {
        localStorage.setItem("tikjogos_saved_nickname", nickname);
      }
      
      localStorage.setItem("app_version", CURRENT_VERSION);
      window.location.reload();
    }
  }, []);

  return null;
}



function SessionTracker() {
  useEffect(() => {
    const startTime = Date.now();

    function sendSessionEnd() {
      const duration = Math.round((Date.now() - startTime) / 1000);
      if (duration < 2) return;

      function getCookie(name: string) {
        const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
        return match ? match[2] : null;
      }
      const visitorId = getCookie('visitor_id');
      if (!visitorId) return;

      const payload = JSON.stringify({ visitorId, duration });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/analytics/session-end', new Blob([payload], { type: 'application/json' }));
      } else {
        fetch('/api/analytics/session-end', { method: 'POST', body: payload, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
      }
    }

    window.addEventListener('beforeunload', sendSessionEnd);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') sendSessionEnd();
    });

    return () => {
      window.removeEventListener('beforeunload', sendSessionEnd);
    };
  }, []);

  return null;
}

/**
 * Generates route entries for a given path and component, producing
 * the PT (no prefix), EN (/en/...), and ES (/es/...) variants.
 */
function i18nRoutes(path: string, Component: React.ComponentType<any>) {
  return (
    <>
      <Route path={path} component={Component} />
      <Route path={`/en${path}`} component={Component} />
      <Route path={`/es${path}`} component={Component} />
    </>
  );
}

function LazyFallback() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#1a1b2e]">
      <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function MergedHome() {
  return <ImpostorGame />;
}

const NATIVE_AUXILIARY_ROUTES = [
  "/comojogar",
  "/como-jogar",
  "/how-to-play",
  "/como-jugar",
  "/blog",
  "/temas",
  "/themes",
  "/doacoes",
  "/donations",
  "/donaciones",
  "/apoie",
  "/outros-jogos",
  "/other-games",
  "/otros-juegos",
  "/modos",
  "/game-modes",
  "/privacidade",
  "/privacy",
  "/termos",
  "/terms",
  "/criar-tema",
  "/create-theme",
  "/crear-tema",
  "/oficina",
  "/personagem",
  "/personagens",
  "/skin",
  "/entrar",
  "/conta",
];

function NativeHomeButton() {
  const [location] = useLocation();
  if (!isNativeApp()) return null;

  const normalizedPath = location.replace(/^\/(en|es)(?=\/)/, "");
  const isAuxiliaryPage = NATIVE_AUXILIARY_ROUTES.some(
    (route) => normalizedPath === route || normalizedPath.startsWith(`${route}/`),
  );

  if (!isAuxiliaryPage) return null;

  return (
    <Link
      href="/"
      className="native-home-button"
      aria-label="Voltar para a tela inicial"
      data-testid="native-home-button"
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      <span>Início</span>
    </Link>
  );
}

function NativeAdBlocker() {
  useEffect(() => {
    if (!isNativeApp()) return;

    const selectors = [
      "ins.adsbygoogle",
      "ins.adsbygoogle-noablate",
      ".google-auto-placed",
      "[data-ad-status]",
      "[data-anchor-status]",
      "iframe[src*='googlesyndication.com']",
      "iframe[id^='google_ads_iframe']",
    ].join(",");

    const removeInjectedAds = () => {
      document.querySelectorAll<HTMLElement>(selectors).forEach((element) => {
        const container = element.closest<HTMLElement>(
          "ins.adsbygoogle-noablate, .google-auto-placed, ins.adsbygoogle",
        );
        (container || element).remove();
      });
    };

    removeInjectedAds();
    const observer = new MutationObserver(removeInjectedAds);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}

function AppRouter() {
  const { user, isLoading, isAuthenticated } = useAuth();

  return (
    <Suspense fallback={<LazyFallback />}>
    <Switch>
      {/* Home — PT default (no prefix), EN, ES */}
      <Route path="/" component={MergedHome} />
      <Route path={IMPOSTOR_PLAY_PATH} component={MergedHome} />
      <Route path="/en" component={MergedHome} />
      <Route path="/es" component={MergedHome} />

      <Route path="/jogos-do-tiktok" component={JogosDoTikTok} />

      <Route path="/jogos"><Redirect to="/" replace /></Route>
      <Route path="/en/games"><Redirect to="/en" replace /></Route>
      <Route path="/es/juegos"><Redirect to="/es" replace /></Route>
      <Route path="/entrar" component={Login} />
      <Route path="/conta" component={Account} />

      {i18nRoutes("/sala/:codigo", RoomRedirect)}

      {/* Desafio da Palavra */}
      <Route path="/desafio-da-palavra" component={DesafioDaPalavra} />
      <Route path="/desafio/:codigo">
        {(params) => <DesafioDaPalavra initialCode={params.codigo} />}
      </Route>

      {/* Jogo da Aproximação */}
      <Route path="/aproximacao" component={AproximacaoGame} />
      <Route path="/approximation" component={AproximacaoGame} />
      <Route path="/es/aproximacion" component={AproximacaoGame} />

      {/* RankMaster */}
      <Route path="/rankmaster" component={RankMasterGame} />
      <Route path="/rank-master" component={RankMasterGame} />

      {/* Bomba */}
      <Route path="/bomba" component={BombaGame} />
      <Route path="/cronometro" component={CronometroGame} />
      <Route path="/stop" component={StopGame} />

      {/* Criar tema */}
      {i18nRoutes("/criar-tema", CriarTema)}
      {i18nRoutes("/create-theme", CriarTema)}
      {i18nRoutes("/crear-tema", CriarTema)}
      {i18nRoutes("/oficina", CriarTema)}

      {/* Doações */}
      {i18nRoutes("/doacoes", Doacoes)}
      {i18nRoutes("/donations", Doacoes)}
      {i18nRoutes("/donaciones", Doacoes)}
      {i18nRoutes("/apoie", Doacoes)}

      {/* Personagem personalizado */}
      {i18nRoutes("/personagem", Personagem)}
      {i18nRoutes("/personagens", Personagem)}
      {i18nRoutes("/skin", Personagem)}
      <Route path="/dashboard" component={Dashboard} />

      {i18nRoutes("/prototipo", Prototipo)}

      {/* Desenho do Impostor */}
      {i18nRoutes("/desenho-impostor", DesenhoImpostor)}

      {i18nRoutes("/respostas-em-comum", RespostasEmComum)}
      {i18nRoutes("/common-answers", RespostasEmComum)}
      {i18nRoutes("/respuestas-en-comun", RespostasEmComum)}

      {i18nRoutes("/sincronia-br", SincBrGame)}
      {i18nRoutes("/sincronia-battle-royale", SincBrGame)}

      {/* Modo local */}
      {i18nRoutes("/modo-local", ModoLocal)}
      {i18nRoutes("/local-mode", ModoLocal)}
      {i18nRoutes("/modo-local/jogo", ModoLocalJogo)}
      {i18nRoutes("/local-mode/game", ModoLocalJogo)}

      {i18nRoutes("/ad-test", AdTest)}

      {/* Como jogar */}
      <Route path="/comojogar" component={ComoJogarHub} />
      <Route path="/en/how-to-play" component={ComoJogarHub} />
      <Route path="/es/como-jugar" component={ComoJogarHub} />

      {/* Como Jogar - game-specific pages */}
      <Route path="/como-jogar/jogo-do-impostor" component={ComoJogar} />
      <Route path="/en/how-to-play/impostor-game" component={ComoJogar} />
      <Route path="/es/como-jugar/juego-del-impostor" component={ComoJogar} />

      <Route path="/como-jogar/jogo-do-impostor-desenho" component={ComoJogarDesenho} />
      <Route path="/en/how-to-play/impostor-drawing-game" component={ComoJogarDesenho} />
      <Route path="/es/como-jugar/juego-del-impostor-dibujo" component={ComoJogarDesenho} />

      <Route path="/como-jogar/sincronia" component={ComoJogarSincronia} />
      <Route path="/en/how-to-play/sincronia" component={ComoJogarSincronia} />
      <Route path="/es/como-jugar/sincronia" component={ComoJogarSincronia} />

      <Route path="/como-jogar/desafio-da-palavra" component={ComoJogarDesafioPalavra} />
      <Route path="/en/how-to-play/word-challenge" component={ComoJogarDesafioPalavra} />
      <Route path="/es/como-jugar/desafio-de-la-palabra" component={ComoJogarDesafioPalavra} />
      <Route path="/como-jogar/cronometro" component={ComoJogarCronometro} />
      <Route path="/en/how-to-play/timer-game" component={ComoJogarCronometro} />
      <Route path="/es/como-jugar/juego-del-cronometro" component={ComoJogarCronometro} />

      <Route path="/como-jogar/bomba">{() => <ComoJogarOutros game="bomba" />}</Route>
      <Route path="/en/how-to-play/bomba">{() => <ComoJogarOutros game="bomba" />}</Route>
      <Route path="/es/como-jugar/bomba">{() => <ComoJogarOutros game="bomba" />}</Route>

      <Route path="/como-jogar/rankify">{() => <ComoJogarOutros game="rankify" />}</Route>
      <Route path="/en/how-to-play/rankify">{() => <ComoJogarOutros game="rankify" />}</Route>
      <Route path="/es/como-jugar/rankify">{() => <ComoJogarOutros game="rankify" />}</Route>

      <Route path="/como-jogar/aproximacao">{() => <ComoJogarOutros game="aproximacao" />}</Route>
      <Route path="/en/how-to-play/approximation">{() => <ComoJogarOutros game="aproximacao" />}</Route>
      <Route path="/es/como-jugar/aproximacion">{() => <ComoJogarOutros game="aproximacao" />}</Route>

      {/* Legacy redirects — keep old URLs working */}
      <Route path="/como-jogar"><Redirect to="/comojogar" replace /></Route>
      <Route path="/how-to-play"><Redirect to="/en/how-to-play" replace /></Route>
      <Route path="/como-jugar"><Redirect to="/es/como-jugar" replace /></Route>
      <Route path="/how-to-play/impostor-game"><Redirect to="/en/how-to-play/impostor-game" replace /></Route>
      <Route path="/how-to-play/impostor-drawing-game"><Redirect to="/en/how-to-play/impostor-drawing-game" replace /></Route>
      <Route path="/how-to-play/sincronia"><Redirect to="/en/how-to-play/sincronia" replace /></Route>
      <Route path="/how-to-play/word-challenge"><Redirect to="/en/how-to-play/word-challenge" replace /></Route>
      <Route path="/como-jugar/juego-del-impostor"><Redirect to="/es/como-jugar/juego-del-impostor" replace /></Route>
      <Route path="/como-jugar/juego-del-impostor-dibujo"><Redirect to="/es/como-jugar/juego-del-impostor-dibujo" replace /></Route>
      <Route path="/como-jugar/sincronia"><Redirect to="/es/como-jugar/sincronia" replace /></Route>
      <Route path="/como-jugar/desafio-de-la-palabra"><Redirect to="/es/como-jugar/desafio-de-la-palabra" replace /></Route>
      <Route path="/en/comojogar"><Redirect to="/en/how-to-play" replace /></Route>
      <Route path="/es/comojogar"><Redirect to="/es/como-jugar" replace /></Route>
      <Route path="/en/como-jogar/jogo-do-impostor"><Redirect to="/en/how-to-play/impostor-game" replace /></Route>
      <Route path="/es/como-jogar/jogo-do-impostor"><Redirect to="/es/como-jugar/juego-del-impostor" replace /></Route>
      <Route path="/en/como-jogar/jogo-do-impostor-desenho"><Redirect to="/en/how-to-play/impostor-drawing-game" replace /></Route>
      <Route path="/es/como-jogar/jogo-do-impostor-desenho"><Redirect to="/es/como-jugar/juego-del-impostor-dibujo" replace /></Route>
      <Route path="/en/como-jogar/sincronia"><Redirect to="/en/how-to-play/sincronia" replace /></Route>
      <Route path="/es/como-jogar/sincronia"><Redirect to="/es/como-jugar/sincronia" replace /></Route>
      <Route path="/en/como-jogar/desafio-da-palavra"><Redirect to="/en/how-to-play/word-challenge" replace /></Route>
      <Route path="/es/como-jogar/desafio-da-palavra"><Redirect to="/es/como-jugar/desafio-de-la-palabra" replace /></Route>

      {/* Temas */}
      {i18nRoutes("/temas", Temas)}
      {i18nRoutes("/themes", Temas)}
      {i18nRoutes("/temas-del-juego", Temas)}

      {/* Blog */}
      {i18nRoutes("/blog", Blog)}
      {i18nRoutes("/blog/:slug", BlogPost)}

      {/* Privacidade */}
      {i18nRoutes("/privacidade", PrivacyPolicy)}
      {i18nRoutes("/privacy", PrivacyPolicy)}
      {i18nRoutes("/privacidad", PrivacyPolicy)}

      {/* Termos */}
      {i18nRoutes("/termos", TermsOfUse)}
      {i18nRoutes("/terms", TermsOfUse)}
      {i18nRoutes("/terminos", TermsOfUse)}

      {/* Modos de jogo */}
      {i18nRoutes("/modos", GameModes)}
      {i18nRoutes("/modos-de-jogo", GameModes)}
      {i18nRoutes("/game-modes", GameModes)}
      {i18nRoutes("/modos-de-juego", GameModes)}

      {/* Outros jogos */}
      {i18nRoutes("/outros-jogos", OutrosJogos)}
      {i18nRoutes("/other-games", OutrosJogos)}
      {i18nRoutes("/otros-juegos", OutrosJogos)}

      {i18nRoutes("/termo", Termo)}

      {/* Jogar */}
      {i18nRoutes("/jogar/:id", PlayGame)}
      {i18nRoutes("/play/:id", PlayGame)}
      {i18nRoutes("/jugar/:id", PlayGame)}

      {i18nRoutes("/dashadmin", AdminDashboard)}

      {/* SEO Theme HUB */}
      <Route path="/jogo-do-impostor/temas" component={Temas} />

      {/* SEO Theme Pages */}
      <Route path="/jogo-do-impostor/temas/disney">
        {() => <ThemePage themeSlug="disney" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/clash-royale">
        {() => <ThemePage themeSlug="clash-royale" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/valorant">
        {() => <ThemePage themeSlug="valorant" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/natal">
        {() => <ThemePage themeSlug="natal" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/animes">
        {() => <ThemePage themeSlug="animes" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/herois">
        {() => <ThemePage themeSlug="herois" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/stranger-things">
        {() => <ThemePage themeSlug="stranger-things" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/futebol">
        {() => <ThemePage themeSlug="futebol" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/classico">
        {() => <ThemePage themeSlug="classico" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/fortnite">
        {() => <ThemePage themeSlug="fortnite" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/free-fire">
        {() => <ThemePage themeSlug="free-fire" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/brawl-stars">
        {() => <ThemePage themeSlug="brawl-stars" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/pokemon">
        {() => <ThemePage themeSlug="pokemon" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/god-of-war">
        {() => <ThemePage themeSlug="god-of-war" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/kpop">
        {() => <ThemePage themeSlug="kpop" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/bts">
        {() => <ThemePage themeSlug="bts" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/harry-potter">
        {() => <ThemePage themeSlug="harry-potter" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/star-wars">
        {() => <ThemePage themeSlug="star-wars" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/the-walking-dead">
        {() => <ThemePage themeSlug="the-walking-dead" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/la-casa-de-papel">
        {() => <ThemePage themeSlug="la-casa-de-papel" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/the-boys">
        {() => <ThemePage themeSlug="the-boys" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/game-of-thrones">
        {() => <ThemePage themeSlug="game-of-thrones" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/round-6">
        {() => <ThemePage themeSlug="round-6" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/one-piece">
        {() => <ThemePage themeSlug="one-piece" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/attack-on-titan">
        {() => <ThemePage themeSlug="attack-on-titan" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/jujutsu-kaisen">
        {() => <ThemePage themeSlug="jujutsu-kaisen" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/demon-slayer">
        {() => <ThemePage themeSlug="demon-slayer" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/my-hero-academia">
        {() => <ThemePage themeSlug="my-hero-academia" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/tokyo-ghoul">
        {() => <ThemePage themeSlug="tokyo-ghoul" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/chainsaw-man">
        {() => <ThemePage themeSlug="chainsaw-man" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/roblox">
        {() => <ThemePage themeSlug="roblox" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/supernatural">
        {() => <ThemePage themeSlug="supernatural" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/dragon-ball">
        {() => <ThemePage themeSlug="dragon-ball" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/naruto">
        {() => <ThemePage themeSlug="naruto" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/bandas-de-rock">
        {() => <ThemePage themeSlug="bandas-de-rock" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/minecraft">
        {() => <ThemePage themeSlug="minecraft" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/gta">
        {() => <ThemePage themeSlug="gta" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/fnaf">
        {() => <ThemePage themeSlug="fnaf" />}
      </Route>
      <Route path="/jogo-do-impostor/temas/super-herois">
        {() => <ThemePage themeSlug="super-herois" />}
      </Route>

      <Route component={NotFound} />
    </Switch>
    </Suspense>
  );
}

function FeedbackController() {
  if (isNativeApp()) return null;
  const { showFeedback, dismiss, markDone } = useFeedback();

  if (!showFeedback) return null;
  return <FeedbackPopup onDismiss={dismiss} onDone={markDone} />;
}

function GlobalLobbyInactivityGuard() {
  const impostor = useGameStore();
  const drawing = useDrawingGameStore();
  const desafio = useDesafioStore();
  const aproximacao = useAproximacaoStore();
  const rankMaster = useRankMasterStore();
  const respostas = useRCGameStore();

  const candidate =
    (impostor.room && (impostor.status === "lobby" || impostor.room.status === "waiting") ? impostor : null) ||
    (drawing.room && ["lobby", "themeSelect"].includes(drawing.phase) ? drawing : null) ||
    (desafio.room && desafio.status === "lobby" ? desafio : null) ||
    (aproximacao.room && aproximacao.phase === "lobby" ? aproximacao : null) ||
    (rankMaster.room && rankMaster.phase === "lobby" ? rankMaster : null) ||
    (respostas.room && ["lobby", "themeSelect"].includes(respostas.phase) ? respostas : null);

  const expire = () => {
    candidate?.leaveGame();
    window.location.assign("/");
  };

  return <LobbyInactivityGuard active={Boolean(candidate)} onExpire={expire} />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <VersionManager />
          <SessionTracker />
          <NativeAdBlocker />
          <NativeHomeButton />
          <GlobalLobbyInactivityGuard />
          <AppRouter />
          <FeedbackController />
          <Toaster />
        </LanguageProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
