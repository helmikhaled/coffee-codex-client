import { drinkTint } from '../find/glass-look';

/** All that a cup picture shows. Never the note, the price or a name. */
export interface CupPicture {
  drink: string;
  /** The slug of a drink on the list, for its colour. */
  slug: string | null;
  addOns: string;
  where: string;
  score: string;
  quickNotes: string;
}

const width = 1080;
const height = 1920;
const left = 90;
const ink = '#20130e';
const soft = 'rgb(32 19 14 / 0.74)';

/** Draws a tall picture for stories on this device. Apps cover the top and bottom, so little is there. */
export async function drawCup(cup: CupPicture, glass: SVGElement | null): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d')!;
  const font = (size: number, weight: number) => {
    paint.font = `${weight} ${size}px "Albert Sans", sans-serif`;
  };
  // Without a connection, the font of the device will do.
  await Promise.allSettled(
    [500, 600].map((weight) => document.fonts.load(`${weight} 40px "Albert Sans"`)),
  );

  paint.fillStyle = cup.slug ? drinkTint(cup.slug) : '#efe4da';
  paint.fillRect(0, 0, width, height);

  let y = 250;
  paint.fillStyle = ink;
  font(112, 500);
  paint.letterSpacing = '-4px';
  for (const line of wrap(paint, cup.drink, 2)) {
    paint.fillText(line, left, (y += 108));
  }
  paint.letterSpacing = '0px';
  paint.fillStyle = soft;
  font(42, 500);
  for (const line of cup.addOns ? wrap(paint, cup.addOns, 1) : []) {
    paint.fillText(line, left, (y += 68));
  }

  if (glass) {
    const image = await toImage(glass, 860);
    paint.drawImage(image, (width - image.width) / 2, 520);
  }

  paint.fillStyle = ink;
  font(300, 500);
  paint.letterSpacing = '-16px';
  paint.fillText(cup.score, left - 12, 1590);
  const right = left + paint.measureText(cup.score).width + 50;
  paint.letterSpacing = '0px';
  font(42, 600);
  const notes = cup.quickNotes ? wrap(paint, cup.quickNotes, 3, width - left - right) : [];
  notes.forEach((line, index) =>
    paint.fillText(line, right, 1582 - (notes.length - 1 - index) * 56),
  );
  font(46, 600);
  paint.fillText(wrap(paint, cup.where, 1)[0], left, 1678);
  paint.fillStyle = soft;
  font(40, 500);
  paint.fillText('coffeecodex.my', left, 1745);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  );
  if (!blob) {
    throw new Error('The picture could not be drawn.');
  }

  return new File([blob], 'coffee-codex.jpg', { type: 'image/jpeg' });
}

async function toImage(glass: SVGElement, tall: number): Promise<HTMLImageElement> {
  const copy = glass.cloneNode(true) as SVGElement;
  const [, , wide, high] = copy.getAttribute('viewBox')!.split(' ').map(Number);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String((tall * wide) / high));
  copy.setAttribute('height', String(tall));
  const image = new Image();
  const url = URL.createObjectURL(new Blob([copy.outerHTML], { type: 'image/svg+xml' }));
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Splits text into lines. The last one ends with "…" when there is more. */
function wrap(
  paint: CanvasRenderingContext2D,
  text: string,
  most: number,
  wide = width - 2 * left,
): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (!lines.at(-1) || paint.measureText(longer).width <= wide) {
      lines[lines.length - 1] = longer;
    } else {
      lines.push(word);
    }
  }

  const shown = lines.slice(0, most);
  let last = shown.at(-1)!;
  if (lines.length > most || paint.measureText(last).width > wide) {
    while (last && paint.measureText(`${last}…`).width > wide) {
      last = last.slice(0, -1).trimEnd();
    }
    shown[shown.length - 1] = `${last}…`;
  }
  return shown;
}
