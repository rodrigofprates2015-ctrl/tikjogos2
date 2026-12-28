import { useEffect, useRef, useState } from "react";
import { X, ChevronUp } from "lucide-react";
import { isNativeApp } from "@/lib/nativeApp";

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

interface AdSenseProps {
  className?: string;
  slot: string;
  format?: string;
  layout?: string;
  layoutKey?: string;
  responsive?: boolean;
}

const AdSenseBlock = ({ 
  className = "", 
  slot, 
  format = "auto", 
  layout, 
  layoutKey, 
  responsive = true 
}: AdSenseProps) => {
  const nativeApp = isNativeApp();
  const adRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (nativeApp) return;
    if (pushed.current) return;
    
    const timer = setTimeout(() => {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("AdSense push error:", e);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [nativeApp]);

  if (nativeApp) return null;

  return (
    <div className={`adsense-container my-8 overflow-hidden flex justify-center ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: "block", minWidth: "250px" }}
        data-ad-client="ca-pub-9927561573478881"
        data-ad-slot={slot}
        data-ad-format={format}
        data-ad-layout={layout}
        data-ad-layout-key={layoutKey}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  );
};

export const BlogAd = () => (
  <AdSenseBlock 
    slot="2913946988" 
    layout="in-article" 
    format="fluid" 
    className="blog-ad"
  />
);

export const OutrosJogosAd = () => (
  <AdSenseBlock 
    slot="4766433750" 
    layoutKey="-fg+b+v-54+5s" 
    format="fluid" 
    className="outros-jogos-ad"
  />
);

export const DisplayAd = ({ className, format = "auto" }: { className?: string; format?: "auto" | "horizontal" | "vertical" | "rectangle" }) => (
  <AdSenseBlock 
    slot="7536067322" 
    format={format} 
    className={className}
  />
);

// Anúncios laterais verticais fixos (300x600).
// Só monta no DOM em telas >= 1536px (2xl). Em mobile/tablet não renderiza
// nada — evita que push() seja chamado em <ins> ocultos por CSS, o que
// consumiria slots da fila e impediria outros anúncios de carregar.
export const SideAds = ({ minWidth = 1536 }: { minWidth?: number }) => {
  const [hasSpace, setHasSpace] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${minWidth}px)`);
    const update = () => setHasSpace(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [minWidth]);
  if (!hasSpace || isNativeApp()) return null;

  return <SideAdsInner />;
};

function SideAdsInner() {
  const leftInsRef = useRef<HTMLModElement>(null);
  const rightInsRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    try {
      if (leftInsRef.current && !leftInsRef.current.dataset.adsbygoogleStatus) {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
      if (rightInsRef.current && !rightInsRef.current.dataset.adsbygoogleStatus) {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch (e) {
      console.error("SideAds push error:", e);
    }
  }, []);

  return (
    <>
      <div className="fixed left-0 top-1/2 -translate-y-1/2 z-40">
        <ins
          ref={leftInsRef}
          className="adsbygoogle"
          style={{ display: "block", width: "300px", height: "600px" }}
          data-ad-client="ca-pub-9927561573478881"
          data-ad-slot="7536067322"
          data-ad-format="vertical"
        />
      </div>
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40">
        <ins
          ref={rightInsRef}
          className="adsbygoogle"
          style={{ display: "block", width: "300px", height: "600px" }}
          data-ad-client="ca-pub-9927561573478881"
          data-ad-slot="7536067322"
          data-ad-format="vertical"
        />
      </div>
    </>
  );
};

// Anúncio inferior com botão de esconder
export const BottomAd = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current || isMinimized) return;
    const timer = setTimeout(() => {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("BottomAd push error:", e);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [isMinimized]);

  if (!isVisible) return null;

  return (
    <div className={`web-ad-only fixed bottom-0 left-0 right-0 z-50 transition-transform duration-300 ${isMinimized ? "translate-y-full" : ""}`}>
      {/* Botão para mostrar quando minimizado */}
      {isMinimized && (
        <button
          onClick={() => setIsMinimized(false)}
          className="absolute -top-10 left-1/2 -translate-x-1/2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-t-lg flex items-center gap-2 text-sm font-bold"
        >
          <ChevronUp className="w-4 h-4" />
          Mostrar Anúncio
        </button>
      )}
      
      {/* Container do anúncio */}
      <div className="bg-[#1a1b2e] border-t-2 border-purple-500/30 p-2 relative">
        {/* Botão de fechar/minimizar */}
        <button
          onClick={() => setIsMinimized(true)}
          className="absolute -top-8 right-4 bg-slate-800 hover:bg-slate-700 text-white p-1.5 rounded-t-lg flex items-center gap-1 text-xs font-medium"
        >
          <X className="w-3 h-3" />
          Esconder
        </button>
        
        <div className="max-w-4xl mx-auto">
          <ins
            className="adsbygoogle"
            style={{ display: "block", height: "90px" }}
            data-ad-client="ca-pub-9927561573478881"
            data-ad-slot="7536067322"
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </div>
  );
};

// Anúncio de vídeo flutuante — canto inferior direito, somente desktop
export const BottomRightVideoAd = () => {
  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
  if (!isDesktop) return null;
  return <BottomRightVideoAdInner />;
};

function BottomRightVideoAdInner() {
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    const timer = setTimeout(() => {
      try {
        if (!insRef.current) return;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("BottomRightVideoAd error:", e);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ins
      ref={insRef}
      className="adsbygoogle"
      style={{ display: "inline-block", width: "300px", height: "250px", position: "fixed", bottom: "16px", right: "16px", zIndex: 50 }}
      data-ad-client="ca-pub-9927561573478881"
      data-ad-slot="7536067322"
      data-ad-format="rectangle"
      data-full-width-responsive="false"
    />
  );
}

// Banner horizontal compacto (320x50) — ideal para topo de página em mobile
export const TopBannerAd = () => {
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    const timer = setTimeout(() => {
      try {
        if (!insRef.current) return;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("TopBannerAd error:", e);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex justify-center my-3 overflow-hidden adsense-container">
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block", width: "320px", height: "50px" }}
        data-ad-client="ca-pub-9927561573478881"
        data-ad-slot="7536067322"
        data-ad-format="horizontal"
        data-full-width-responsive="false"
      />
    </div>
  );
};

// Retângulo in-article (300x250) — alto RPM, ideal dentro do conteúdo
export const InArticleAd = () => {
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    const timer = setTimeout(() => {
      try {
        if (!insRef.current) return;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("InArticleAd error:", e);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full my-6 overflow-hidden adsense-container">
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-9927561573478881"
        data-ad-slot="2913946988"
        data-ad-format="fluid"
        data-ad-layout="in-article"
      />
    </div>
  );
};

// Anchor ad — banner fixo no rodapé, apenas mobile (<768px)
// Segue as políticas do AdSense: botão fechar visível, z-index alto
export const AnchorMobileAd = () => {
  const [dismissed, setDismissed] = useState(false);
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current || dismissed) return;
    const timer = setTimeout(() => {
      try {
        if (!insRef.current) return;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("AnchorMobileAd error:", e);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [dismissed]);

  if (dismissed) return null;

  return (
    <div className="web-ad-only fixed bottom-0 left-0 right-0 z-[60] md:hidden">
      <div className="relative bg-[#0f172a] border-t border-slate-700/60 shadow-2xl">
        <button
          onClick={() => setDismissed(true)}
          aria-label="Fechar anúncio"
          className="absolute -top-7 right-2 bg-slate-800/90 text-slate-400 hover:text-white text-[10px] font-bold px-2 py-1 rounded-t-md border border-b-0 border-slate-700"
        >
          ✕ Fechar
        </button>
        <div className="flex justify-center py-1">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: "inline-block", width: "320px", height: "50px" }}
            data-ad-client="ca-pub-9927561573478881"
            data-ad-slot="7536067322"
            data-ad-format="horizontal"
            data-full-width-responsive="false"
          />
        </div>
      </div>
    </div>
  );
};

// Anúncio de resultado — exibido na tela de resultado após a partida
// Retângulo 300x250 (alto RPM) centralizado
export const ResultAd = () => {
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    const timer = setTimeout(() => {
      try {
        if (!insRef.current) return;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("ResultAd error:", e);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="tj-ad-frame my-3 flex w-full flex-col items-center gap-1 p-3">
      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Publicidade</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "inline-block", width: "300px", height: "250px" }}
        data-ad-client="ca-pub-9927561573478881"
        data-ad-slot="7536067322"
        data-ad-format="rectangle"
        data-full-width-responsive="false"
      />
    </div>
  );
};

// Anúncio responsivo para o lobby de espera
export const LobbyAd = () => {
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    const timer = setTimeout(() => {
      try {
        if (!insRef.current) return;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("LobbyAd error:", e);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="tj-ad-frame mt-5 flex w-full flex-col items-center gap-1 px-3 pb-3 pt-3">
      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Publicidade</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block", width: "100%", minHeight: "90px" }}
        data-ad-client="ca-pub-9927561573478881"
        data-ad-slot="2913946988"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};

// Anúncio fluido para o Blog
export const BlogFluidAd = ({ className }: { className?: string }) => {
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    const timer = setTimeout(() => {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushed.current = true;
      } catch (e) {
        console.error("BlogFluidAd push error:", e);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`adsense-container my-8 overflow-hidden ${className || ""}`}>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-format="fluid"
        data-ad-layout-key="-6t+ed+2i-1n-4w"
        data-ad-client="ca-pub-9927561573478881"
        data-ad-slot="9215812637"
      />
    </div>
  );
};
