export type Profession = 'dentist' | 'salon' | 'race' | 'trauma' | 'ent' | 'skin' | 'optics' | 'beauty';

const FACES: Record<Profession, { title: [string, string]; slogan: string; mascot: string; gags: readonly string[]; names: [string, string]; levels: [string, string, string] }> = {
  dentist: {
    title: ['Dr.', 'Wackelzahn'], slogan: 'Die verrückteste Praxis der Stadt', mascot: 'Wackelzahn antippen',
    gags: ['Hatschi!', 'Das kitzelt!', 'Ich wackle nur ein bisschen!', 'Hast du heute schon geputzt?', 'Aaaaah!'],
    names: ['Dr. Bohrwurm', 'Dr. Zahnfee'], levels: ['Nur was du gerade brauchst', 'Das richtige Tablett kommt', 'Finde selbst heraus, was hilft'],
  },
  salon: {
    title: ['Salon', 'Wackelschopf'], slogan: 'Der haarsträubendste Salon der Stadt', mascot: 'Schere antippen',
    gags: ['Schnipp!', 'Schnapp!', 'Wer hat an der Locke gedreht?', 'Heute schon gekämmt?', 'Locker bleiben!'],
    names: ['Schnippel', 'Lockenkopf'], levels: ['Nur was du gerade brauchst', 'Das richtige Tablett kommt', 'Mehr Wünsche, weniger Tipps'],
  },
  trauma: {
    title: ['Notaufnahme', 'Aua'], slogan: 'Hier wird jedes Wehwehchen wieder heil', mascot: 'Gipsbein antippen',
    gags: ['Autsch!', 'Unterschreib auf mir!', 'Hals- und Beinbruch!', 'Tatütata!', 'Ich hab gewackelt, nicht du!'],
    names: ['Dr. Gipsbein', 'Dr. Pflaster'], levels: ['Nur was du gerade brauchst', 'Nur passende Werkzeuge', 'Mehr Wehwehchen, weniger Tipps'],
  },
  ent: {
    title: ['Dr.', 'Popelkönig'], slogan: 'Hals, Nase, Ohren und ein Bergwerk', mascot: 'Nase antippen',
    gags: ['Hatschi!', 'Wie bitte?', 'Nase voll? Hierher!', 'Nicht bohren, das ist mein Beruf!', 'Immer der Nase nach!'],
    names: ['Dr. Popel', 'Dr. Trommelfell'], levels: ['Nur was du gerade brauchst', 'Nur passende Werkzeuge', 'Mehr Beschwerden, weniger Tipps'],
  },
  skin: {
    title: ['Dr.', 'Plopp'], slogan: 'Hier geht alles unter die Lupe', mascot: 'Pickel antippen',
    gags: ['Plopp!', 'Nicht drücken! Doch, du darfst.', 'Bin ich schon reif?', 'Bitte eincremen!', 'Ich krieg Gänsehaut!'],
    names: ['Dr. Plopp', 'Dr. Pustel'], levels: ['Nur was du gerade brauchst', 'Nur passende Werkzeuge', 'Mehr Hautsachen, weniger Tipps'],
  },
  optics: {
    title: ['Augen-', 'Werkstatt'], slogan: 'Hier blickt jeder durch', mascot: 'Brille antippen',
    gags: ['Scharf!', 'Wer hat meine Brille gesehen?', 'Ich seh dich doppelt!', 'Zwinker!', 'Bitte einmal blinzeln!'],
    names: ['Dr. Adlerauge', 'Dr. Brillenschlange'], levels: ['Nur was du gerade brauchst', 'Nur passende Geräte', 'Mehr Wünsche, weniger Tipps'],
  },
  beauty: {
    title: ['Dr.', 'Knautsch'], slogan: 'Salon für neue Nasen. Umtausch jederzeit.', mascot: 'Schnute antippen',
    gags: ['Ich sehe überrascht aus? Das bleibt so.', 'Heute zwei Nasen zum Preis von zwei!', 'Bitte recht straff!', 'Ich bin ein Original. Von dreien.', 'Die Beratung ist gratis. Das Zuhören kostet.'],
    names: ['Dr. Knautsch', 'Dr. Straff'], levels: ['Nur was du gerade brauchst', 'Nur passende Geräte', 'Mehr Wünsche, weniger Tipps'],
  },
  race: {
    title: ['Ass', 'Zero'], slogan: 'Das Rennen von hinten nach vorn', mascot: 'Kamera antippen',
    gags: ['Licht an!', 'Bitte lächeln!', 'Riecht ihr das auch?', 'Immer dem Darm nach!', 'Pups-Turbo!'],
    names: ['Turbo-Po', 'Flitzedarm'], levels: ['Nur was du gerade brauchst', 'Gemütlich mit viel Platz', 'Schneller, enger, mehr Polypen'],
  },
};

/** The choice of the profession on the title page, with the mascot that belongs to it. */
export function setupProfessions(changed: (chosen: Profession) => void): void {
  const group = document.getElementById('profession')!;
  const mascot = document.getElementById('mascot')!;
  const gag = document.getElementById('gag')!;
  const heading = document.querySelector('#title h1')!;
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('button')];
  let current: Profession = 'dentist';
  let next = 0;
  for (const button of buttons) button.addEventListener('click', () => {
    current = button.dataset.profession as Profession;
    next = 0;
    const face = FACES[current];
    for (const other of buttons) other.setAttribute('aria-checked', String(other === button));
    heading.replaceChildren(Object.assign(document.createElement('span'), { textContent: face.title[0] }), `${face.title[0].endsWith('-') ? '' : ' '}${face.title[1]}`);
    heading.classList.toggle('long', face.title.join(' ').length > 14);
    document.getElementById('slogan')!.textContent = face.slogan;
    mascot.setAttribute('aria-label', face.mascot);
    mascot.classList.remove('poke');
    for (const drawing of mascot.querySelectorAll('svg')) drawing.toggleAttribute('hidden', !drawing.classList.contains(current));
    // Book and album belong to the dentist.
    document.getElementById('title')!.dataset.profession = current;
    document.querySelectorAll<HTMLInputElement>('#names input').forEach((input, i) => { input.placeholder = face.names[i]!; });
    document.querySelectorAll('#level button span').forEach((text, i) => { text.textContent = face.levels[i]!; });
    changed(current);
  });
  mascot.addEventListener('click', () => {
    const { gags } = FACES[current];
    gag.textContent = gags[next++ % gags.length]!;
    mascot.classList.remove('poke');
    void mascot.offsetWidth; // restarts the animation
    mascot.classList.add('poke');
  });
}
