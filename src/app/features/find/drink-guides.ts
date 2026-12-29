export interface GuideAnswer {
  question: string;
  answer: string;
}

/** Short guides to a drink, in the words that people type into a search box. Each answer makes sense on its own. */
export const drinkGuides: Readonly<Record<string, readonly GuideAnswer[]>> = {
  'flat-white': [
    {
      question: 'What is a flat white?',
      answer:
        'A double espresso with silky steamed milk and only a thin layer of foam. It comes in a small cup, usually 150 to 180 ml.',
    },
    {
      question: 'How does it taste?',
      answer:
        'Coffee first, milk second. The milk is smooth and a little sweet, and the small cup keeps the espresso strong.',
    },
    {
      question: 'Flat white or latte?',
      answer:
        'A latte has more milk and a bigger cup, so it is milder. Want to taste the coffee? Flat white. Want something longer and softer? Latte.',
    },
    {
      question: 'Flat white or cappuccino?',
      answer: 'The foam. A cappuccino has a thick, airy layer of it. A flat white has almost none.',
    },
    {
      question: 'Does it have more caffeine than a latte?',
      answer:
        'Only if it has more espresso. Many cafes use a double shot for both, and then the caffeine is the same. The flat white only tastes stronger.',
    },
    {
      question: 'Where does it come from?',
      answer: 'Australia and New Zealand both say it is theirs, and they have not settled it.',
    },
  ],
  latte: [
    {
      question: 'What is a latte?',
      answer:
        'Espresso with plenty of steamed milk and a thin layer of foam. It is the biggest and mildest of the classic milk coffees.',
    },
    {
      question: 'How does it taste?',
      answer:
        'Soft, milky and a little sweet, with the coffee in the background. A good place to start if black coffee is too much.',
    },
    {
      question: 'Latte or cappuccino?',
      answer:
        'A latte has more milk and little foam. A cappuccino has less milk and a lot of foam, so it feels lighter and tastes more of coffee.',
    },
    {
      question: 'Is a Spanish latte the same?',
      answer:
        'No. A Spanish latte is made with condensed milk, so it is much sweeter. A plain latte has no sugar unless you ask for it.',
    },
    {
      question: 'Hot or iced?',
      answer: 'Both work. Ice melts and thins the coffee, so drink an iced latte while it is cold.',
    },
    {
      question: 'What does the name mean?',
      answer:
        'It is short for caffè latte, Italian for coffee with milk. Order just a "latte" in Italy and you may get a glass of milk.',
    },
  ],
  cappuccino: [
    {
      question: 'What is a cappuccino?',
      answer: 'Espresso, steamed milk and a thick layer of foam, in one cup.',
    },
    {
      question: 'How does it taste?',
      answer:
        'The foam comes first, light and creamy. Then the coffee, which is stronger than in a latte because there is less milk.',
    },
    {
      question: 'How big should it be?',
      answer:
        'Smaller than most people think. The classic Italian one fills a cup of about 150 to 160 ml. Many cafes serve it much bigger, and then it is close to a latte with extra foam.',
    },
    {
      question: 'Cappuccino or flat white?',
      answer:
        'Both are small and strong. Choose a cappuccino for the foam, and a flat white for smooth milk.',
    },
    {
      question: 'What about the chocolate on top?',
      answer:
        'That is up to the cafe. The classic Italian cappuccino has none. If you do not want it, say so when you order.',
    },
  ],
  piccolo: [
    {
      question: 'What is a piccolo?',
      answer:
        'A ristretto, which is a shorter and sweeter shot of espresso, topped with silky milk in a small glass of about 100 ml. Piccolo is Italian for small, but the drink comes from Australia.',
    },
    {
      question: 'How does it taste?',
      answer:
        'Like the best few sips of a latte: sweet, creamy and full of coffee. Then it is gone.',
    },
    {
      question: 'Piccolo or cortado?',
      answer:
        'A cortado is about half coffee and half milk, so it is stronger. A piccolo has more milk for its coffee, so it is softer and sweeter.',
    },
    {
      question: 'Piccolo or magic?',
      answer:
        'Both start with a ristretto. A magic is the bigger one, with a double shot in a cup of about 160 ml. It comes from Melbourne.',
    },
    {
      question: 'When is it a good choice?',
      answer:
        "As a second coffee, when a full cup is too much. Or to taste how a cafe's beans go with milk.",
    },
  ],
  'dirty-latte': [
    {
      question: 'What is a dirty latte?',
      answer:
        'Hot espresso poured slowly over very cold milk, usually without ice. The coffee stays on top and sinks in dark streaks, which is where the name comes from. Many cafes just call it a dirty.',
    },
    {
      question: 'How does it taste?',
      answer:
        'It changes as you drink. The first sip is warm, strong coffee. The last is cold, sweet milk.',
    },
    {
      question: 'Should I stir it?',
      answer:
        'No. Drink it as it comes, and soon, while the top is still warm and the milk still cold.',
    },
    {
      question: 'Dirty latte or iced latte?',
      answer:
        'An iced latte is mixed, and has ice. A dirty has layers and usually no ice, so it is stronger and does not get watery.',
    },
    {
      question: 'Is it the same as a dirty matcha or a dirty chai?',
      answer: 'No. There, "dirty" means that a shot of espresso was added to a matcha or a chai.',
    },
    {
      question: 'Where does it come from?',
      answer:
        'Most people credit Bear Pond Espresso, a small coffee bar in Tokyo. Some say that it started in Thailand.',
    },
  ],
};
