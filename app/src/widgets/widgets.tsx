'use no memo';
// Home screen widgets. These aren't normal React components: Android draws them as a picture,
// so there are no hooks, no ticking countdowns and only the library's own building blocks.
import { FlexWidget, ImageWidget, OverlapWidget, TextWidget, type WidgetInfo } from 'react-native-android-widget';

import { isAddOn } from '@/lib/live';
import { ART, C, F, STORE_NAMES } from '@/lib/theme';
import { endLabel, roughlyLeft, URGENT_MS } from '@/lib/time';
import type { Game } from '@/lib/types';

/** `games` are live and unclaimed, in the app's order: full games before add-ons, soonest first. `all-claimed` and `offline` explain an empty list. */
export type WidgetData = { games: Game[]; state: 'ok' | 'none' | 'all-claimed' | 'offline' };

type Size = Pick<WidgetInfo, 'width' | 'height' | 'screenInfo'>;

const RADIUS = 22;
const PAD = 12;
const GAP = 8;
const LEFT = 'flex-start';
// Used twice, on the cover and behind the text, so titles stay readable over busy art.
const FADE = { from: 'rgba(10, 11, 14, 0)', to: 'rgba(10, 11, 14, 0.94)', orientation: 'TOP_BOTTOM' } as const;

const EMPTY = {
  none: ['Nothing free right now', "We'll keep looking"],
  'all-claimed': ['All claimed', "You've got everything that's free"],
  offline: ["Couldn't load games", 'Tap to open SteamSnag'],
  ok: ['', ''],
} as const;

export function renderWidget(name: string, data: WidgetData, size: Size, now = Date.now()) {
  if (!data.games.length) return <Empty state={data.state} />;
  return name === 'EndingSoon' ? <EndingSoon games={data.games} size={size} now={now} /> : <FreeNow games={data.games} size={size} now={now} />;
}

const endTime = (g: Game) => (g.endsAt ? new Date(g.endsAt).getTime() : Infinity);
const openGame = (g: Game) => ({ clickAction: 'OPEN_URI', clickActionData: { uri: `steamsnag://game/${encodeURIComponent(g.id)}` } });

function left(g: Game, now: number) {
  if (!g.endsAt) return { text: 'Limited time', color: C.amber };
  const ms = endTime(g) - now;
  return { text: roughlyLeft(ms), color: ms < URGENT_MS ? C.coral : C.amber };
}

// Widgets download pictures again on every refresh, and Epic's originals are up to 3 MB, so ask for a small one.
function smallImage(g: Game) {
  if (!g.image) return null;
  const small = g.image.includes('epicgames.com') && !g.image.includes('?') ? `${g.image}?w=640&h=360&resize=1` : g.image;
  return small as `https:${string}`;
}

function Cover({ game, width, height, radius }: { game: Game; width: number; height: number; radius: number }) {
  const image = smallImage(game);
  const [top, , base] = ART[game.store] ?? ART.steam;
  const box = { width, height, borderRadius: radius };
  return (
    <OverlapWidget style={{ ...box, overflow: 'hidden', backgroundGradient: { from: top as `#${string}`, to: base as `#${string}`, orientation: 'TR_BL' } }}>
      {image ? (
        // The library stretches to these numbers before cropping, so they must match the picture's real shape.
        <ImageWidget image={image} imageWidth={width} imageHeight={Math.round(width / (game.store === 'steam' ? 460 / 215 : 16 / 9))} resizeMode="cover" style={{ width, height }} />
      ) : null}
      <FlexWidget style={{ width, height, backgroundGradient: FADE }} />
    </OverlapWidget>
  );
}

function EndingSoon({ games, size, now }: { games: Game[]; size: Size; now: number }) {
  const [game] = games;
  const { width, height } = size;
  const time = left(game, now);
  const roomy = height >= 130 * size.screenInfo.fontScale;
  return (
    <OverlapWidget
      {...openGame(game)}
      accessibilityLabel={`${game.title}, free on ${STORE_NAMES[game.store]}, ${time.text}`}
      style={{ width: 'match_parent', height: 'match_parent', borderRadius: RADIUS, overflow: 'hidden', backgroundColor: C.ground }}>
      <Cover game={game} width={width} height={height} radius={RADIUS} />
      <FlexWidget style={{ width: 'match_parent', height: 'match_parent', padding: 14, borderRadius: RADIUS, backgroundGradient: FADE, justifyContent: roomy ? 'space-between' : 'flex-end', alignItems: LEFT }}>
        {roomy ? (
          <TextWidget
            text={`${isAddOn(game) ? 'Free add-on' : 'Free'} on ${STORE_NAMES[game.store]}`}
            maxLines={1}
            style={{ fontFamily: F.textSemi, fontSize: 11, color: C.lime, backgroundColor: 'rgba(10, 11, 14, 0.82)', borderRadius: 11, paddingHorizontal: 9, paddingVertical: 4 }}
          />
        ) : null}
        <FlexWidget style={{ width: 'match_parent' }}>
          <TextWidget text={game.title} maxLines={roomy ? 2 : 1} truncate="END" style={{ fontFamily: F.display, fontSize: 17, color: C.text }} />
          <TextWidget text={time.text} maxLines={1} style={{ fontFamily: F.textSemi, fontSize: 13, color: time.color, marginTop: 3 }} />
          {roomy && game.endsAt ? (
            <TextWidget text={`Until ${endLabel(game.endsAt)}`} maxLines={1} truncate="END" style={{ fontFamily: F.text, fontSize: 11, color: C.muted, marginTop: 2 }} />
          ) : null}
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}

function FreeNow({ games, size, now }: { games: Game[]; size: Size; now: number }) {
  const scale = Math.max(1, size.screenInfo.fontScale);
  const header = Math.round(26 * scale);
  const w = size.width - PAD * 2;
  const h = size.height - PAD * 2 - header;
  // As many covers as fit; making the widget bigger shows more.
  const fitCols = Math.max(1, Math.floor((w + GAP) / (130 + GAP)));
  const fitRows = Math.max(1, Math.floor((h + GAP) / (62 * scale + GAP)));
  const shown = games.slice(0, fitCols * fitRows);
  const cols = Math.min(fitCols, shown.length);
  const rows = Math.ceil(shown.length / cols);
  const cellW = Math.floor((w - GAP * (cols - 1)) / cols);
  const cellH = Math.floor((h - GAP * (rows - 1)) / rows);
  const more = games.length - shown.length;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={`${games.length} free ${games.length === 1 ? 'game' : 'games'} right now`}
      style={{ width: 'match_parent', height: 'match_parent', padding: PAD, borderRadius: RADIUS, backgroundColor: C.ground }}>
      <FlexWidget style={{ width: 'match_parent', height: header, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        <TextWidget text="Free right now" maxLines={1} style={{ fontFamily: F.display, fontSize: 14, color: C.text }} />
        <TextWidget text={more > 0 ? `+${more} more` : ''} maxLines={1} style={{ fontFamily: F.textMedium, fontSize: 12, color: C.lime }} />
      </FlexWidget>
      {Array.from({ length: rows }, (_, r) => (
        <FlexWidget key={r} style={{ flexDirection: 'row', marginTop: r ? GAP : 0 }}>
          {shown.slice(r * cols, (r + 1) * cols).map((g, i) => {
            const time = left(g, now);
            return (
              <OverlapWidget
                key={g.id}
                {...openGame(g)}
                accessibilityLabel={`${g.title}, ${time.text}`}
                style={{ width: cellW, height: cellH, marginLeft: i ? GAP : 0 }}>
                <Cover game={g} width={cellW} height={cellH} radius={12} />
                <FlexWidget style={{ width: cellW, height: cellH, padding: 8, borderRadius: 12, backgroundGradient: FADE, justifyContent: 'flex-end', alignItems: LEFT }}>
                  <TextWidget text={g.title} maxLines={1} truncate="END" style={{ fontFamily: F.textSemi, fontSize: 12, color: C.text }} />
                  <TextWidget text={time.text} maxLines={1} style={{ fontFamily: F.textMedium, fontSize: 11, color: time.color }} />
                </FlexWidget>
              </OverlapWidget>
            );
          })}
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}

function Empty({ state }: { state: WidgetData['state'] }) {
  const [title, sub] = EMPTY[state];
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={`${title}. ${sub}`}
      style={{ width: 'match_parent', height: 'match_parent', padding: 14, borderRadius: RADIUS, backgroundColor: C.ground, justifyContent: 'center', alignItems: 'center' }}>
      <TextWidget text={title} style={{ fontFamily: F.display, fontSize: 15, color: C.text, textAlign: 'center' }} />
      <TextWidget text={sub} style={{ fontFamily: F.text, fontSize: 12, color: C.muted, textAlign: 'center', marginTop: 4 }} />
    </FlexWidget>
  );
}
