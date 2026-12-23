import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

type P = { size?: number; color?: string; strokeWidth?: number };

const base = (size: number, color: string, strokeWidth: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const GiftIcon = ({ size = 22, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M20 12v8H4v-8" />
    <Rect x={2} y={7} width={20} height={5} rx={1} />
    <Path d="M12 20V7M12 7H8a2.5 2.5 0 1 1 0-5c3 0 4 5 4 5zM12 7h4a2.5 2.5 0 1 0 0-5c-3 0-4 5-4 5z" />
  </Svg>
);

export const GridIcon = ({ size = 22, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Rect x={3} y={3} width={7} height={7} rx={2} />
    <Rect x={14} y={3} width={7} height={7} rx={2} />
    <Rect x={3} y={14} width={7} height={7} rx={2} />
    <Rect x={14} y={14} width={7} height={7} rx={2} />
  </Svg>
);

export const SlidersIcon = ({ size = 22, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" />
    <Circle cx={16} cy={6} r={2} />
    <Circle cx={10} cy={12} r={2} />
    <Circle cx={18} cy={18} r={2} />
  </Svg>
);

export const ShareIcon = ({ size = 20, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </Svg>
);

export const CheckIcon = ({ size = 20, color = '#fff', strokeWidth = 2.2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M5 12l5 5L20 7" />
  </Svg>
);

export const CloseIcon = ({ size = 18, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const ChevronRight = ({ size = 18, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M9 6l6 6-6 6" />
  </Svg>
);

export const ChevronLeft = ({ size = 20, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M15 6l-6 6 6 6" />
  </Svg>
);

export const ClockIcon = ({ size = 13, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Circle cx={12} cy={12} r={9} />
    <Path d="M12 7v5l3 2" />
  </Svg>
);

export const ExternalIcon = ({ size = 18, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Svg>
);

export const NoUserIcon = ({ size = 20, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Circle cx={12} cy={8} r={4} />
    <Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    <Path d="M3 3l18 18" />
  </Svg>
);

export const BellIcon = ({ size = 20, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <Path d="M10 21h4" />
  </Svg>
);

export const NoAdsIcon = ({ size = 20, color = '#fff', strokeWidth = 2 }: P) => (
  <Svg {...base(size, color, strokeWidth)}>
    <Rect x={3} y={5} width={18} height={14} rx={3} />
    <Path d="M3 5l18 14" />
  </Svg>
);

export const SnagMark = ({ size = 18, color = '#0E1503' }: { size?: number; color?: string }) => (
  <Svg {...base(size, color, 2.4)}>
    <Path d="M12 3v10M8 9l4 4 4-4M5 15v4h14v-4" />
  </Svg>
);

// The SteamSnag app mark: a glossy lime "S" that ends in a barbed hook.
// The PNG icons use the same shape; see tools/make-icons.mjs.
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="logoFill" gradientUnits="userSpaceOnUse" x1={0} y1={5} x2={0} y2={43}>
          <Stop offset="0" stopColor="#EAFFB5" />
          <Stop offset="1" stopColor="#A3DB32" />
        </LinearGradient>
      </Defs>
      <Path
        d="M31.27 12.84A7.2 7.2 0 1 0 24.5 22.5A9 9 0 1 1 15.5 31.5"
        fill="none"
        stroke="url(#logoFill)"
        strokeWidth={5.3}
        strokeLinecap="round"
      />
      <Path
        d="M14.9 24.4L21.6 32H14.7Z"
        fill="url(#logoFill)"
        stroke="url(#logoFill)"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
