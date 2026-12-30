import React from 'react';
import { HieroglyphSign } from '../types/egyxos';

interface HieroglyphSvgProps {
  svgKey: HieroglyphSign['svgKey'];
  className?: string;
}

export const HieroglyphSvg: React.FC<HieroglyphSvgProps> = ({
  svgKey,
  className = 'w-14 h-14',
}) => {
  const stroke = '#0a0a0a';
  const fill = '#c39c60';
  const softFill = '#dfd0b4';

  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      fill="none"
      stroke={stroke}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {svgKey === 'ankh' && (
        <g>
          <path d="M40 38 C28 38 25 22 40 12 C55 22 52 38 40 38 Z" fill={fill} />
          <line x1="22" y1="42" x2="58" y2="42" strokeWidth="5.5" />
          <line x1="40" y1="38" x2="40" y2="68" strokeWidth="6" />
        </g>
      )}

      {svgKey === 'eye' && (
        <g>
          <path d="M12 36 Q40 16 68 36 Q40 52 12 36 Z" fill={softFill} />
          <circle cx="40" cy="36" r="7.5" fill={stroke} />
          <path d="M12 24 Q38 8 68 24" strokeWidth="3.5" />
          <path d="M42 48 L38 66" />
          <path d="M52 46 Q62 56 54 64 Q48 68 48 61" />
        </g>
      )}

      {svgKey === 'scarab' && (
        <g>
          <ellipse cx="40" cy="42" rx="14" ry="19" fill={fill} />
          <line x1="40" y1="29" x2="40" y2="61" />
          <path d="M26 30 L15 20 M26 42 L13 42 M27 54 L16 64" />
          <path d="M54 30 L65 20 M54 42 L67 42 M53 54 L64 64" />
          <path d="M33 23 Q40 12 47 23" fill={stroke} />
        </g>
      )}

      {svgKey === 'owl' && (
        <g>
          <path d="M28 22 Q40 12 52 22 L54 48 Q40 66 26 48 Z" fill={fill} />
          <circle cx="34" cy="27" r="4.5" fill={softFill} />
          <circle cx="46" cy="27" r="4.5" fill={softFill} />
          <circle cx="34" cy="27" r="1.6" fill={stroke} />
          <circle cx="46" cy="27" r="1.6" fill={stroke} />
          <path d="M40 31 L37 36 L43 36 Z" fill={stroke} />
          <path d="M32 60 L26 68 M48 60 L54 68" />
        </g>
      )}

      {svgKey === 'reed' && (
        <g>
          <path d="M38 68 L38 14 Q52 22 46 38 L38 40" fill={fill} />
          <line x1="38" y1="68" x2="38" y2="14" strokeWidth="4" />
        </g>
      )}

      {svgKey === 'water' && (
        <g>
          <path d="M10 40 L18 32 L26 40 L34 32 L42 40 L50 32 L58 40 L66 32 L70 36" strokeWidth="4" />
          <path d="M10 52 L18 44 L26 52 L34 44 L42 52 L50 44 L58 52 L66 44 L70 48" strokeWidth="2.5" stroke="#856536" />
        </g>
      )}

      {svgKey === 'sun' && (
        <g>
          <circle cx="40" cy="40" r="22" fill={fill} />
          <circle cx="40" cy="40" r="7" fill={stroke} />
        </g>
      )}

      {svgKey === 'house' && (
        <g>
          <path d="M16 18 H64 V62 H47 V54 H56 V26 H24 V54 H33 V62 H16 Z" fill={fill} />
        </g>
      )}

      {svgKey === 'vulture' && (
        <g>
          <path d="M24 62 L38 48 Q56 44 52 24 L42 18 L34 22 Q28 34 30 48 Z" fill={fill} />
          <path d="M52 24 L62 27 L52 30" />
          <path d="M36 52 L36 66 M44 48 L48 66" />
        </g>
      )}

      {svgKey === 'falcon' && (
        <g>
          <path d="M22 58 L38 42 Q56 38 54 20 Q44 12 34 20 Q28 30 30 44 Z" fill={fill} />
          <path d="M54 21 L61 25 L54 27" />
          <path d="M40 44 L36 66 M46 42 L50 66" />
          <path d="M28 66 H58" />
        </g>
      )}

      {svgKey === 'viper' && (
        <g>
          <path d="M14 50 Q28 42 40 48 Q54 54 64 42 Q66 35 58 34" strokeWidth="5.5" />
          <path d="M58 32 L54 22 M62 32 L66 22" strokeWidth="2.8" />
          <circle cx="59" cy="36" r="1.5" fill={stroke} />
        </g>
      )}

      {svgKey === 'basket' && (
        <g>
          <path d="M12 30 H68 Q62 60 40 60 Q18 60 12 30 Z" fill={fill} />
          <line x1="20" y1="44" x2="60" y2="44" strokeWidth="2.2" />
          <line x1="30" y1="30" x2="34" y2="59" strokeWidth="2.2" />
          <line x1="50" y1="30" x2="46" y2="59" strokeWidth="2.2" />
        </g>
      )}

      {svgKey === 'feather' && (
        <g>
          <path d="M36 68 L36 16 Q58 14 54 38 Q50 56 36 64 Z" fill={fill} />
          <path d="M26 68 H48" strokeWidth="3.5" />
        </g>
      )}

      {svgKey === 'legs' && (
        <g>
          <path d="M28 22 L38 40 L24 62 H16" strokeWidth="4.5" />
          <path d="M44 22 L48 44 L62 62 H52" strokeWidth="4.5" />
          <line x1="22" y1="22" x2="50" y2="22" strokeWidth="3" />
        </g>
      )}

      {svgKey === 'seated' && (
        <g>
          <circle cx="42" cy="18" r="7" fill={fill} />
          <path d="M32 32 H50 L48 48 H28 L24 66 H18" strokeWidth="4.5" />
          <path d="M44 48 L56 48 L58 66" strokeWidth="4.5" />
          <line x1="16" y1="66" x2="64" y2="66" strokeWidth="2.5" />
        </g>
      )}

      {svgKey === 'boat' && (
        <g>
          <path d="M10 38 Q22 58 40 58 Q58 58 70 38 Q56 48 40 48 Q24 48 10 38 Z" fill={fill} />
          <line x1="40" y1="48" x2="40" y2="18" strokeWidth="3.5" />
          <path d="M40 20 Q56 26 52 40 Q45 38 40 40 Z" fill={softFill} />
        </g>
      )}

      {svgKey === 'papyrus' && (
        <g>
          <rect x="16" y="28" width="48" height="22" rx="6" fill={softFill} />
          <ellipse cx="18" cy="39" rx="5" ry="11" fill={fill} />
          <ellipse cx="62" cy="39" rx="5" ry="11" fill={fill} />
          <line x1="40" y1="28" x2="40" y2="50" strokeWidth="4" />
          <circle cx="40" cy="39" r="3" fill={stroke} />
        </g>
      )}

      {svgKey === 'foot' && (
        <g>
          <path d="M28 16 H42 V48 L62 56 V64 H26 V16 Z" fill={fill} />
        </g>
      )}
    </svg>
  );
};
