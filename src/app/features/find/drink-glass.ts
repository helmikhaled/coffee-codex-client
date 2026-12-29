import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output, PLATFORM_ID, signal, untracked } from '@angular/core';
import { GlassLook, GlassShape, glassShapes, Pour } from './glass-look';

const table = 440;
const wall = 14;
const cubes = [
  { x: 128, y: -22, turn: -13 },
  { x: 196, y: -30, turn: 11 },
  { x: 158, y: 26, turn: 24 },
];
const bubbles = Array.from({ length: 16 }, (_, i) => ({ x: 122 + ((i * 47) % 156), y: 400 - ((i * 13) % 60), r: 1.4 + (i % 3) * 0.7, delay: `${-i * 0.43}s` }));
const emptyLook: GlassLook = { glass: 'tumbler', cupInMl: 230, ice: 0, isFizzy: false, added: '#ffffff', topping: null, slice: null, marks: null, pours: [[['#ffffff', 0], ['#ffffff', 0]]] };
const pearls = Array.from({ length: 19 }, (_, i) => ({ x: 128 + (i % 7) * 22 + (Math.floor(i / 7) % 2) * 11, up: 11 + Math.floor(i / 7) * 17 }));
const specks = Array.from({ length: 26 }, (_, i) => ({ across: Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.8, down: Math.sin(i * 2.4) * Math.sqrt(i / 26) * 7, r: 1.3 + (i % 3) * 0.6 }));
const slicePieces = Array.from({ length: 8 }, (_, i) => i * 45);
let count = 0;

/** One moment while going from one pour to the next. */
interface Frame {
  look: GlassLook;
  from: Pour;
  to: Pour;
  progress: number;
  isDone: boolean;
}

/** A glass that fills with the drink. Swiping over it asks for another drink. */
@Component({
  selector: 'app-drink-glass',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block touch-pan-y select-none',
    '(pointerdown)': 'startX = $event.clientX',
    '(pointerup)': 'endSwipe($event.clientX)',
  },
  styles: `
    .bubble { animation: rise 3.4s linear infinite; }
    @keyframes rise {
      0% { transform: translateY(0); opacity: 0; }
      15% { opacity: 0.8; }
      100% { transform: translateY(-190px); opacity: 0; }
    }
    .settle { animation: settle 0.45s ease-out; }
    @keyframes settle { from { transform: translateY(-26px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .bubble { animation: none; opacity: 0.5; } .settle { animation: none; } }
  `,
  template: `
    @let s = shape();
    <svg class="block h-full w-full overflow-visible" viewBox="0 0 400 480" preserveAspectRatio="xMidYMax meet" role="img" [attr.aria-label]="name()">
      <defs>
        <clipPath [attr.id]="id + 'in'"><path [attr.d]="s.inside" /></clipPath>
        <clipPath [attr.id]="id + 'out'"><path [attr.d]="s.outside" /></clipPath>
        @for (layer of s.layers; track $index) {
          @if (layer.mix) {
            <clipPath [attr.id]="id + 'below' + $index"><rect x="0" width="400" height="600" [attr.y]="layer.y" /></clipPath>
            <linearGradient [attr.id]="id + 'mix' + $index" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" [attr.stop-color]="layer.mix" /><stop offset=".45" [attr.stop-color]="layer.mix" stop-opacity=".85" /><stop offset="1" [attr.stop-color]="layer.mix" stop-opacity="0" />
            </linearGradient>
            <linearGradient [attr.id]="id + 'upper' + $index" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" [attr.stop-color]="layer.colour" /><stop offset=".5" [attr.stop-color]="layer.colour" /><stop offset="1" [attr.stop-color]="layer.colour" stop-opacity="0" />
            </linearGradient>
          }
        }
        <linearGradient [attr.id]="id + 'round'" x1="0" x2="1">
          <stop offset="0" stop-color="#1a0c06" stop-opacity=".34" /><stop offset=".16" stop-color="#1a0c06" stop-opacity=".04" /><stop offset=".3" stop-color="#fff" stop-opacity=".16" />
          <stop offset=".55" stop-color="#fff" stop-opacity="0" /><stop offset=".86" stop-color="#1a0c06" stop-opacity=".06" /><stop offset="1" stop-color="#1a0c06" stop-opacity=".36" />
        </linearGradient>
        <linearGradient [attr.id]="id + 'wall'" x1="0" x2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".75" /><stop offset=".07" stop-color="#fff" stop-opacity=".18" /><stop offset=".5" stop-color="#fff" stop-opacity=".07" />
          <stop offset=".93" stop-color="#fff" stop-opacity=".18" /><stop offset="1" stop-color="#fff" stop-opacity=".7" />
        </linearGradient>
        <linearGradient [attr.id]="id + 'foot'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".25" /><stop offset=".55" stop-color="#fff" stop-opacity=".75" /><stop offset="1" stop-color="#7b8a90" stop-opacity=".5" />
        </linearGradient>
        <linearGradient [attr.id]="id + 'cube'" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".72" /><stop offset=".5" stop-color="#fff" stop-opacity=".16" /><stop offset="1" stop-color="#fff" stop-opacity=".46" />
        </linearGradient>
        <radialGradient [attr.id]="id + 'shadow'"><stop offset="0" stop-color="#20130e" stop-opacity=".4" /><stop offset="1" stop-color="#20130e" stop-opacity="0" /></radialGradient>
        <filter [attr.id]="id + 'swirl'" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency=".013 .006" numOctaves="3" seed="8" />
          <feDisplacementMap in="SourceGraphic" [attr.scale]="95 * s.depth" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse cx="208" [attr.cy]="table + (s.isCup ? 10 : 0)" [attr.rx]="s.reach" ry="17" [attr.fill]="url('shadow')" />
      @if (s.isCup) {
        <ellipse cx="200" [attr.cy]="table - 2" [attr.rx]="s.rim + 26" ry="15" fill="#fff" fill-opacity=".55" stroke="#fff" stroke-opacity=".8" stroke-width="2" />
        <path fill="none" stroke="#fff" stroke-opacity=".72" stroke-width="13" [attr.d]="s.handle" />
      }
      @if (s.stem) {
        <path fill="#fff" fill-opacity=".5" [attr.d]="s.stem" />
        <ellipse cx="200" [attr.cy]="table - 5" rx="82" ry="9" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-opacity=".8" stroke-width="2" />
      }
      <g>
        <path [attr.d]="s.outside" [attr.fill]="url('wall')" />
        <g [attr.clip-path]="url('in')">
          <rect x="194" width="9" y="-38" rx="4" [attr.height]="s.stream" [attr.fill]="s.streamColour" />
          @for (layer of s.layers; track $index) {
            @if (layer.height > 0.4) {
              @if (layer.mix) {
                <g [attr.clip-path]="url('below' + $index)">
                  <g [attr.filter]="url('swirl')">
                    <rect x="-90" width="580" [attr.y]="layer.y" [attr.height]="layer.height + layer.swirl * 1.5" [attr.fill]="url('mix' + $index)" />
                    <rect x="-90" width="580" [attr.y]="layer.y" [attr.height]="layer.height + layer.swirl * 0.42" [attr.fill]="url('upper' + $index)" />
                  </g>
                </g>
              }
              <rect x="60" width="280" [attr.y]="layer.y" [attr.height]="layer.cover" [attr.fill]="layer.colour" [attr.fill-opacity]="s.isFizzy && $first ? 0.45 : 1" />
            }
          }
          @if (s.topping === 'pearls') {
            @for (pearl of pearls; track $index) {
              <circle r="9.5" fill="#24100a" stroke="#6b3a22" stroke-opacity=".7" stroke-width="1.5" [attr.cx]="pearl.x" [attr.cy]="s.bottom - pearl.up" />
            }
          }
          @if (s.topping === 'scoop') {
            <circle cx="200" r="54" fill="#f9edd3" [attr.cy]="s.scoop" />
            <path fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7" stroke-linecap="round" [attr.d]="'M166 ' + (s.scoop - 18) + ' Q176 ' + (s.scoop - 40) + ' 198 ' + (s.scoop - 42)" />
          }
          @for (cube of s.cubes; track $index) {
            <rect width="62" height="62" rx="12" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" [attr.x]="cube.x" [attr.y]="cube.y" [attr.fill]="url('cube')" [attr.transform]="cube.transform" />
          }
          @if (s.isFizzy && s.top < s.bottom - 32) {
            @for (bubble of bubbles; track $index) {
              <circle class="bubble" fill="#fff" [attr.cx]="bubble.x" [attr.cy]="bubble.y" [attr.r]="bubble.r" [style.animation-delay]="bubble.delay" />
            }
          }
          <rect [attr.x]="200 - s.surface" [attr.width]="2 * s.surface" [attr.y]="s.top" [attr.height]="s.bottom - s.top" [attr.fill]="url('round')" />
          @if (s.top < s.bottom - 1) {
            <ellipse cx="200" ry="11" [attr.cy]="s.top" [attr.rx]="s.surface" [attr.fill]="s.surfaceColour" />
            <ellipse cx="200" ry="8" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2" [attr.cy]="s.top + 1" [attr.rx]="s.surface - 9" />
          }
          @if (s.topping === 'powder' && s.isDone) {
            @for (speck of specks; track $index) {
              <circle fill="#5b2f1a" fill-opacity=".75" [attr.cx]="200 + speck.across * s.surface" [attr.cy]="s.top + speck.down" [attr.r]="speck.r" />
            }
          }
        </g>
        @if (s.topping === 'cream' && s.isDone) {
          <g class="settle" fill="#fdf8f0" stroke="#e5d8c6" stroke-width="2">
            <ellipse cx="200" rx="86" ry="26" [attr.cy]="s.brim - 8" /><ellipse cx="200" rx="64" ry="23" [attr.cy]="s.brim - 30" /><ellipse cx="202" rx="38" ry="19" [attr.cy]="s.brim - 50" />
            <path fill="none" stroke="#a5602c" stroke-width="5" stroke-linecap="round" [attr.d]="'M150 ' + (s.brim - 20) + ' Q200 ' + (s.brim + 4) + ' 240 ' + (s.brim - 26) + ' M176 ' + (s.brim - 46) + ' Q204 ' + (s.brim - 30) + ' 226 ' + (s.brim - 52)" />
          </g>
        }
        @if (s.slice; as slice) {
          <g [attr.transform]="'translate(' + (200 + s.rim - 12) + ' ' + (s.brim - 6) + ')'">
            <circle r="36" [attr.fill]="slice" /><circle r="30" fill="#fff6e0" /><circle r="27" [attr.fill]="slice" fill-opacity=".85" />
            @for (turn of slicePieces; track turn) {
              <path stroke="#fff6e0" stroke-width="2.5" d="M0 0 V-27" [attr.transform]="'rotate(' + turn + ')'" />
            }
          </g>
        }
        <g [attr.clip-path]="url('out')">
          <rect x="0" width="400" [attr.y]="s.bottom" [attr.height]="s.base" [attr.fill]="url('foot')" />
        </g>
        <ellipse cx="200" [attr.cy]="s.brim" [attr.rx]="s.rim" ry="13" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".85" stroke-width="2.5" />
        @if (s.band) {
          <path fill="none" stroke="#2f6b4f" stroke-opacity=".85" stroke-width="5" [attr.d]="s.band" />
        }
        <path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" [attr.d]="s.shine" />
        <path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" [attr.d]="s.shineRight" />
      </g>
      @if (hasMarks()) {
        @for (mark of s.marks; track mark.text) {
          <path stroke="currentColor" stroke-width="1.5" [attr.d]="mark.line" />
          <text class="text-[15px] font-semibold" fill="currentColor" [attr.y]="mark.y + 5">
            @for (line of mark.text.split(' + '); track line) {
              <tspan [attr.x]="mark.x" [attr.dy]="$first ? 0 : 19">{{ $first ? line : '+ ' + line }}</tspan>
            }
          </text>
        }
      }
    </svg>
  `,
})
export class DrinkGlass {
  /** Null while the drink loads, which leaves the glass empty. */
  readonly look = input.required<GlassLook | null>();
  readonly name = input.required<string>();
  /** The step to pour, or null for the finished drink. */
  readonly step = input<number | null>(null);
  readonly hasMarks = input(false);
  /** 1 for the next drink, -1 for the one before. */
  readonly swiped = output<1 | -1>();

  protected readonly id = `glass${count++}`;
  protected readonly bubbles = bubbles;
  protected readonly pearls = pearls;
  protected readonly specks = specks;
  protected readonly slicePieces = slicePieces;
  protected readonly table = table;
  protected startX: number | null = null;

  private readonly frame = signal<Frame>({ look: emptyLook, from: emptyLook.pours[0], to: emptyLook.pours[0], progress: 1, isDone: false });
  private readonly isInBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private request?: number;

  constructor() {
    let last: { look: GlassLook; step: number } | null = null;
    effect(() => {
      const look = this.look() ?? emptyLook;
      const step = Math.min(this.step() ?? look.pours.length - 1, look.pours.length - 1);
      const to = look.pours[step];
      const empty = to.map(([colour, , mix]) => [colour, 0, mix] as const);
      // A new drink is poured from the start. An earlier step is poured again from the one before it.
      const path =
        last?.look !== look ? [empty, ...look.pours.slice(0, step + 1)] : [step > last.step ? look.pours[last.step] : (look.pours[step - 1] ?? empty), to];
      last = { look, step };
      untracked(() => this.pour(look, path));
    });
    inject(DestroyRef).onDestroy(() => this.stopPouring());
  }

  protected url(part: string): string {
    return `url(#${this.id}${part})`;
  }

  protected endSwipe(x: number): void {
    const moved = this.startX === null ? 0 : x - this.startX;
    this.startX = null;
    if (Math.abs(moved) > 45) {
      this.swiped.emit(moved < 0 ? 1 : -1);
    }
  }

  private stopPouring(): void {
    if (this.request !== undefined) {
      cancelAnimationFrame(this.request);
    }
  }

  private pour(look: GlassLook, path: readonly Pour[]): void {
    this.stopPouring();
    const isStill = this.isInBrowser && (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true);
    const parts = path
      .slice(1)
      .map((to, index) => ({ from: path[index], to, ml: growth(path[index], to).reduce((sum, ml) => sum + ml, 0) }))
      .filter((part) => part.ml > 0);
    const end: Frame = { look, from: path.at(-2)!, to: path.at(-1)!, progress: 1, isDone: path.at(-1) === look.pours.at(-1) && look !== emptyLook };
    if (isStill || !parts.length) {
      this.frame.set(end);
      return;
    }

    // A page that is made during the build has the empty glass, and the app pours it.
    if (!this.isInBrowser) {
      this.frame.set({ ...parts[0], look, progress: 0, isDone: false });
      return;
    }

    let part = 0;
    let startedAt = performance.now();
    const next = (now: number) => {
      const { from, to, ml } = parts[part];
      const progress = Math.min(1, Math.max(0, now - startedAt) / (450 + ml * 11));
      if (progress === 1 && ++part === parts.length) {
        this.frame.set(end);
        return;
      }

      this.frame.set({ look, from, to, progress, isDone: false });
      startedAt = progress === 1 ? now : startedAt;
      this.request = requestAnimationFrame(next);
    };
    next(startedAt);
  }

  /** Everything the drawing needs at this moment. The lowest layer is poured first. */
  protected readonly shape = computed(() => {
    const { look, from, to, progress, isDone } = this.frame();
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - (2 - 2 * progress) ** 2 / 2;
    const grow = growth(from, to);
    let left = eased * grow.reduce((sum, ml) => sum + ml, 0);
    const done = grow.map((ml) => {
      const share = ml ? Math.min(1, left / ml) : 1;
      left = Math.max(0, left - ml);
      return share;
    });
    const glass = outline(glassShapes[look.glass]);
    const { bottom, depth } = glass;
    const px = (ml: number) => (ml / look.cupInMl) * 356 * depth * (look.ice ? 1.12 : 1);

    let top = bottom;
    let below = 0;
    const layers = to.map(([colour, ml, mix], i) => {
      const height = px(from[i][1] + (ml - from[i][1]) * (grow[i] ? done[i] : eased));
      top -= height;
      const swirl = mix ? Math.min(1, height / 40) * Math.min(105 * depth, below * 1.1) : 0;
      below = height;
      return {
        colour: from[i][1] ? blend(from[i][0], colour, done[i]) : colour,
        mix,
        y: top,
        height,
        swirl,
        cover: mix ? Math.min(height, 26) : height + 2,
      };
    });
    const surface = layers.filter((layer) => layer.height > 0.4).at(-1) ?? layers[0];
    const pouring = done.findIndex((share) => share < 1);
    const isPouring = progress > 0 && progress < 0.94;
    const isLayered = !!to.at(-1)![2];

    return {
      ...glass,
      isDone,
      isFizzy: look.isFizzy,
      topping: look === emptyLook ? null : look.topping,
      slice: isDone ? look.slice : null,
      layers,
      top,
      scoop: Math.min(top - 4, bottom - 54),
      surface: glass.halfAt(bottom - top),
      surfaceColour: surface.mix ? blend(surface.colour, surface.mix, 0.42) : surface.colour,
      stream: isPouring ? top + 44 : 0,
      streamColour: pouring < 0 ? surface.colour : from[pouring][1] && from[pouring][0] !== to[pouring][0] ? look.added : to[pouring][0],
      cubes: cubes.slice(0, look.ice).map(({ x, y, turn }) => {
        const at = Math.min(top + y, bottom - 62);
        return { x, y: at, transform: `rotate(${turn} ${x + 31} ${at + 31})` };
      }),
      marks:
        progress === 1 && look.marks
          ? look.marks
              .map((text, i) => ({ text, ml: to[i][1], at: layers[i].y + layers[i].height / 2 }))
              // An amount shows once all of it is in the glass.
              .filter((mark) => mark.text && mark.ml > 0.5 && (isLayered || isDone))
              .map((mark) => {
                const end = 206 + glass.rim;
                return { text: mark.text, x: end + 8, y: mark.at, line: `M${200 + glass.halfAt(bottom - mark.at)} ${mark.at} H${end}` };
              })
          : [],
    };
  });
}

/** The lines of a glass, standing on the table. */
function outline(shape: GlassShape) {
  const stem = shape.stem ?? 0;
  const foot = table - stem;
  const bottom = foot - shape.base;
  const brim = foot - shape.height;
  const inner = side(shape.rim - wall, Math.max(4, shape.foot - wall), shape.curve, bottom - brim);
  const outer = side(shape.rim, shape.foot, shape.curve, shape.height);
  const [left, right] = [200 - outer(shape.height * 0.8), 200 - outer(shape.height * 0.24)];
  const shine = (sign: 1 | -1, inset: number, from: number, to: number) =>
    'M' + [0, 0.25, 0.5, 0.75, 1].map((step) => (from + (to - from) * step) * (bottom - brim)).map((up) => `${200 + sign * (inner(up) - inset)} ${bottom - up}`).join(' L');
  const bandAt = shape.height * 0.8;

  return {
    bottom,
    brim,
    base: shape.base,
    rim: shape.rim,
    isCup: !!shape.isCup,
    /** 1 for the depth of the tumbler. */
    depth: (bottom - brim) / 372,
    halfAt: inner,
    reach: shape.isCup ? shape.rim + 50 : stem ? 110 : shape.foot + 88,
    inside: path(inner, bottom, bottom - brim, ' V-200 H' + (200 - inner(bottom - brim))),
    outside: path(outer, foot, shape.height),
    handle: `M${left} ${foot - shape.height * 0.8} C${left - 72} ${foot - shape.height * 0.86} ${left - 66} ${foot - shape.height * 0.2} ${right} ${foot - shape.height * 0.24}`,
    stem: stem ? `M190 ${foot - 4} L196 ${foot + 30} L195 ${table - 8} L205 ${table - 8} L204 ${foot + 30} L210 ${foot - 4}Z` : '',
    band: shape.hasBand ? `M${200 - outer(bandAt)} ${foot - bandAt} Q200 ${foot - bandAt + 22} ${200 + outer(bandAt)} ${foot - bandAt}` : '',
    shine: shine(-1, 14, 0.92, 0.2),
    shineRight: shine(1, 12, 0.87, 0.46),
  };
}

/** Half the width at a height above the bottom, with a rounded corner. */
function side(rim: number, foot: number, curve: number, height: number): (up: number) => number {
  const corner = Math.min(22, foot * 0.8);
  return (up) => {
    const half = foot + (rim - foot) * Math.min(1, Math.max(0, up / height)) ** curve;
    return up < corner ? half - corner + Math.sqrt(corner ** 2 - (corner - Math.max(0, up)) ** 2) : half;
  };
}

function path(half: (up: number) => number, foot: number, height: number, end = ''): string {
  // Closer together near the bottom, where it bends most.
  const ups = Array.from({ length: 25 }, (_, i) => (i / 24) ** 2 * height);
  const point = (up: number, sign: 1 | -1) => `${(200 + sign * half(up)).toFixed(1)} ${(foot - up).toFixed(1)}`;
  return `M${[...ups].reverse().map((up) => point(up, -1)).join(' L')} L${ups.map((up) => point(up, 1)).join(' L')}${end}Z`;
}

function growth(from: Pour, to: Pour): number[] {
  return to.map(([, ml], i) => Math.max(0, ml - from[i][1]));
}

function blend(from: string, to: string, share: number): string {
  const parts = (colour: string) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  const target = parts(to);
  return `#${parts(from).map((value, i) => Math.round(value + (target[i] - value) * share).toString(16).padStart(2, '0')).join('')}`;
}
