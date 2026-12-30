import React, { useState } from 'react';
import { LandmarkMotif } from '../types/egyxos';

interface LandmarkArtworkProps {
  image?: string;
  motif: LandmarkMotif;
  alt: string;
  className?: string;
}

const LithographMotif: React.FC<{ motif: LandmarkMotif; title: string }> = ({
  motif,
  title,
}) => {
  const idBase = `lm-${motif}`;
  return (
    <svg
      viewBox="0 0 600 680"
      className="w-full h-full object-cover"
      role="img"
      aria-label={title}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${idBase}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8ba4ba" />
          <stop offset="52%" stopColor="#d9c6a4" />
          <stop offset="100%" stopColor="#b98f55" />
        </linearGradient>
        <linearGradient id={`${idBase}-dusk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4b5a6c" />
          <stop offset="55%" stopColor="#c5a474" />
          <stop offset="100%" stopColor="#6c4d2a" />
        </linearGradient>
        <linearGradient id={`${idBase}-sand`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2be7d" />
          <stop offset="100%" stopColor="#946631" />
        </linearGradient>
        <linearGradient id={`${idBase}-shade`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7a5328" />
          <stop offset="100%" stopColor="#35220e" />
        </linearGradient>
      </defs>

      <rect
        width="600"
        height="680"
        fill={
          motif === 'tomb' || motif === 'tower'
            ? `url(#${idBase}-dusk)`
            : `url(#${idBase}-sky)`
        }
      />

      {/* Soft desert sun halo */}
      <circle cx="430" cy="185" r="78" fill="#f7e3b6" opacity="0.52" />
      <circle cx="430" cy="185" r="46" fill="#fff2d2" opacity="0.65" />

      {/* Distant dunes / horizon */}
      <path
        d="M0,455 Q150,425 310,452 T600,438 L600,680 L0,680 Z"
        fill="#a37a45"
        opacity="0.7"
      />
      <path
        d="M0,515 Q200,492 380,520 T600,502 L600,680 L0,680 Z"
        fill="#5a3f22"
      />

      {motif === 'pyramid' && (
        <g>
          {/* Distant smaller pyramid */}
          <polygon points="140,468 45,515 160,515" fill={`url(#${idBase}-shade)`} />
          <polygon points="140,468 160,515 245,515" fill={`url(#${idBase}-sand)`} />
          {/* Great pyramid */}
          <polygon points="345,235 90,528 385,528" fill={`url(#${idBase}-shade)`} />
          <polygon points="345,235 385,528 575,528" fill={`url(#${idBase}-sand)`} />
          {/* Stepped limestone course lines */}
          {[285, 330, 375, 420, 465, 500].map((ly) => (
            <line
              key={ly}
              x1={345 - (ly - 235) * 0.87}
              y1={ly}
              x2={345 + (ly - 235) * 0.78}
              y2={ly}
              stroke="#2a1b0b"
              strokeOpacity="0.22"
              strokeWidth="2"
            />
          ))}
        </g>
      )}

      {motif === 'temple' && (
        <g>
          {/* Monumental pylon & hypostyle hall */}
          <rect x="65" y="295" width="470" height="230" fill="#8b6232" />
          <rect x="65" y="280" width="470" height="22" fill="#d9b272" />
          {[105, 175, 245, 315, 385, 455].map((cx) => (
            <g key={cx}>
              <rect x={cx} y="302" width="42" height="223" fill={`url(#${idBase}-sand)`} />
              <rect x={cx - 6} y="296" width="54" height="16" rx="4" fill="#c79b57" />
              <rect x={cx} y="302" width="12" height="223" fill="#4f3518" opacity="0.45" />
            </g>
          ))}
          <rect x="255" y="395" width="90" height="130" fill="#1e150b" opacity="0.88" />
        </g>
      )}

      {motif === 'obelisk' && (
        <g>
          <polygon points="300,115 270,165 330,165" fill="#f0c874" />
          <polygon points="270,165 300,165 308,528 258,528" fill={`url(#${idBase}-shade)`} />
          <polygon points="300,165 330,165 342,528 308,528" fill={`url(#${idBase}-sand)`} />
          <rect x="220" y="505" width="160" height="35" fill="#6d4c27" />
          {/* Engraved vertical register dots */}
          {[220, 265, 310, 355, 400, 445].map((oy) => (
            <rect key={oy} x="296" y={oy} width="8" height="22" fill="#2e1d0d" opacity="0.3" />
          ))}
        </g>
      )}

      {motif === 'citadel' && (
        <g>
          <path d="M0,555 Q300,515 600,555 L600,680 L0,680 Z" fill="#2d4c5c" />
          <rect x="120" y="350" width="360" height="175" fill={`url(#${idBase}-sand)`} />
          <rect x="95" y="295" width="100" height="230" fill={`url(#${idBase}-shade)`} />
          <rect x="405" y="295" width="100" height="230" fill={`url(#${idBase}-shade)`} />
          <rect x="235" y="255" width="130" height="270" fill={`url(#${idBase}-sand)`} />
          {[100, 130, 160, 245, 280, 315, 410, 440, 470].map((mx) => (
            <rect key={mx} x={mx} y={mx > 230 && mx < 360 ? 238 : 278} width="18" height="20" fill="#5b3e1f" />
          ))}
        </g>
      )}

      {motif === 'statue' && (
        <g>
          <polygon points="40,195 560,210 585,530 15,530" fill="#a87b44" />
          <polygon points="100,220 500,220 490,520 110,520" fill={`url(#${idBase}-shade)`} />
          {[155, 245, 345, 435].map((sx) => (
            <g key={sx}>
              <rect x={sx - 28} y="310" width="56" height="205" rx="8" fill={`url(#${idBase}-sand)`} />
              <circle cx={sx} cy="292" r="24" fill="#dfba79" />
              <polygon points={`${sx - 22},284 ${sx},246 ${sx + 22},284`} fill="#c69850" />
            </g>
          ))}
          <rect x="275" y="425" width="50" height="90" fill="#181109" />
        </g>
      )}

      {(motif === 'tomb' || motif === 'mountain' || motif === 'oasis' || motif === 'coast' || motif === 'mosque' || motif === 'museum' || motif === 'tower') && (
        <g>
          {/* dramatic cliff / architectural rock silhouette */}
          <path
            d="M0,445 L110,330 L225,365 L310,225 L415,320 L520,285 L600,395 L600,540 L0,540 Z"
            fill={`url(#${idBase}-shade)`}
          />
          <path
            d="M310,225 L415,320 L520,285 L600,395 L600,540 L310,540 Z"
            fill={`url(#${idBase}-sand)`}
            opacity="0.72"
          />
          {/* Carved tomb entrance portal */}
          <rect x="250" y="395" width="100" height="130" rx="6" fill="#140e07" />
          <path d="M235,395 L300,348 L365,395 Z" fill="#d9b272" />
          {motif === 'oasis' && (
            <path d="M0,565 Q300,520 600,565 L600,680 L0,680 Z" fill="#2c5864" />
          )}
          {motif === 'coast' && (
            <path d="M0,550 Q160,528 320,550 T600,540 L600,680 L0,680 Z" fill="#264c66" />
          )}
        </g>
      )}

      {/* Foreground warm atmospheric frame edge */}
      <rect
        x="0"
        y="0"
        width="600"
        height="680"
        fill="none"
        stroke="#0a0a0a"
        strokeOpacity="0.12"
        strokeWidth="2"
      />
    </svg>
  );
};

export const LandmarkArtwork: React.FC<LandmarkArtworkProps> = ({
  image,
  motif,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [image]);

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full overflow-hidden bg-[#d5bc92] ${className}`}>
      <LithographMotif motif={motif} title={alt} />
    </div>
  );
};
