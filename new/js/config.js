/**
 * UKSTAV SK — editable content of the new site.
 * Everything the owner may want to change lives here: texts, services, scenes, process, numbers.
 * Numbers set to null are NOT shown (no invented figures).
 * Projects come from ../projects.js (the same data as the current site and its admin panel).
 */
window.UK = {
  /* Folder that holds /images and projects.js relative to this page. Use '' once the site lives in the web root. */
  root: '../',

  company: {
    name: 'UKSTAV SLOVAKIA s. r. o.',
    address: 'Obchodná 559/37, 811 06 Bratislava – Staré Mesto',
    ico: '57 177 945',
    dic: '2122 599 974',
    icdph: 'SK2122599974',
    email: 'ukstav.sk@gmail.com',
    phones: [
      { name: 'Anatolij Porokhnavets', tel: '+421950405659', label: '+421 950 405 659' },
      { name: 'Mihajlo Kovač', tel: '+421951827835', label: '+421 951 827 835' },
    ],
  },

  /* Animated numbers. value: null → hidden. */
  stats: [
    { value: 15, suffix: '+', label: 'rokov skúseností vo vedení projektov' },
    { value: 120, suffix: '+', label: 'dokončených projektov' },
    { value: null, suffix: '', label: 'spokojných klientov' },
    { text: 'Bratislava a okolie', label: 'oblasť pôsobenia' },
  ],

  /* Hero slideshow + cinematic scenes: real photos of the house with the pool. */
  scenes: [
    { img: 'img/dom-1', title: 'Dom a vstup', text: 'Biela fasáda, škridlová strecha a dlažba pred domom.', place: 'Bratislava a okolie' },
    { img: 'img/dom-2', title: 'Záhrada', text: 'Rovný trávnik, bazén v pozadí a zadná časť domu.', place: 'Bratislava a okolie' },
    { img: 'img/dom-3', title: 'Terasa', text: 'Veľké presklenie do obývacej časti a dlažba okolo domu.', place: 'Bratislava a okolie' },
    { img: 'img/dom-4', title: 'Bazén a chodníky', text: 'Šľapáky v trávniku, obrubníky a okolie bazéna.', place: 'Bratislava a okolie' },
  ],

  /* Services — easy to edit. `projects` = ids from projects.js shown as references. */
  services: [
    { title: 'Domy na kľúč', img: 'img/svc-1', projects: ['project2'], text: 'Od základov po poschodia. Murovanie, betónové konštrukcie a schodiská — pevná hrubá stavba pripravená na dokončenie.' },
    { title: 'Rekonštrukcie bytov a domov', img: 'img/svc-2', projects: ['project5'], text: 'Kompletná modernizácia vrátane podláh, stien a rozvodov. Jasný postup od demontáže po odovzdanie.' },
    { title: 'Kúpeľne a obklady', img: 'img/svc-3', projects: ['project1', 'project8', 'project9'], text: 'Nové rozvody, skrytá inštalácia sanity, obklady a dlažby. Čisté detaily, ktoré vydržia.' },
    { title: 'Strechy a zateplenie', img: 'img/svc-4', projects: ['project3'], text: 'Výmena strešnej konštrukcie, nový krov a zateplenie domu.' },
    { title: 'Interiéry a dokončovacie práce', img: 'img/svc-5', projects: ['project10', 'project7'], text: 'Kuchyne, priestory na prácu aj oddych. Povrchy a detaily dotiahnuté do konca.' },
    { title: 'Dlažby, chodníky a okolie domu', img: 'img/svc-6', projects: ['project4', 'project6'], text: 'Chodníky okolo domu a bazéna, drenáž a odvod vody z terasy.' },
  ],

  /* Process */
  process: [
    { title: 'Konzultácia', img: 'img/proc-1', text: 'Zavoláte alebo pošlete požiadavku cez web. Prejdeme vaše želania a rozsah prác.' },
    { title: 'Cenová ponuka', img: 'img/proc-2', text: 'Výjazd na objekt, zameranie a technické posúdenie. Detailný rozpočet a zmluva s fixnou cenou.' },
    { title: 'Príprava realizácie', img: 'img/proc-3', text: 'Dohodneme materiály, termíny a postup prác tak, aby sa na stavbe nič nezdržiavalo.' },
    { title: 'Stavebné práce', img: 'img/proc-4', text: 'Realizácia podľa zmluvy s dôrazom na kvalitu, presnosť a bezpečnosť.' },
    { title: 'Odovzdanie projektu', img: 'img/proc-5', text: 'Odovzdanie diela s protokolom a zárukou.' },
  ],

  /* Cover photo for each project (portrait, optimised). Missing id → first photo of the project. */
  covers: {
    project1: 'img/cov-1', project2: 'img/cov-2', project3: 'img/cov-3', project4: 'img/cov-4', project5: 'img/cov-5',
    project6: 'img/cov-6', project7: 'img/cov-7', project8: 'img/cov-8', project9: 'img/cov-9', project10: 'img/cov-10',
  },

  /* Order the types in the contact form */
  workTypes: ['Dom na kľúč / hrubá stavba', 'Rekonštrukcia bytu alebo domu', 'Kúpeľňa a obklady', 'Strecha a zateplenie', 'Interiér a dokončovacie práce', 'Dlažby a okolie domu', 'Iné'],
};
