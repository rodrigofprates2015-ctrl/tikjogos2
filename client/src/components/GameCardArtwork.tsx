import "./game-card-artwork.css";

const suppliedArt = new Set(["impostor", "bomba", "cronometro"]);

export function GameCardArtwork({ id, logo, character }: {
  id: string;
  logo: string;
  character?: string;
}) {
  if (!character && suppliedArt.has(id)) {
    const base = `/game-cards/${id}`;
    return (
      <div className="tj-game-art" aria-hidden="true">
        <img src={`${base}-normal.png`} alt="" width={1200} height={1600} loading="lazy" decoding="async" />
        <img className="tj-game-art__color" src={`${base}-color.png`} alt="" width={1200} height={1600} loading="lazy" decoding="async" />
      </div>
    );
  }

  return (
    <div className={`tj-game-art tj-game-art--layered tj-game-art--${id}`} aria-hidden="true">
      {character && <img className="tj-game-art__character" src={character} alt="" loading="lazy" decoding="async" />}
      <div className="tj-game-art__ribbon">
        <img src={logo} alt="" loading="lazy" decoding="async" />
      </div>
    </div>
  );
}
