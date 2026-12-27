import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Barevné osy jsou pevné: U žlutá, D bílá, F modrá, R červená, L oranžová, B zelená.
const FACE = {
  U: { axis: new THREE.Vector3(0, 1, 0), color: '#f1d32a', side: 'žlutá strana', position: 'nahoře' },
  D: { axis: new THREE.Vector3(0, -1, 0), color: '#f7f7f2', side: 'bílá strana', position: 'dole' },
  F: { axis: new THREE.Vector3(0, 0, 1), color: '#2456cd', side: 'modrá strana', position: 'vpředu' },
  B: { axis: new THREE.Vector3(0, 0, -1), color: '#159a5d', side: 'zelená strana', position: 'vzadu' },
  R: { axis: new THREE.Vector3(1, 0, 0), color: '#df3d40', side: 'červená strana', position: 'vpravo' },
  L: { axis: new THREE.Vector3(-1, 0, 0), color: '#f28a32', side: 'oranžová strana', position: 'vlevo' }
};
const PALETTE = {
  plastic: '#111820', outline: '#070b10',
  yellow: FACE.U.color, white: FACE.D.color, blue: FACE.F.color,
  green: FACE.B.color, red: FACE.R.color, orange: FACE.L.color
};

// Zápis tahů se používá pouze uvnitř dat. V rozhraní se ukazují názvy stran a šipky.
const parse = (items) => items.map(token => {
  const face = token[0];
  const suffix = token.slice(1);
  return { face, turns: suffix === '2' ? 2 : suffix === "'" ? -1 : 1 };
});
const invert = (moves) => [...moves].reverse().map(m => ({ face: m.face, turns: m.turns === 2 ? 2 : -m.turns }));
const seq = (items) => parse(items);
const repeat = (items, count) => Array.from({ length: count }, () => items).flat();

// A beginner-friendly adjacent top-edge swap. The camera may move around the cube,
// but the cube and its six fixed centre colours never rotate in world space.
const adjacentEdgeSwapBase = seq(['R', 'U', "R'", 'U', 'R', 'U2', "R'", 'U']);
const rotateAlgorithmAroundYellow = (moves, quarterTurns = 0) => {
  const ring = ['F', 'R', 'B', 'L'];
  return moves.map(move => ({
    ...move,
    face: ring.includes(move.face) ? ring[(ring.indexOf(move.face) + quarterTurns + 4) % 4] : move.face
  }));
};

const STAGES = [
  {
    title: 'Bílá kopretina',
    intro: 'Dostaň čtyři bílé hrany kolem žlutého středu. Druhou barvu každé hrany zatím neřeš. Pokud je místo, kam chceš bílou nálepku přesunout, už obsazené jinou bílou hranou, nejprve otoč žlutou horní stranou tak, aby se uvolnilo volné místo.',
    variants: [
      { focus: 'whiteEdges', title: 'Bílá nálepka dole', description: 'Najdi bílou hranu na spodní straně. Otoč její sousední boční stranu o půl otáčky a přesuň bílou nálepku nahoru k žlutému středu.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: [], moves: seq(['F2']), tip: 'Při půl otáčce se spodní bílá nálepka dostane na horní stranu.' },
      { focus: 'whiteEdges', title: 'Bílá nálepka na boku', description: 'Ukázková hrana má bílou nálepku na přední ploše. Otoč červenou pravou stranu tak, aby se bílá nálepka přesunula nahoru.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: seq(['R']), moves: seq(['R']), tip: 'Kostku nepřetáčej. Sleduj bílou nálepku na hraně mezi modrou a červenou stranou.' }
    ]
  },
  {
    title: 'Bílý kříž',
    intro: 'Po vytvoření bílé kopretiny srovnávej každou hranu zvlášť: otáčej žlutou horní stranou, dokud boční barva vybrané hrany nebude souhlasit se středem stejné barvy. Potom otoč příslušnou boční stranu o 180° a přesuň hranu dolů. Stejně postupuj se všemi čtyřmi hranami.',
    variants: [
      {
        focus: 'whiteCross',
        diagramSelection: 'white-cross-first-edge',
        title: 'Celý postup · čtyři hrany',
        description: 'Výchozí stav má všechny čtyři bílé hrany kolem žlutého středu. V běžném skládání srovnej vždy jednu hranu: otáčej žlutou horní stranou, dokud její boční barva nebude nad středem stejné barvy. Pak otoč odpovídající boční stranu o 180° a přesuň tuto hranu dolů. Opakuj pro zbývající hrany. Zobrazená animace ukazuje jeden konkrétní průchod.',
        orientation: 'Žlutá nahoře · čtyři bílé hrany kolem žlutého středu, boční barvy jsou záměrně rozházené.',
        setup: invert(seq(['U', 'F2', 'R2', 'B2', 'L2'])),
        moves: seq(['U', 'F2', 'R2', 'B2', 'L2']),
        moveGroups: [
          { start: 0, label: '1 / 5 · srovnej hrany žlutou stranou' },
          { start: 1, label: '2 / 5 · modro-bílá hrana' },
          { start: 2, label: '3 / 5 · červeno-bílá hrana' },
          { start: 3, label: '4 / 5 · zeleno-bílá hrana' },
          { start: 4, label: '5 / 5 · oranžovo-bílá hrana' }
        ],
        algorithm: 'Každou bílou hranu srovnej samostatně: otáčej žlutou horní stranou, dokud její druhá barva nebude lícovat s bočním středem. Potom otoč tuto boční stranu o 180°. Stejný postup opakuj pro každou ze čtyř hran.',
        tip: 'Není nutné otočit žlutou stranou vždy jen o stejný úhel. Otáčej jí podle polohy právě srovnávané hrany; cílem je vždy shoda její boční barvy se středem.'
      }
    ]
  },
  {
    title: 'Bílé rohy',
    intro: 'Najdi bílý roh a nejprve otáčej žlutou horní stranou tak, aby cílový roh ležel přímo naproti svému spodnímu slotu (nad ním). Potom podle směru bílé nálepky zvol příslušný algoritmus. Stejně postupuj u všech čtyř rohů.',
    variants: [
      {
        focus: 'whiteCorners',
        title: 'Bílá nálepka vpravo',
        description: 'Otoč žlutou horní stranou tak, aby cílový roh ležel přímo naproti svému spodnímu slotu (nad ním), na pracovní pozici vpředu-vpravo nahoře. Bílá nálepka míří doprava. Proveď vkládací čtyřtahový postup; podle potřeby ho zopakuj.',
        orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.',
        setup: invert(seq(['R', 'U', "R'", "U'"])),
        moves: seq(['R', 'U', "R'", "U'"]),
        tip: 'Opakováním se roh natočí a zapadne pod své tři odpovídající středy.'
      },
      {
        focus: 'whiteCorners',
        diagramSelection: 'white-corner-left',
        title: 'Bílá nálepka vlevo',
        description: 'Otoč žlutou horní stranou tak, aby cílový roh ležel přímo naproti svému spodnímu slotu (nad ním), na pracovní pozici vpředu-vlevo nahoře. Bílá nálepka míří doleva. Použij zrcadlový čtyřtahový postup z levé strany.',
        orientation: 'Žlutá nahoře · bílá nálepka cílového rohu míří vlevo · roh vpředu-vlevo nahoře.',
        setup: invert(seq(["L'", "U'", 'L', 'U'])),
        moves: seq(["L'", "U'", 'L', 'U']),
        tip: 'Po dokončení bude bílá nálepka mířit dolů a roh zapadne mezi své tři odpovídající středy.'
      },
      {
        focus: 'whiteCorners',
        diagramSelection: 'white-corner-top-right-three',
        title: 'Bílá nálepka nahoře (3× vpravo)',
        description: 'Otoč žlutou horní stranou tak, aby cílový roh ležel přímo naproti svému spodnímu slotu (nad ním), na pracovní pozici vpředu-vpravo nahoře. Bílá nálepka míří vzhůru. Proveď třikrát za sebou stejný čtyřtahový postup jako u bílé nálepky vpravo.',
        orientation: 'Žlutá nahoře · bílá nálepka cílového rohu míří nahoru · roh vpředu-vpravo nahoře.',
        setup: invert(seq(repeat(['R', 'U', "R'", "U'"], 3))),
        moves: seq(repeat(['R', 'U', "R'", "U'"], 3)),
        tip: 'Celý čtyřtahový postup opakuj třikrát bez přerušení. Na konci bude bílá nálepka mířit dolů.'
      },
      {
        focus: 'whiteCorners',
        title: 'Doplňkově · bílá nálepka nahoře (přímo)',
        description: 'Otoč žlutou horní stranou tak, aby cílový roh ležel přímo naproti svému spodnímu slotu (nad ním). Bílá nálepka míří vzhůru. Tento přímý postup vyvede roh z horní vrstvy a vloží ho do správného spodního rohu.',
        orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.',
        setup: invert(seq(['R', 'U2', "R'", "U'", 'R', 'U', "R'"])),
        moves: seq(['R', 'U2', "R'", "U'", 'R', 'U', "R'"]),
        tip: 'Tuto variantu použij, když bílá nálepka cílového rohu míří přímo nahoru.'
      }
    ]
  },
  {
    title: 'Hrany druhé vrstvy',
    intro: 'Vyber horní hranu bez žluté nálepky a srovnej její přední barvu se středem stejné barvy. Při prvním nastavení žluté horní strany ji otoč opačným směrem, než je druhá barva vybírané hrany. Potom podle druhé barvy zvol pravé nebo levé vložení.',
    variants: [
      { focus: 'middleEdges', title: 'Vložení vpravo', description: 'Druhá barva hrany patří k červenému středu. Hranu srovnej nad modrý střed a proveď pravé vložení.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: invert(seq(['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F'])), moves: seq(['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F']), algorithm: 'Při prvním nastavení horní vrstvy otoč žlutou stranou opačným směrem, než leží druhá barva hrany. Potom proveď pravé vložení.', tip: 'Hranu se žlutou nálepkou nech v horní vrstvě; patří do poslední fáze.' },
      { focus: 'middleEdges', title: 'Vložení vlevo', description: 'Druhá barva hrany patří k oranžovému středu. Hranu srovnej nad modrý střed a proveď levé vložení.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · oranžová vlevo.', setup: invert(seq(["U'", "L'", 'U', 'L', 'U', 'F', "U'", "F'"])), moves: seq(["U'", "L'", 'U', 'L', 'U', 'F', "U'", "F'"]), algorithm: 'Při prvním nastavení horní vrstvy otoč žlutou stranou opačným směrem, než leží druhá barva hrany. Potom proveď levé vložení.', tip: 'Hranu se žlutou nálepkou nech v horní vrstvě; patří do poslední fáze.' }
    ]
  },
  {
    title: 'Žlutý kříž',
    intro: 'Postupuj od nejjednoduššího tvaru: z tečky vytvoř L, z L přímku a z přímky žlutý kříž. Tyto tři varianty jsou základními kroky, které na sebe navazují.',
    variants: [
      {
        focus: 'yellowCross',
        title: 'Základní · Přímka → kříž',
        diagramSelection: 'yellow-cross-line',
        description: 'Na žluté straně drž dvě žluté hrany naproti sobě v přímce zleva doprava. Proveď základní šestitahový postup a vznikne žlutý kříž.',
        orientation: 'Žlutá nahoře · žlutá přímka vodorovně zleva doprava · modrá vpředu.',
        setup: invert(seq(['F', 'R', 'U', "R'", "U'", "F'"])),
        moves: seq(['F', 'R', 'U', "R'", "U'", "F'"]),
        tip: 'Toto je základní algoritmus fáze. Nauč se ho; použiješ ho také v dalších dvou základních variantách pro tvar L a tečku.'
      },
      {
        focus: 'yellowCross',
        title: 'Základní · Tvar L → přímka',
        diagramSelection: 'yellow-cross-L-to-line',
        description: 'Drž žluté hrany do tvaru L ve stejné poloze jako na obrázku. Použij základní algoritmus pro přímku. Výsledkem bude přímka, nikoli ještě hotový kříž.',
        orientation: 'Žlutá nahoře · dvě žluté hrany do L vzadu a vlevo · modrá vpředu.',
        setup: invert(seq(['F', 'U', 'R', "U'", "R'", "F'"])),
        moves: seq(['F', 'R', 'U', "R'", "U'", "F'"]),
        tip: 'Jakmile vznikne přímka, bez dalšího přenastavení zopakuj základní algoritmus Přímka → kříž.'
      },
      {
        focus: 'yellowCross',
        title: 'Základní · Tečka → tvar L',
        diagramSelection: 'yellow-cross-dot-to-L',
        description: 'Začni s tečkou. Proveď základní algoritmus pro přímku a potom otoč žlutou horní stranu o 180°. Tím se nově vzniklé L dostane do správné polohy pro další opakování stejného algoritmu.',
        orientation: 'Žlutá nahoře · na horní straně zatím žádná žlutá hrana · modrá vpředu.',
        setup: invert(seq([...['F', 'R', 'U', "R'", "U'", "F'"], 'U2', ...['F', 'U', 'R', "U'", "R'", "F'"]])),
        moves: seq([...['F', 'R', 'U', "R'", "U'", "F'"], 'U2']),
        tip: 'Po tomto kroku je na horní straně L ve správné výchozí poloze. Použij algoritmus L → přímka a potom stejný algoritmus ještě jednou pro kříž.'
      },
      {
        focus: 'yellowCross',
        title: 'Doplňkově · Tvar L (přímý postup)',
        diagramSelection: 'yellow-cross-L',
        description: 'Přímý postup pro případ, kdy už máš na žluté straně tvar L ve správné poloze. Tento doplňkový algoritmus vytvoří rovnou celý kříž.',
        orientation: 'Žlutá nahoře · žluté hrany ve tvaru L vzadu a vlevo · modrá vpředu.',
        setup: invert(seq(['F', 'U', 'R', "U'", "R'", "F'"])),
        moves: seq(['F', 'U', 'R', "U'", "R'", "F'"]),
        tip: 'Jde o alternativní přímý postup. Základní způsob v této fázi je naučit se jediný algoritmus pro přímku a opakovat jej.'
      },
      {
        focus: 'yellowCross',
        title: 'Doplňkově · Tečka (přímý postup)',
        diagramSelection: 'yellow-cross-dot',
        description: 'Přímý delší postup z tečky až na celý žlutý kříž. Je zde jako doplňková možnost; začátečnický postup je nejprve vytvořit L a potom použít základní algoritmus opakovaně.',
        orientation: 'Žlutá nahoře · žádná žlutá hrana na horní straně · modrá vpředu.',
        setup: invert(seq([...['F', 'R', 'U', "R'", "U'", "F'"], 'U2', ...['F', 'U', 'R', "U'", "R'", "F'"]])),
        moves: seq([...['F', 'R', 'U', "R'", "U'", "F'"], 'U2', ...['F', 'U', 'R', "U'", "R'", "F'"]]),
        tip: 'Přímý doplňkový postup nech jako alternativu. Pro hlavní výuku použij tři první varianty, které opakují jeden naučený algoritmus.'
      }
    ]
  },
  {
    title: 'Žluté hrany ke středům',
    intro: 'Najdi dvě horní hrany, jejichž boční barvy nesouhlasí se středy. Natoč si kostku v ruce tak, aby tyto dvě hrany byly vpředu a vlevo. Potom proveď jeden základní postup.',
    variants: [
      {
        focus: 'yellowEdges',
        title: 'Základní postup · přední a levá hrana',
        description: 'Najdi dvě nesrovnané horní hrany. Otoč celou kostku v ruce tak, aby jedna byla vpředu a druhá vlevo. V ukázce je vpředu modrý a vlevo oranžový střed. Pak spusť tento postup.',
        orientation: 'Žlutá nahoře · nesrovnané hrany vpředu a vlevo. Natoč si kostku v ruce do této polohy.',
        setup: rotateAlgorithmAroundYellow(adjacentEdgeSwapBase, 0),
        moves: rotateAlgorithmAroundYellow(adjacentEdgeSwapBase, 0),
        camera: 'standard',
        algorithm: 'Tento základní algoritmus lze použít ve všech případech. Natoč celou kostku v ruce tak, aby hrany, které je potřeba prohodit, byly vpředu a vlevo, a proveď postup. Potom znovu zkontroluj horní hrany; podle potřeby kostku znovu nastav a algoritmus opakuj.',
        tip: 'Stejný algoritmus opakuj, dokud všechny čtyři horní hrany nebudou souhlasit s bočními středy. Mění se pouze natočení celé kostky v ruce, ne samotný postup.'
      },
      {
        focus: 'yellowEdges',
        title: 'Doplňkově · prohození tří hran',
        description: 'Pokročilejší tříhranový cyklus. Jednu správně srovnanou horní hranu nech vzadu; zbývající tři hrany se cyklicky přesunou.',
        orientation: 'Žlutá nahoře · jednu správnou horní hranu drž vzadu.',
        setup: invert(seq(['F2', 'U', 'L', "R'", 'F2', "L'", 'R', 'U', 'F2'])),
        moves: seq(['F2', 'U', 'L', "R'", 'F2', "L'", 'R', 'U', 'F2']),
        camera: 'standard',
        algorithm: 'Doplňkový tříhranový cyklus podle výukového podkladu.',
        tip: 'Po dokončení zkontroluj všechny čtyři boční barvy horních hran proti středům.'
      },
      {
        focus: 'yellowEdgesAndCorners',
        diagramSelection: 'yellow-edge-alignment',
        title: 'Doplňkově · prohození dvou protilehlých hran',
        description: 'Tento pokročilejší postup prohodí dvě protilehlé horní hrany a současně dva horní rohy. Nejde o izolovanou výměnu hran.',
        orientation: 'Žlutá nahoře · modrá vpředu · prohozené hrany vlevo a vpravo.',
        setup: invert(seq(['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"])),
        moves: seq(['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"]),
        camera: 'standard',
        algorithm: 'Doplňkový T-postup. Prohodí dvě hrany spolu se dvěma rohy.',
        tip: 'Po tomto postupu zkontroluj také rohy, protože jejich výměna je součástí algoritmu.'
      }
    ]
  },

  {
    title: 'Správné místo rohů',
    intro: 'Zkontroluj, zda každý žlutý roh leží mezi třemi středy svých barev. Žlutá nálepka zatím nemusí mířit nahoru.',
    variants: [
      {
        focus: 'yellowCorners',
        infoOnly: true,
        title: 'Jak poznat správně umístěný roh',
        description: 'Porovnej tři barvy každého žlutého rohu se třemi sousedními středy. Roh je správně umístěný, i když žlutá nálepka míří do strany.',
        orientation: 'Žlutá nahoře · kamera může změnit úhel, kostka zůstává ve stejné fyzické orientaci.',
        setup: [],
        moves: [],
        algorithm: 'Toto je kontrolní fáze, nikoli algoritmus. Pokud žádný roh nesedí, pokračuj cyklem ve fázi 8. Pokud sedí všechny čtyři, přejdi k fázi 9.',
        tip: 'Správné místo určuje trojice barev rohu a sousedních středů. Natočení žluté nálepky se řeší až ve fázi 9.'
      }
    ]
  },
  {
    title: 'Prohození rohů',
    intro: 'Pokud je některý roh správně umístěný, nech ho na místě a cyklus použij na zbývající tři rohy. Pokud není správně žádný roh, proveď algoritmus také a potom znovu zkontroluj stav. Někdy je potřeba cyklus zopakovat.',
    variants: [
      { focus: 'yellowCorners', keepCenters: false, title: 'Protočení tří rohů', diagramSelection: 'yellow-corner-permutation', description: 'Je-li jeden roh správně umístěný, drž ho vpředu-vpravo nahoře a proveď cyklus. Pokud není správně žádný roh, spusť stejný algoritmus z libovolné polohy a potom znovu zkontroluj, zda už jeden roh správně sedí. Podle výsledku algoritmus případně zopakuj.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: invert(seq(['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L'])), moves: seq(['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L']), algorithm: 'Jeden cyklus prohodí tři rohy a jeden ponechá na místě. Pokud žádný roh správně nesedí, proveď cyklus a zkontroluj výsledek; podle nové polohy správného rohu může být potřeba algoritmus zopakovat.', tip: 'Po dokončení jsou všechny čtyři rohy na správných místech. Jejich natočení vyřeší poslední fáze.' }
    ]
  },
  {
    title: 'Natočení žlutých rohů',
    intro: 'Každý roh je na správném místě. Natoč ho tak, aby jeho žlutá nálepka mířila nahoru. Celou kostkou neotáčej.',
    variants: [
      {
        focus: 'yellowCorners',
        keepCenters: false,
        title: 'Žlutá nálepka vpravo',
        diagramSelection: 'yellow-corner-orientation',
        description: 'Nesprávný roh přiveď na pozici vpředu-vpravo nahoře. Stejný čtyřtahový postup proveď dvakrát za sebou. V seznamu tahů je každé opakování oddělené.',
        orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.',
        setup: invert(seq(repeat(["R'", "D'", 'R', 'D'], 2))),
        moves: seq(repeat(["R'", "D'", 'R', 'D'], 2)),
        moveGroups: [
          { start: 0, label: 'Opakování 1 / 2' },
          { start: 4, label: 'Opakování 2 / 2' }
        ],
        tip: 'Dokonči vždy celé čtyři tahy jednoho opakování. Roh se během postupu dočasně přesune dolů.'
      },
      {
        focus: 'yellowCorners',
        keepCenters: false,
        title: 'Žlutá nálepka vpředu',
        diagramSelection: 'yellow-corner-orientation',
        description: 'Stejný čtyřtahový postup proveď čtyřikrát za sebou, dokud žlutá nálepka nebude nahoře. V seznamu tahů je každé opakování oddělené.',
        orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.',
        setup: invert(seq(repeat(["R'", "D'", 'R', 'D'], 4))),
        moves: seq(repeat(["R'", "D'", 'R', 'D'], 4)),
        moveGroups: [
          { start: 0, label: 'Opakování 1 / 4' },
          { start: 4, label: 'Opakování 2 / 4' },
          { start: 8, label: 'Opakování 3 / 4' },
          { start: 12, label: 'Opakování 4 / 4' }
        ],
        tip: 'Nikdy nepřeskakuj poslední tah čtyřtahového cyklu. Vrací okolní části kostky do návazného stavu.'
      },
      {
        focus: 'yellowCorners',
        keepCenters: false,
        diagramSelection: 'yellow-corner-orientation',
        title: 'Dva špatně natočené rohy',
        description: 'Výchozí stav má dva žluté rohy na správných místech, ale jejich žluté nálepky míří do stran. Nejprve oprav první roh čtyřtahovým cyklem. Potom otoč žlutou horní stranou tak, aby se druhý nesprávně natočený roh dostal na pracovní pozici, a stejný cyklus zopakuj.',
        orientation: 'Žlutá nahoře · dva rohy jsou špatně natočené · ostatní dílky jsou správně.',
        moves: seq([...repeat(["R'", "D'", 'R', 'D'], 2), 'U', ...repeat(["R'", "D'", 'R', 'D'], 4), "U'"]),
        setup: invert(seq([...repeat(["R'", "D'", 'R', 'D'], 2), 'U', ...repeat(["R'", "D'", 'R', 'D'], 4), "U'"])),
        moveGroups: [
          { start: 0, label: 'První roh · opakování 1 / 2' },
          { start: 4, label: 'První roh · opakování 2 / 2' },
          { start: 8, label: 'Otoč žlutou horní vrstvu k druhému rohu' },
          { start: 9, label: 'Druhý roh · opakování 1 / 4' },
          { start: 13, label: 'Druhý roh · opakování 2 / 4' },
          { start: 17, label: 'Druhý roh · opakování 3 / 4' },
          { start: 21, label: 'Druhý roh · opakování 4 / 4' },
          { start: 25, label: 'Srovnej žlutou horní vrstvu' }
        ],
        algorithm: 'U prvního špatně natočeného rohu proveď dvakrát čtyřtahový cyklus. Otoč žlutou horní stranou, aby se druhý špatný roh dostal na pracovní pozici, a proveď čtyřtahový cyklus čtyřikrát. Nakonec horní vrstvu srovnej zpět.',
        tip: 'Každý čtyřtahový cyklus dokonči celý. Žlutou horní stranou otáčej pouze mezi opravou jednotlivých rohů a na konci ji vrať do správné polohy.'
      },
      {
        focus: 'yellowCorners',
        keepCenters: false,
        infoOnly: true,
        title: 'Žlutá nálepka nahoře',
        description: 'Tento roh je hotový. Nepokoušej se ho znovu natáčet. Otoč pouze žlutou horní vrstvu, dokud se další roh se žlutou nálepkou na boku nedostane vpředu-vpravo nahoře.',
        orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo. Kostku nepřetáčej.',
        setup: [],
        moves: [],
        algorithm: 'Žlutá nahoře = tento roh je hotový. Natoč jen horní vrstvu a u dalšího rohu použij variantu Žlutá nálepka vpravo nebo Žlutá nálepka vpředu.',
        tip: 'V této variantě není samostatný algoritmus. Jde pouze o přesun dalšího nesprávně natočeného rohu na stejné pracovní místo.'
      }
    ]
  }
];

const moveFaceName = (face) => FACE[face].side;
function moveText(move) {
  const face = FACE[move.face];
  const turn = move.turns === 2 ? '180°' : move.turns === 1 ? '90° · po směru' : '90° · proti směru';
  return `${face.side} · ${face.position} · ${turn}`;
}
function moveSymbol(move) { return move.turns === 2 ? '180°' : move.turns === 1 ? '↻' : '↺'; }

function moveGlyphSvg(move, view = { front: 'F', back: 'B', right: 'R', left: 'L', top: 'U', bottom: 'D' }) {
  // Front and back use opposite rotation senses when viewed from the camera side.
  let mode = 'curve';
  let stripe = null;
  let direction = 'cw';
  let isBackFace = false;

  if (move.face === view.front) {
    mode = 'curve';
    direction = move.turns === -1 ? 'ccw' : 'cw';
  } else if (move.face === view.back) {
    mode = 'curve';
    isBackFace = true;
    direction = move.turns === -1 ? 'cw' : 'ccw';
  } else if (move.face === view.right) {
    mode = 'column';
    stripe = 2;
    direction = move.turns === -1 ? 'down' : 'up';
  } else if (move.face === view.left) {
    mode = 'column';
    stripe = 0;
    direction = move.turns === -1 ? 'up' : 'down';
  } else if (move.face === view.top) {
    mode = 'row';
    stripe = 0;
    direction = move.turns === -1 ? 'right' : 'left';
  } else if (move.face === view.bottom) {
    mode = 'row';
    stripe = 2;
    direction = move.turns === -1 ? 'left' : 'right';
  }

  const x0 = 6, y0 = 6, cell = 12;
  const cells = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const highlighted = (mode === 'column' && col === stripe) || (mode === 'row' && row === stripe);
      cells.push(
        '<rect x="' + (x0 + col * cell) + '" y="' + (y0 + row * cell) +
        '" width="' + cell + '" height="' + cell +
        '" fill="' + (highlighted ? '#aeb8c5' : '#ffffff') +
        '" stroke="#687485" stroke-width=".85"/>'
      );
    }
  }

  const ink = '#303d9d';
  let arrow = '';
  if (mode === 'curve') {
    arrow = direction === 'cw'
      ? '<path d="M13 32 C5 26 6 13 16 8 C24 4 34 8 37 17" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round"/><path d="M30 15 L38 19 L38 10" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M35 32 C43 26 42 13 32 8 C24 4 14 8 11 17" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round"/><path d="M18 15 L10 19 L10 10" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>';
  } else {
    let x1, y1, x2, y2, head;
    if (direction === 'up' || direction === 'down') {
      const x = x0 + stripe * cell + cell / 2;
      x1 = x; x2 = x;
      y1 = direction === 'up' ? 39 : 9;
      y2 = direction === 'up' ? 9 : 39;
      head = direction === 'up'
        ? 'M' + (x - 4.5) + ' 15 L' + x + ' 8 L' + (x + 4.5) + ' 15'
        : 'M' + (x - 4.5) + ' 33 L' + x + ' 40 L' + (x + 4.5) + ' 33';
    } else {
      const y = y0 + stripe * cell + cell / 2;
      y1 = y; y2 = y;
      x1 = direction === 'left' ? 41 : 7;
      x2 = direction === 'left' ? 7 : 41;
      head = direction === 'left'
        ? 'M15 ' + (y - 4.5) + ' L7 ' + y + ' L15 ' + (y + 4.5)
        : 'M33 ' + (y - 4.5) + ' L41 ' + y + ' L33 ' + (y + 4.5);
    }
    arrow = '<path d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 +
      '" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="' + head + '" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  const halfTurn = move.turns === 2
    ? '<g><rect x="28" y="1" width="18" height="9" rx="3" fill="#303d9d"/><text x="37" y="7.5" text-anchor="middle" font-size="5.6" font-weight="800" fill="#fff">180°</text></g>'
    : '';
  const rearMarker = isBackFace
    ? '<rect x="14" y="44" width="20" height="7" rx="2.5" fill="#303d9d"/><text x="24" y="49.2" text-anchor="middle" font-size="4.3" font-weight="800" letter-spacing=".35" fill="#fff">ZADNÍ</text>'
    : '';
  const rearFrame = isBackFace
    ? '<rect x="3.5" y="3.5" width="41" height="41" rx="1" fill="none" stroke="#303d9d" stroke-width=".8" stroke-dasharray="2 1.5"/>'
    : '';
  return '<svg viewBox="0 0 48 52" role="img" aria-label="' + moveText(move) +
    '" xmlns="http://www.w3.org/2000/svg">' + cells.join('') + rearFrame + arrow + halfTurn + rearMarker + '</svg>';
}

function moveViewPosition(face, view) {
  if (face === view.front) return 'vpředu v pohledu';
  if (face === view.back) return 'vzadu v pohledu';
  if (face === view.right) return 'vpravo v pohledu';
  if (face === view.left) return 'vlevo v pohledu';
  if (face === view.top) return 'nahoře v pohledu';
  if (face === view.bottom) return 'dole v pohledu';
  return FACE[face].position;
}


// ---------- Přehledové obrázky algoritmů: skutečná simulace nálepek 3×3 ----------
function rotateDiagramVector(vector, axis, turns) {
  // Cube turns use the same sign convention as the animated 3D model.
  const steps = ((-turns) % 4 + 4) % 4;
  let v = [...vector];
  for (let i = 0; i < steps; i++) {
    const dot = axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2];
    const cross = [
      axis[1] * v[2] - axis[2] * v[1],
      axis[2] * v[0] - axis[0] * v[2],
      axis[0] * v[1] - axis[1] * v[0]
    ];
    v = [
      axis[0] * dot + cross[0],
      axis[1] * dot + cross[1],
      axis[2] * dot + cross[2]
    ];
  }
  return v.map(n => Math.round(n));
}

function createDiagramCube() {
  const cubies = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const stickers = [];
        if (x === 1) stickers.push({ face: 'R', normal: [1, 0, 0] });
        if (x === -1) stickers.push({ face: 'L', normal: [-1, 0, 0] });
        if (y === 1) stickers.push({ face: 'U', normal: [0, 1, 0] });
        if (y === -1) stickers.push({ face: 'D', normal: [0, -1, 0] });
        if (z === 1) stickers.push({ face: 'F', normal: [0, 0, 1] });
        if (z === -1) stickers.push({ face: 'B', normal: [0, 0, -1] });
        cubies.push({ id: [x, y, z].join(','), home: [x, y, z], pos: [x, y, z], stickers });
      }
    }
  }
  return cubies;
}

function applyDiagramMove(cubies, move) {
  const vector = FACE[move.face].axis;
  const axis = [vector.x, vector.y, vector.z];
  for (const cubie of cubies) {
    const layer = cubie.pos[0] * axis[0] + cubie.pos[1] * axis[1] + cubie.pos[2] * axis[2];
    if (layer < 0.5) continue;
    cubie.pos = rotateDiagramVector(cubie.pos, axis, move.turns);
    cubie.stickers.forEach(sticker => {
      sticker.normal = rotateDiagramVector(sticker.normal, axis, move.turns);
    });
  }
}

function diagramCubeAfter(moves = []) {
  const cubies = createDiagramCube();
  moves.forEach(move => applyDiagramMove(cubies, move));
  return cubies;
}

function cloneDiagramCube(cubies) {
  return cubies.map(cubie => ({
    id: cubie.id,
    home: [...cubie.home],
    pos: [...cubie.pos],
    stickers: cubie.stickers.map(sticker => ({ face: sticker.face, normal: [...sticker.normal] }))
  }));
}

function diagramStickerColor(cubies, position, normal, highlightedIds, stickerMode = 'standard') {
  const gridPosition = position.map(n => Math.abs(n) > 0.999 ? Math.round(n) : Math.round(n * 1.5));
  const cubie = cubies.find(item => item.pos.every((n, i) => n === gridPosition[i]));
  if (!cubie) return '#dfe3e8';
  const sticker = cubie.stickers.find(item => item.normal.every((n, i) => n === normal[i]));
  if (!sticker) return '#dfe3e8';
  // The six fixed centre cubies stay in their real colours on every diagram.
  if (cubie.stickers.length === 1) return FACE[sticker.face].color;
  if (stickerMode === 'yellow-cross-top-only') {
    return cubie.stickers.length === 2 && sticker.face === 'U' && normal[1] === 1 ? FACE.U.color : '#dfe3e8';
  }
  return highlightedIds.has(cubie.id) ? FACE[sticker.face].color : '#dfe3e8';
}

function diagramPoint(position, cx, topY, scale) {
  const [x, y, z] = position;
  return [
    cx + (x - z) * scale,
    topY + (x + z + 2) * scale * 0.52 + (1 - y) * scale * 0.95
  ];
}

function diagramPolygon(points, fill) {
  return '<polygon points="' + points.map(p => p.map(n => n.toFixed(2)).join(',')).join(' ') +
    '" fill="' + fill + '" stroke="#202a36" stroke-width="1.15" stroke-linejoin="round"/>';
}

function diagramHasSticker(cubie, face) {
  return cubie.stickers.find(sticker => sticker.face === face);
}

function diagramStickerPointsAlong(cubie, face, directionFace) {
  const sticker = diagramHasSticker(cubie, face);
  const target = FACE[directionFace].axis;
  return Boolean(sticker) &&
    sticker.normal[0] === target.x &&
    sticker.normal[1] === target.y &&
    sticker.normal[2] === target.z;
}

function diagramPositionMatchesHome(cubie) {
  return cubie.pos.every((n, i) => n === cubie.home[i]);
}

function diagramIsEdge(cubie) {
  return cubie.stickers.length === 2;
}

function diagramIsCorner(cubie) {
  return cubie.stickers.length === 3;
}

function completedWhiteEdgeIsDown(beforeCubie, afterCubie) {
  return Boolean(afterCubie) && diagramIsEdge(beforeCubie) &&
    diagramHasSticker(beforeCubie, 'D') &&
    diagramStickerPointsAlong(afterCubie, 'D', 'D') &&
    afterCubie.pos[1] === -1;
}

function diagramSideStickerMisaligned(cubie, yellowOrWhiteFace) {
  const sideSticker = cubie.stickers.find(sticker => sticker.face !== yellowOrWhiteFace);
  if (!sideSticker) return false;
  const target = FACE[sideSticker.face].axis;
  return sideSticker.normal[0] !== target.x ||
    sideSticker.normal[1] !== target.y ||
    sideSticker.normal[2] !== target.z;
}

function diagramTargetPieces(before, after, focus, selection) {
  const mode = selection || ({
    whiteEdges: 'white-daisy',
    whiteCross: 'white-cross',
    whiteCorners: 'white-corner-insert',
    middleEdges: 'middle-edge-insert',
    yellowCross: 'yellow-cross-orientation',
    yellowEdges: 'yellow-edge-alignment',
    yellowEdgesAndCorners: 'yellow-edge-corner-permutation',
    yellowCorners: 'yellow-corner-orientation'
  }[focus] || 'changed-pieces');

  const afterById = new Map(after.map(cubie => [cubie.id, cubie]));
  return before.filter(cubie => {
    if (mode === 'white-daisy') {
      const completed = afterById.get(cubie.id);
      // Only show the single white edge that this variant actually lifts into the daisy.
      return diagramIsEdge(cubie) && diagramHasSticker(cubie, 'D') && completed &&
        !diagramStickerPointsAlong(cubie, 'D', 'U') &&
        diagramStickerPointsAlong(completed, 'D', 'U');
    }
    if (mode === 'white-cross-first-edge') {
      return diagramIsEdge(cubie) && diagramHasSticker(cubie, 'D') && completedWhiteEdgeIsDown(cubie, afterById.get(cubie.id));
    }
    if (mode === 'white-cross') {
      return diagramIsEdge(cubie) && diagramHasSticker(cubie, 'D') &&
        !diagramStickerPointsAlong(cubie, 'D', 'D');
    }
    if (mode === 'white-corner-top-right-three') {
      const completed = afterById.get(cubie.id);
      return diagramIsCorner(cubie) && diagramHasSticker(cubie, 'D') &&
        cubie.pos[0] === 1 && cubie.pos[1] === 1 && cubie.pos[2] === 1 &&
        diagramStickerPointsAlong(cubie, 'D', 'U') && completed &&
        completed.pos[0] === 1 && completed.pos[1] === -1 && completed.pos[2] === 1 &&
        diagramStickerPointsAlong(completed, 'D', 'D');
    }
    if (mode === 'white-corner-left') {
      const completed = afterById.get(cubie.id);
      return diagramIsCorner(cubie) && diagramHasSticker(cubie, 'D') &&
        cubie.pos[0] === -1 && cubie.pos[1] === 1 && cubie.pos[2] === 1 &&
        diagramStickerPointsAlong(cubie, 'D', 'L') && completed &&
        completed.pos[0] === -1 && completed.pos[1] === -1 && completed.pos[2] === 1 &&
        diagramStickerPointsAlong(completed, 'D', 'D');
    }
    if (mode.startsWith('f2l-slot-')) {
      const slots = {
        'f2l-slot-front-right': { corner: [1, -1, 1], edge: [1, 0, 1] },
        'f2l-slot-back-right': { corner: [1, -1, -1], edge: [1, 0, -1] },
        'f2l-slot-back-left': { corner: [-1, -1, -1], edge: [-1, 0, -1] },
        'f2l-slot-front-left': { corner: [-1, -1, 1], edge: [-1, 0, 1] }
      };
      const slot = slots[mode];
      return Boolean(slot) && (
        (diagramIsCorner(cubie) && cubie.home.every((n, i) => n === slot.corner[i])) ||
        (diagramIsEdge(cubie) && cubie.home.every((n, i) => n === slot.edge[i]))
      );
    }
    if (mode.startsWith('f2l-pair-')) {
      const completed = afterById.get(cubie.id);
      if (!completed) return false;
      // Highlight the target white corner and its matching middle-layer edge only.
      const targetCorner = diagramIsCorner(cubie) && diagramHasSticker(cubie, 'D') &&
        cubie.home[0] === 1 && cubie.home[1] === -1 && cubie.home[2] === 1;
      const targetEdge = diagramIsEdge(cubie) &&
        cubie.home[0] === 1 && cubie.home[1] === 0 && cubie.home[2] === 1;
      return targetCorner || targetEdge;
    }
    if (mode === 'f2l-slot-front-right') {
      return (diagramIsCorner(cubie) && cubie.home[0] === 1 && cubie.home[1] === -1 && cubie.home[2] === 1) ||
        (diagramIsEdge(cubie) && cubie.home[0] === 1 && cubie.home[1] === 0 && cubie.home[2] === 1);
    }
    if (mode === 'white-corner-insert') {
      return diagramIsCorner(cubie) && diagramHasSticker(cubie, 'D') &&
        !diagramStickerPointsAlong(cubie, 'D', 'D');
    }
    if (mode === 'middle-edge-insert') {
      return diagramIsEdge(cubie) &&
        !diagramHasSticker(cubie, 'U') && !diagramHasSticker(cubie, 'D') &&
        !diagramPositionMatchesHome(cubie);
    }
    if (mode === 'yellow-cross-orientation') {
      // Only edges whose yellow sticker is still on a side need to be flipped.
      return diagramIsEdge(cubie) && diagramHasSticker(cubie, 'U') &&
        !diagramStickerPointsAlong(cubie, 'U', 'U');
    }
    if (mode === 'yellow-edge-alignment') {
      // A top edge is selected only when its side colour does not face its own centre.
      return diagramIsEdge(cubie) && diagramHasSticker(cubie, 'U') &&
        diagramSideStickerMisaligned(cubie, 'U');
    }
    if (mode === 'yellow-edge-corner-permutation') {
      if (diagramIsEdge(cubie) && diagramHasSticker(cubie, 'U')) {
        return diagramSideStickerMisaligned(cubie, 'U');
      }
      return diagramIsCorner(cubie) && diagramHasSticker(cubie, 'U') &&
        !diagramPositionMatchesHome(cubie);
    }
    if (mode === 'yellow-corner-permutation') {
      return diagramIsCorner(cubie) && diagramHasSticker(cubie, 'U') &&
        !diagramPositionMatchesHome(cubie);
    }
    if (mode === 'yellow-corner-orientation') {
      return diagramIsCorner(cubie) && diagramHasSticker(cubie, 'U') &&
        !diagramStickerPointsAlong(cubie, 'U', 'U');
    }
    // Safe fallback for any future diagram type with no dedicated selection rule.
    return diagramIsEdge(cubie) || diagramIsCorner(cubie);
  });
}

function drawAlgorithmCube(cx, state, highlightedIds, arrows = '', stickerMode = 'standard') {
  const topY = 20, scale = 20;
  const pTop = (x, z) => diagramPoint([x, 1, z], cx, topY, scale);
  const pFront = (x, y) => diagramPoint([x, y, 1], cx, topY, scale);
  const pRight = (z, y) => diagramPoint([1, y, z], cx, topY, scale);
  const faces = [];

  for (let row = 0; row < 3; row++) {
    const z0 = -1 + row * 2 / 3, z1 = -1 + (row + 1) * 2 / 3;
    for (let col = 0; col < 3; col++) {
      const x0 = -1 + col * 2 / 3, x1 = -1 + (col + 1) * 2 / 3;
      const color = diagramStickerColor(state, [(x0 + x1) / 2, 1, (z0 + z1) / 2], [0, 1, 0], highlightedIds, stickerMode);
      faces.push(diagramPolygon([pTop(x0, z0), pTop(x1, z0), pTop(x1, z1), pTop(x0, z1)], color));
    }
  }

  for (let row = 0; row < 3; row++) {
    const y0 = 1 - row * 2 / 3, y1 = 1 - (row + 1) * 2 / 3;
    for (let col = 0; col < 3; col++) {
      const x0 = -1 + col * 2 / 3, x1 = -1 + (col + 1) * 2 / 3;
      const color = diagramStickerColor(state, [(x0 + x1) / 2, (y0 + y1) / 2, 1], [0, 0, 1], highlightedIds, stickerMode);
      faces.push(diagramPolygon([pFront(x0, y0), pFront(x1, y0), pFront(x1, y1), pFront(x0, y1)], color));
    }
  }

  for (let row = 0; row < 3; row++) {
    const y0 = 1 - row * 2 / 3, y1 = 1 - (row + 1) * 2 / 3;
    for (let col = 0; col < 3; col++) {
      const z0 = 1 - col * 2 / 3, z1 = 1 - (col + 1) * 2 / 3;
      const color = diagramStickerColor(state, [1, (y0 + y1) / 2, (z0 + z1) / 2], [1, 0, 0], highlightedIds, stickerMode);
      faces.push(diagramPolygon([pRight(z0, y0), pRight(z1, y0), pRight(z1, y1), pRight(z0, y1)], color));
    }
  }

  return '<g>' + faces.join('') + arrows + '</g>';
}


function diagramArrowHead(tip, from, color = '#e34b7d', size = 3.2) {
  const dx = tip[0] - from[0], dy = tip[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length, uy = dy / length;
  const px = -uy, py = ux;
  const baseX = tip[0] - ux * size;
  const baseY = tip[1] - uy * size;
  const half = size * .72;
  return '<polygon points="' +
    tip[0].toFixed(2) + ',' + tip[1].toFixed(2) + ' ' +
    (baseX + px * half).toFixed(2) + ',' + (baseY + py * half).toFixed(2) + ' ' +
    (baseX - px * half).toFixed(2) + ',' + (baseY - py * half).toFixed(2) +
    '" fill="' + color + '" stroke="#ffffff" stroke-width=".55" stroke-linejoin="round"/>';
}

function diagramStraightArrow(from, to, bothDirections = false) {
  const color = '#e34b7d';
  const line = '<line x1="' + from[0].toFixed(2) + '" y1="' + from[1].toFixed(2) +
    '" x2="' + to[0].toFixed(2) + '" y2="' + to[1].toFixed(2) +
    '" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>' +
    '<line x1="' + from[0].toFixed(2) + '" y1="' + from[1].toFixed(2) +
    '" x2="' + to[0].toFixed(2) + '" y2="' + to[1].toFixed(2) +
    '" stroke="' + color + '" stroke-width="1.35" stroke-linecap="round"/>';
  const endHead = diagramArrowHead(to, from, color);
  const startHead = bothDirections ? diagramArrowHead(from, to, color) : '';
  return line + endHead + startHead;
}

function diagramMovementArrows(before, after, targets, cx, topY, scale) {
  const afterById = new Map(after.map(cubie => [cubie.id, cubie]));
  const handled = new Set();
  const arrows = [];
  for (const cubie of targets) {
    if (handled.has(cubie.id)) continue;
    const next = afterById.get(cubie.id);
    if (!next || cubie.pos.every((n, i) => n === next.pos[i])) {
      handled.add(cubie.id);
      continue;
    }
    const partner = targets.find(other => {
      if (other.id === cubie.id || handled.has(other.id)) return false;
      const otherNext = afterById.get(other.id);
      return otherNext &&
        other.pos.every((n, i) => n === next.pos[i]) &&
        otherNext.pos.every((n, i) => n === cubie.pos[i]);
    });
    if (partner) {
      handled.add(cubie.id);
      handled.add(partner.id);
      arrows.push(diagramStraightArrow(
        diagramPoint(cubie.pos, cx, topY, scale),
        diagramPoint(partner.pos, cx, topY, scale),
        true
      ));
    } else {
      handled.add(cubie.id);
      arrows.push(diagramStraightArrow(
        diagramPoint(cubie.pos, cx, topY, scale),
        diagramPoint(next.pos, cx, topY, scale),
        false
      ));
    }
  }
  return arrows.join('');
}


function algorithmDiagramSvg(variant) {
  const before = diagramCubeAfter(variant.setup || []);
  const yellowCrossSharedGoal = ['yellow-cross-L', 'yellow-cross-line', 'yellow-cross-dot'].includes(variant.diagramSelection);
  const yellowCrossTransition = ['yellow-cross-L-to-line', 'yellow-cross-dot-to-L'].includes(variant.diagramSelection);
  const yellowCrossMode = yellowCrossSharedGoal || yellowCrossTransition;
  const firstWhiteEdgeMode = variant.diagramSelection === 'white-cross-first-edge';
  const illustrationMoves = firstWhiteEdgeMode ? (variant.moves || []).slice(0, 2) : (variant.moves || []);
  const after = cloneDiagramCube(before);
  illustrationMoves.forEach(move => applyDiagramMove(after, move));

  let displayAfter = after;
  let targetPieces;
  let stickerMode = 'standard';
  if (yellowCrossMode) {
    // The original L, line and dot lessons share the final cross; transition lessons show their intermediate goal.
    if (yellowCrossSharedGoal) {
      const dotVariant = STAGES[4].variants.find(item => item.diagramSelection === 'yellow-cross-dot');
      displayAfter = diagramCubeAfter([...(dotVariant.setup || []), ...(dotVariant.moves || [])]);
    }
    targetPieces = [];
    stickerMode = 'yellow-cross-top-only';
  } else {
    targetPieces = diagramTargetPieces(before, after, variant.focus || 'full', variant.diagramSelection);
  }

  const highlightedIds = new Set(targetPieces.map(cubie => cubie.id));
  const beforeArrows = yellowCrossMode ? '' : diagramMovementArrows(before, displayAfter, targetPieces, 65, 20, 20);
  const beforeCube = drawAlgorithmCube(65, before, highlightedIds, beforeArrows, stickerMode);
  const afterCube = drawAlgorithmCube(195, displayAfter, highlightedIds, '', stickerMode);
  const title = String(variant.title || 'algoritmu').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return '<svg class="algorithm-diagram" viewBox="0 0 260 112" role="img" aria-label="Výchozí stav a cílový stav algoritmu ' +
    title + '" xmlns="http://www.w3.org/2000/svg">' +
    '<text x="65" y="10" text-anchor="middle" class="diagram-label">PŘED</text>' +
    '<text x="195" y="10" text-anchor="middle" class="diagram-label">CÍL</text>' +
    beforeCube + afterCube + '</svg>';
}

function renderAlgorithmVisual(variant) {
  const wrap = document.querySelector('#algorithm-visual-wrap');
  const target = document.querySelector('#algorithm-visual');
  const visible = Boolean(variant && !variant.infoOnly && variant.moves && variant.moves.length);
  wrap.hidden = !visible;
  if (visible) target.innerHTML = algorithmDiagramSvg(variant);
}


function cubeArtworkGroup(stageIndex, concept = null, variation = 0, view = 'standard') {
  const xs = [-1, -1 / 3, 1 / 3, 1];
  const zs = [-1, -1 / 3, 1 / 3, 1];
  const depth = [1, 1 / 3, -1 / 3, -1];
  const ys = [1, 1 / 3, -1 / 3, -1];
  const ysBelow = [-1, -1 / 3, 1 / 3, 1];
  const gray = '#dce3eb';
  const colors = { U: '#f1d32a', D: '#fffefa', F: '#2456cd', R: '#df3d40', L: '#f28a32' };
  const top = (x, z) => [62 + (x - z) * 29, 8 + (x + z + 2) * 15];
  const front = (x, y) => [62 + (x - 1) * 29, 8 + (x + 3) * 15 + (1 - y) * 28];
  const right = (z, y) => [62 + (1 - z) * 29, 8 + (z + 3) * 15 + (1 - y) * 28];
  // From below the visible side rows are vertically mirrored; row 0 touches the white D face.
  const frontBelow = (x, y) => front(x, -y);
  const rightBelow = (z, y) => right(z, -y);
  const polygon = (points, fill) =>
    '<polygon points="' + points.map(p => p.map(n => n.toFixed(2)).join(',')).join(' ') +
    '" fill="' + fill + '" stroke="#263746" stroke-width="1.15" stroke-linejoin="round"/>';

  const isCornerCell = (row, col) => (row === 0 || row === 2) && (col === 0 || col === 2);
  const isEdgeCell = (row, col) =>
    (row === 1 && (col === 0 || col === 2)) ||
    (col === 1 && (row === 0 || row === 2));

  function sticker(face, row, col) {
    if (concept === 'center') {
      const selectedFace = ['U', 'F', 'R'][variation] || 'U';
      return face === selectedFace && row === 1 && col === 1 ? colors[face] : gray;
    }
    if (concept === 'edge') {
      const pairs = [
        [['U', 2, 1, colors.U], ['F', 0, 1, colors.F]],
        [['U', 1, 2, colors.U], ['R', 0, 1, colors.R]],
        [['F', 1, 2, colors.F], ['R', 1, 0, colors.R]]
      ];
      const match = pairs[variation].find(item => item[0] === face && item[1] === row && item[2] === col);
      return match ? match[3] : gray;
    }
    if (concept === 'corner') {
      const corners = [
        [['U', 2, 2, colors.U], ['F', 0, 2, colors.F], ['R', 0, 0, colors.R]],
        [['U', 2, 0, colors.U], ['F', 0, 0, colors.F], ['L', 0, 0, colors.L]],
        [['D', 2, 2, colors.D], ['F', 2, 2, colors.F], ['R', 2, 0, colors.R]]
      ];
      const match = corners[variation].find(item => item[0] === face && item[1] === row && item[2] === col);
      // In the explanatory corner artwork, the orange and white outer stickers are intentionally neutral.
      if (match && (face === 'L' || face === 'D')) return gray;
      return match ? match[3] : gray;
    }

    // Centers stay colored as fixed orientation references.
    if (row === 1 && col === 1) return colors[face] || gray;

    if (view === 'below') {
      if (stageIndex === 1) {
        // Phase 2: white cross only; each visible side sticker belongs to a white edge.
        if (face === 'D' && isEdgeCell(row, col)) return colors.D;
        if ((face === 'F' || face === 'R') && row === 0 && col === 1) return colors[face];
        return gray;
      }
      if (stageIndex === 2) {
        // Phase 3: four white corners, including their two visible side stickers.
        if (face === 'D' && isCornerCell(row, col)) return colors.D;
        if ((face === 'F' || face === 'R') && row === 0 && (col === 0 || col === 2)) return colors[face];
        return gray;
      }
      return gray;
    }

    if (stageIndex === 0 && face === 'U' && isEdgeCell(row, col)) return '#fffefa';

    if (stageIndex === 3 && ((face === 'F' && row >= 1) || (face === 'R' && row >= 1))) return colors[face];

    if (stageIndex === 5 && ((face === 'F' && row === 0 && col === 1) ||
      (face === 'R' && row === 0 && col === 1))) return colors[face];

    if ((stageIndex === 4 || stageIndex === 5) && face === 'U' && isEdgeCell(row, col)) return colors.U;

    if ((stageIndex === 6 || stageIndex === 7) && isCornerCell(row, col) && face === 'U') return colors.U;
    if ((stageIndex === 6 || stageIndex === 7) &&
        ((face === 'F' || face === 'R') && row === 0 && (col === 0 || col === 2))) return colors[face];

    if (stageIndex === 8) {
      // Final target: yellow center and four correctly oriented U corners only.
      if (face === 'U' && isCornerCell(row, col)) return colors.U;
      if ((face === 'F' || face === 'R') && row === 0 && (col === 0 || col === 2)) return colors[face];
      return gray;
    }

    return gray;
  }

  const cells = [];
  if (view === 'below') {
    // Camera looks up at the fixed white underside; the cube itself is not rotated.
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      cells.push(polygon([
        top(xs[c], zs[r]), top(xs[c + 1], zs[r]),
        top(xs[c + 1], zs[r + 1]), top(xs[c], zs[r + 1])
      ], sticker('D', r, c)));
    }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      cells.push(polygon([
        frontBelow(xs[c], ysBelow[r]), frontBelow(xs[c + 1], ysBelow[r]),
        frontBelow(xs[c + 1], ysBelow[r + 1]), frontBelow(xs[c], ysBelow[r + 1])
      ], sticker('F', r, c)));
    }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      cells.push(polygon([
        rightBelow(depth[c], ysBelow[r]), rightBelow(depth[c + 1], ysBelow[r]),
        rightBelow(depth[c + 1], ysBelow[r + 1]), rightBelow(depth[c], ysBelow[r + 1])
      ], sticker('R', r, c)));
    }
    return cells.join('');
  }

  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    cells.push(polygon([
      top(xs[c], zs[r]), top(xs[c + 1], zs[r]),
      top(xs[c + 1], zs[r + 1]), top(xs[c], zs[r + 1])
    ], sticker('U', r, c)));
  }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    cells.push(polygon([
      front(xs[c], ys[r]), front(xs[c + 1], ys[r]),
      front(xs[c + 1], ys[r + 1]), front(xs[c], ys[r + 1])
    ], sticker('F', r, c)));
  }
  const sideFace = view === 'left' ? 'L' : 'R';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    cells.push(polygon([
      right(depth[c], ys[r]), right(depth[c + 1], ys[r]),
      right(depth[c + 1], ys[r + 1]), right(depth[c], ys[r + 1])
    ], sticker(sideFace, r, c)));
  }
  const drawing = cells.join('');
  return view === 'left'
    ? '<g transform="translate(124 0) scale(-1 1)">' + drawing + '</g>'
    : drawing;
}

function cubeSvgMarkup(stageIndex) {
  const view = stageIndex === 1 || stageIndex === 2 ? 'below' : 'standard';
  return '<svg viewBox="0 0 124 136" role="presentation" focusable="false" xmlns="http://www.w3.org/2000/svg">' +
    cubeArtworkGroup(stageIndex, null, 0, view) + '</svg>';
}

function conceptArtSvg(kind) {
  const cubes = [0, 1, 2].map(i => {
    const view = kind === 'corner' ? ['standard', 'left', 'below'][i] : 'standard';
    return '<g transform="translate(' + (7 + i * 118) + ', 8) scale(.82)">' +
      cubeArtworkGroup(0, kind, i, view) + '</g>';
  }).join('');
  const desktop = '<svg class="concept-art-desktop" viewBox="0 0 360 130" role="presentation" focusable="false" xmlns="http://www.w3.org/2000/svg">' +
    cubes + '</svg>';
  const mobileView = kind === 'corner' ? 'standard' : 'standard';
  const mobile = '<svg class="concept-art-mobile" viewBox="0 0 124 136" role="presentation" focusable="false" xmlns="http://www.w3.org/2000/svg">' +
    cubeArtworkGroup(0, kind, 0, mobileView) + '</svg>';
  return desktop + mobile;
}

const stageGrid = document.querySelector('#phase-grid');
const variantSelect = document.querySelector('#variant-select');
const phaseTitle = document.querySelector('#phase-title');
const phaseIntro = document.querySelector('#phase-intro');
const phaseKicker = document.querySelector('#phase-kicker');
const variantTitle = document.querySelector('#variant-title');
const variantDescription = document.querySelector('#variant-description');
const variantOrientation = document.querySelector('#variant-orientation');
const variantTip = document.querySelector('#variant-tip p');
const moveList = document.querySelector('#move-list');
const moveTitle = document.querySelector('#move-title');
const moveSubtitle = document.querySelector('#move-subtitle');
const moveSymbolEl = document.querySelector('#move-symbol');
const sequenceCount = document.querySelector('#sequence-count');
const sequencePercent = document.querySelector('#sequence-percent');
const sequenceProgress = document.querySelector('#sequence-progress');
const moveCountSmall = document.querySelector('#move-count-small');
const moveListTitle = document.querySelector('.lesson-list-head h4');
const playButton = document.querySelector('#play-button');
const lessonStatus = document.querySelector('#lesson-status');
const progressLabel = document.querySelector('#progress-label');
const overallProgress = document.querySelector('#overall-progress');
const toast = document.querySelector('#toast');

let stageIndex = 0;
let variantIndex = 0;
let stepIndex = 0;
let running = false;
let activeAnimation = false;
let loopToken = 0;
let currentMoves = [];
let currentSetup = [];
let currentGroups = [];
let currentAlgorithm = '';
let animatingMoveIndex = -1;
let moveGeneration = 0;
let activeStepPromise = null;
let queuedStepDirections = [];
let stepQueueRunning = false;
let speed = 1;
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

// ---------- 3D scén ----------
function makeCubeScene(canvas, { hero = false } = {}) {
  const scene = new THREE.Scene();
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
  camera.position.set(5.4, 6, 7.2);
  camera.lookAt(0, 0, 0);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.minDistance = 5.8;
  controls.maxDistance = 12;
  controls.target.set(0, 0, 0);
  controls.autoRotate = false;
  controls.autoRotateSpeed = .8;
  // Flat cartoon rendering: no world-space light or cast shadows.
  const cubeRoot = new THREE.Group();
  scene.add(cubeRoot);
  const geometry = new THREE.BoxGeometry(.94, .94, .94);
  const edgeGeometry = new THREE.EdgesGeometry(geometry);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: PALETTE.outline, transparent: true, opacity: .72 });
  const materials = [
    new THREE.MeshBasicMaterial({ color: PALETTE.plastic }),
    new THREE.MeshBasicMaterial({ color: PALETTE.plastic }),
    new THREE.MeshBasicMaterial({ color: PALETTE.plastic }),
    new THREE.MeshBasicMaterial({ color: PALETTE.plastic }),
    new THREE.MeshBasicMaterial({ color: PALETTE.plastic }),
    new THREE.MeshBasicMaterial({ color: PALETTE.plastic })
  ];
  const stickerMats = Object.fromEntries(Object.entries(PALETTE).filter(([k]) => k !== 'plastic' && k !== 'outline').map(([k, v]) => [k, new THREE.MeshBasicMaterial({ color: v })]));
  const cubies = [];
  let activeMotion = null;
  const keyFor = (face) => ({ U: 'yellow', D: 'white', F: 'blue', B: 'green', R: 'red', L: 'orange' }[face]);

  function createCubies() {
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const mats = materials.map(m => m.clone());
      const stickers = [];
      if (x === 1) { mats[0] = stickerMats.red.clone(); stickers.push('red'); }
      if (x === -1) { mats[1] = stickerMats.orange.clone(); stickers.push('orange'); }
      if (y === 1) { mats[2] = stickerMats.yellow.clone(); stickers.push('yellow'); }
      if (y === -1) { mats[3] = stickerMats.white.clone(); stickers.push('white'); }
      if (z === 1) { mats[4] = stickerMats.blue.clone(); stickers.push('blue'); }
      if (z === -1) { mats[5] = stickerMats.green.clone(); stickers.push('green'); }
      const cubie = new THREE.Group();
      const mesh = new THREE.Mesh(geometry, mats);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      cubie.add(mesh);
      const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
      cubie.add(edges);
      cubie.position.set(x, y, z);
      cubie.userData.initial = new THREE.Vector3(x, y, z);
      cubie.userData.stickers = stickers;
      cubie.userData.materials = mats;
      cubie.userData.faceStickerIndexes = [x === 1, x === -1, y === 1, y === -1, z === 1, z === -1];
      cubies.push(cubie);
      cubeRoot.add(cubie);
    }
  }
  createCubies();

  function snapQuat(q) {
    const m = new THREE.Matrix4().makeRotationFromQuaternion(q);
    const e = m.elements;
    for (const i of [0,1,2,4,5,6,8,9,10]) e[i] = Math.round(e[i]);
    return new THREE.Quaternion().setFromRotationMatrix(m).normalize();
  }
  function rotateInstant(move) {
    const { face, turns } = move;
    const axis = FACE[face].axis;
    const angle = -turns * Math.PI / 2;
    const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    cubies.forEach(c => {
      if (c.position.dot(axis) > .5) {
        c.position.applyQuaternion(q);
        c.position.set(Math.round(c.position.x), Math.round(c.position.y), Math.round(c.position.z));
        c.quaternion.premultiply(q);
        c.quaternion.copy(snapQuat(c.quaternion));
      }
    });
  }
  function cancelAnimation() {
    const motion = activeMotion;
    if (!motion) return false;
    activeMotion = null;
    if (motion.frameId) cancelAnimationFrame(motion.frameId);
    motion.selected.forEach((cubie, index) => {
      motion.pivot.remove(cubie);
      cubeRoot.add(cubie);
      cubie.position.copy(motion.startPositions[index]);
      cubie.quaternion.copy(motion.startQuaternions[index]);
    });
    scene.remove(motion.pivot);
    motion.resolve(false);
    return true;
  }
  function reset() {
    cancelAnimation();
    cubies.forEach(c => {
      if (c.parent !== cubeRoot) {
        c.parent?.remove(c);
        cubeRoot.add(c);
      }
      c.position.copy(c.userData.initial);
      c.quaternion.identity();
    });
  }
  function applyFocus(focus = 'full', keepCenters = true) {
    const gray = '#7d8794';
    cubies.forEach(c => {
      const stickers = c.userData.stickers || [];
      const isCenter = stickers.length === 1;
      let highlight = focus === 'full';
      const isWhiteLayerPiece = stickers.includes('white') && (stickers.length === 2 || stickers.length === 3);
      if (focus === 'whiteEdges') highlight = stickers.length === 2 && stickers.includes('white');
      if (focus === 'whiteCross') highlight = stickers.length === 2 && stickers.includes('white');
      if (focus === 'whiteCorners') highlight = isWhiteLayerPiece;
      if (focus === 'f2lPairs') highlight =
        (stickers.length === 3 && stickers.includes('white')) ||
        (stickers.length === 2 && !stickers.includes('yellow') && !stickers.includes('white'));
      if (focus === 'middleEdges') highlight = isWhiteLayerPiece ||
        (stickers.length === 2 && !stickers.includes('yellow') && !stickers.includes('white'));
      if (focus === 'yellowCross') highlight = stickers.length === 2 && stickers.includes('yellow');
      if (focus === 'yellowEdges') highlight = stickers.length === 2 && stickers.includes('yellow');
      if (focus === 'yellowEdgesAndCorners') highlight = stickers.includes('yellow') && (stickers.length === 2 || stickers.length === 3);
      if (focus === 'yellowCorners') highlight = stickers.length === 3 && stickers.includes('yellow');
      c.userData.materials.forEach((mat, index) => {
        if (c.userData.faceStickerIndexes[index]) {
          const colorName = ['red','orange','yellow','white','blue','green'][index];
          const colorMap = { red: PALETTE.red, orange: PALETTE.orange, yellow: PALETTE.yellow, white: PALETTE.white, blue: PALETTE.blue, green: PALETTE.green };
          const showCenter = isCenter; // centers always remain colored as orientation references
          const showSticker = focus === 'full' || showCenter ||
            (highlight && !(focus === 'whiteEdges' && colorName !== 'white') &&
             !(focus === 'yellowCross' && colorName !== 'yellow'));
          mat.color.set(showSticker ? colorMap[colorName] : gray);
        }
      });
    });
  }
  function settleMotion(motion) {
    if (!motion || activeMotion !== motion) return false;
    if (motion.frameId) cancelAnimationFrame(motion.frameId);
    motion.pivot.quaternion.setFromAxisAngle(motion.axis, motion.targetAngle);
    motion.pivot.updateMatrixWorld(true);
    motion.selected.forEach(c => {
      const worldPos = c.getWorldPosition(new THREE.Vector3());
      const worldQuat = c.getWorldQuaternion(new THREE.Quaternion());
      motion.pivot.remove(c);
      cubeRoot.add(c);
      c.position.set(Math.round(worldPos.x), Math.round(worldPos.y), Math.round(worldPos.z));
      c.quaternion.copy(snapQuat(worldQuat));
    });
    scene.remove(motion.pivot);
    activeMotion = null;
    motion.resolve(true);
    return true;
  }
  function finishAnimation() {
    return settleMotion(activeMotion);
  }
  function animate(move, duration = 580) {
    if (!move) return Promise.resolve(false);
    cancelAnimation();
    const axis = FACE[move.face].axis;
    const targetAngle = -move.turns * Math.PI / 2;
    const pivot = new THREE.Group();
    scene.add(pivot);
    const selected = cubies.filter(c => c.position.dot(axis) > .5);
    const startPositions = selected.map(c => c.position.clone());
    const startQuaternions = selected.map(c => c.quaternion.clone());
    selected.forEach(c => pivot.add(c));
    const start = performance.now();
    const total = Math.max(80, Number(duration) || 580);

    return new Promise(resolve => {
      const motion = { pivot, selected, startPositions, startQuaternions, axis, targetAngle, frameId: 0, resolve };
      activeMotion = motion;
      function frame(now) {
        if (activeMotion !== motion) return;
        const t = Math.min(1, (now - start) / total);
        const eased = 1 - Math.pow(1 - t, 3);
        pivot.quaternion.setFromAxisAngle(axis, targetAngle * eased);
        if (t < 1) {
          motion.frameId = requestAnimationFrame(frame);
          return;
        }
        settleMotion(motion);
      }
      motion.frameId = requestAnimationFrame(frame);
    });
  }
  function setCamera(preset) {
    const positions = {
      // Slightly more depth than width makes blue/F unambiguously the front face.
      standard: new THREE.Vector3(5.4, 6, 7.2),
      below: new THREE.Vector3(5.4, -6, 7.2),
    };
    const target = positions[preset] || positions.standard;
    camera.position.copy(target);
    camera.lookAt(0, 0, 0);
    controls.target.set(0, 0, 0);
    controls.update();
  }
  function getViewFaces() {
    camera.updateMatrixWorld(true);
    const cameraQuaternion = camera.getWorldQuaternion(new THREE.Quaternion());
    const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cameraQuaternion).normalize();
    const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(cameraQuaternion).normalize();
    const towardCamera = camera.position.clone().normalize();
    const opposite = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'L', L: 'R' };
    const priority = ['F', 'R', 'U', 'B', 'L', 'D'];
    const bestFace = (direction, candidates) => candidates.reduce((best, face) => {
      if (!best) return face;
      const score = FACE[face].axis.dot(direction);
      const bestScore = FACE[best].axis.dot(direction);
      return score > bestScore + 1e-6 ? face : best;
    }, null);
    const front = bestFace(towardCamera, priority);
    const back = opposite[front];
    const remaining = priority.filter(face => face !== front && face !== back);
    const right = bestFace(cameraRight, remaining);
    const left = opposite[right];
    const vertical = remaining.filter(face => face !== right && face !== left);
    const top = bestFace(cameraUp, vertical);
    const bottom = opposite[top];
    return { front, back, right, left, top, bottom };
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement || canvas);
  resize();
  const clock = new THREE.Clock();
  function render() {
    requestAnimationFrame(render);
    const dt = Math.min(clock.getDelta(), .05);
    controls.update(dt);
    renderer.render(scene, camera);
  }
  render();
  return { reset, cancelAnimation, finishAnimation, rotateInstant, animate, setCamera, getViewFaces, applyFocus, controls, renderer, scene, camera, cubies };
}

const hero3d = makeCubeScene(document.querySelector('#hero-cube'), { hero: true });
const cube3d = makeCubeScene(document.querySelector('#main-cube'));
const syncMoveViewToggle = document.querySelector('#sync-move-view');
const FIXED_SYMBOL_VIEW = { front: 'F', back: 'B', right: 'R', left: 'L', top: 'U', bottom: 'D' };

function getMoveSymbolView() {
  return syncMoveViewToggle.checked ? cube3d.getViewFaces() : FIXED_SYMBOL_VIEW;
}

function refreshMoveSymbols() {
  renderMoveList();
  const activeIndex = animatingMoveIndex >= 0 ? animatingMoveIndex : stepIndex;
  const activeMove = currentMoves[activeIndex];
  if (activeMove) moveSymbolEl.innerHTML = moveGlyphSvg(activeMove, getMoveSymbolView());
}

cube3d.controls.addEventListener('change', () => {
  if (!syncMoveViewToggle.checked) return;
  refreshMoveSymbols();
});

syncMoveViewToggle.addEventListener('change', refreshMoveSymbols);

function stopPlayback() {
  running = false;
  loopToken++;
  playButton.innerHTML = '<span>▶</span> Přehrát postup';
  lessonStatus.textContent = 'PŘIPRAVENO';
}
function loadVariant() {
  stopPlayback();
  queuedStepDirections.length = 0;
  moveGeneration++;
  cube3d.cancelAnimation();
  activeAnimation = false;
  const variant = STAGES[stageIndex].variants[variantIndex];
  currentMoves = variant.moves;
  currentSetup = variant.setup || [];
  currentGroups = variant.moveGroups || [];
  currentAlgorithm = variant.algorithm || '';
  animatingMoveIndex = -1;
  cube3d.reset();
  cube3d.applyFocus(variant.focus || 'full', variant.keepCenters !== false);
  const phaseCamera = variant.camera || (stageIndex === 1 ? 'below' : 'standard');
  cube3d.setCamera(phaseCamera);
  document.querySelectorAll('.camera-button').forEach(button => {
    button.classList.toggle('active', button.dataset.camera === phaseCamera);
  });
  currentSetup.forEach(m => cube3d.rotateInstant(m));
  stepIndex = 0;
  phaseTitle.textContent = STAGES[stageIndex].title;
  phaseIntro.textContent = STAGES[stageIndex].intro;
  phaseKicker.textContent = `FÁZE ${stageIndex + 1} / 9`;
  variantTitle.textContent = variant.title;
  variantDescription.textContent = variant.description;
  renderAlgorithmVisual(variant);
  variantOrientation.textContent = variant.orientation;
  variantTip.textContent = variant.tip;
  const algorithmNote = document.querySelector('#algorithm-note');
  algorithmNote.hidden = !currentAlgorithm;
  algorithmNote.textContent = currentAlgorithm;
  const infoOnly = variant.infoOnly === true;
  playButton.disabled = infoOnly || currentMoves.length === 0;
  document.querySelector('#next-button').disabled = infoOnly || currentMoves.length === 0;
  document.querySelector('#previous-button').disabled = infoOnly || currentMoves.length === 0 || stepIndex <= 0;
  moveListTitle.textContent = infoOnly ? 'Co zkontrolovat' : 'Tahy podle pohledu';
  moveCountSmall.textContent = infoOnly ? 'KONTROLA' : `${currentMoves.length} ${currentMoves.length === 1 ? 'TAH' : 'TAHŮ'}`;
  renderMoveList();
  updateMoveDisplay();
  renderPhaseCards();
}
function renderPhaseCards() {
  stageGrid.innerHTML = '';
  STAGES.forEach((stage, i) => {
    const card = document.createElement('button');
    card.className = `phase-card${i === stageIndex ? ' active' : ''}`;
    card.type = 'button';
    card.innerHTML = `<span class="phase-thumb" aria-hidden="true">${cubeSvgMarkup(i)}</span><span class="phase-info"><small>FÁZE ${i + 1}</small><strong>${stage.title}</strong></span><span class="phase-chevron">›</span>`;
    card.addEventListener('click', () => {
      stageIndex = i;
      variantIndex = 0;
      populateVariantSelect();
      loadVariant();
      document.querySelector('#pruvodce').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    stageGrid.append(card);
  });
  progressLabel.textContent = `Fáze ${stageIndex + 1} z 9`;
  overallProgress.style.width = `${((stageIndex + 1) / 9) * 100}%`;
}
function populateVariantSelect() {
  variantSelect.innerHTML = '';
  STAGES[stageIndex].variants.forEach((variant, i) => {
    const option = document.createElement('option');
    option.value = String(i);
    option.textContent = variant.title;
    variantSelect.append(option);
  });
  variantSelect.value = String(variantIndex);
}
function renderMoveList() {
  moveList.innerHTML = '';
  const view = getMoveSymbolView();
  currentMoves.forEach((move, i) => {
    const group = currentGroups.find(item => item.start === i);
    if (group) {
      const heading = document.createElement('div');
      heading.className = 'move-group-heading';
      heading.textContent = group.label;
      moveList.append(heading);
    }
    const row = document.createElement('button');
    row.type = 'button';
    const isPlaying = i === animatingMoveIndex;
    row.className = `move-symbol-card${i === stepIndex ? ' active' : ''}${i < stepIndex ? ' done' : ''}${isPlaying ? ' playing' : ''}`;
    row.setAttribute('aria-label', 'Tah ' + (i + 1) + ': ' + moveText(move));
    if (isPlaying) row.setAttribute('aria-current', 'step');
    row.innerHTML =
      '<span class="move-symbol-number">' + (i + 1) + '</span>' +
      '<span class="move-symbol-art">' + moveGlyphSvg(move, view) + '</span>' +
      '<span class="move-symbol-face">' + FACE[move.face].side + '</span>' +
      '<span class="move-symbol-position">' + moveViewPosition(move.face, view) + '</span>' +
      '<span class="move-symbol-turn">' +
        (move.turns === 2 ? 'Půl otáčky · 180°' : move.turns === 1 ? '90° · po směru' : '90° · proti směru') +
      '</span>' +
      (i < stepIndex ? '<span class="move-symbol-check" aria-hidden="true">✓</span>' : '') +
      (isPlaying ? '<span class="move-symbol-live">PROBÍHÁ</span>' : '');
    row.addEventListener('click', () => jumpTo(i));
    moveList.append(row);
  });
}
function updateMoveDisplay() {
  const count = currentMoves.length;
  const infoOnly = STAGES[stageIndex].variants[variantIndex].infoOnly === true;
  const pct = count ? Math.round(stepIndex / count * 100) : 0;
  sequenceCount.textContent = infoOnly ? 'Bez algoritmu' : `${stepIndex} / ${count} tahů`;
  sequencePercent.textContent = infoOnly ? '—' : `${pct} %`;
  sequenceProgress.style.width = `${pct}%`;
  const active = currentMoves[stepIndex];
  if (active) {
    moveTitle.textContent = moveText(active);
    moveSubtitle.textContent = `Tah ${stepIndex + 1} z ${count}`;
    moveSymbolEl.innerHTML = moveGlyphSvg(active, getMoveSymbolView());
  } else {
    const infoOnly = STAGES[stageIndex].variants[variantIndex].infoOnly === true;
    moveTitle.textContent = infoOnly ? 'Informativní fáze' : count ? 'Ukázka dokončena' : 'Připraveno';
    moveSubtitle.textContent = infoOnly ? 'V této fázi se kontroluje stav kostky, neprovádí se algoritmus.' : count ? 'Můžeš si přehrát postup znovu.' : 'Vyber tah a spusť animaci.';
    moveSymbolEl.textContent = infoOnly ? 'i' : '✓';
  }
  lessonStatus.textContent = infoOnly ? i18nText('information') : stepIndex === count ? i18nText('done') : stepIndex ? i18nText('inProgress') : i18nText('ready');
  document.querySelector('#previous-button').disabled = infoOnly || count === 0 || stepIndex <= 0;
  renderMoveList();
}
async function playOne(direction = 1) {
  if (activeAnimation) return false;
  const moveIndex = direction > 0 ? stepIndex : stepIndex - 1;
  if (moveIndex < 0 || moveIndex >= currentMoves.length) return false;
  const sourceMove = currentMoves[moveIndex];
  const move = direction > 0
    ? sourceMove
    : { face: sourceMove.face, turns: sourceMove.turns === 2 ? 2 : -sourceMove.turns };
  activeAnimation = true;
  animatingMoveIndex = moveIndex;
  renderMoveList();
  const generation = moveGeneration;
  moveTitle.textContent = moveText(move);
  moveSubtitle.textContent = direction > 0
    ? `Provádí se tah ${moveIndex + 1} z ${currentMoves.length}`
    : `Vrací se tah ${moveIndex + 1} z ${currentMoves.length}`;
  moveSymbolEl.innerHTML = moveGlyphSvg(move, getMoveSymbolView());
  const duration = 560 * Number(document.querySelector('#speed-select').value || 1);
  try {
    const completed = await cube3d.animate(move, duration);
    if (!completed || generation !== moveGeneration) return false;
    stepIndex += direction;
    animatingMoveIndex = -1;
    updateMoveDisplay();
    return true;
  } catch (error) {
    console.error('Animace tahu selhala:', error);
    showToast(i18nText('animationError'));
    return false;
  } finally {
    if (generation === moveGeneration) {
      activeAnimation = false;
      animatingMoveIndex = -1;
      renderMoveList();
    }
  }
}
async function drainStepQueue() {
  if (stepQueueRunning) return;
  stepQueueRunning = true;
  try {
    while (queuedStepDirections.length) {
      if (activeStepPromise) await activeStepPromise;
      if (!queuedStepDirections.length) break;
      const direction = queuedStepDirections.shift();
      if (direction > 0 && stepIndex >= currentMoves.length) await jumpTo(0, true);
      if (direction < 0 && stepIndex <= 0) continue;
      const task = playOne(direction);
      activeStepPromise = task;
      await task;
      if (activeStepPromise === task) activeStepPromise = null;
    }
  } finally {
    stepQueueRunning = false;
    activeStepPromise = null;
    if (queuedStepDirections.length) drainStepQueue();
  }
}
function enqueueStep(direction) {
  if (!currentMoves.length) return;
  stopPlayback();
  queuedStepDirections.push(direction);
  if (activeAnimation) cube3d.finishAnimation();
  drainStepQueue();
}
async function playAll() {
  if (running) { stopPlayback(); return; }
  if (stepQueueRunning || activeAnimation) return;
  if (!currentMoves.length) return;
  if (stepIndex >= currentMoves.length) await jumpTo(0);
  running = true;
  const token = ++loopToken;
  playButton.innerHTML = '<span>Ⅱ</span> ' + i18nText('pause');
  lessonStatus.textContent = i18nText('playing');
  while (running && token === loopToken && stepIndex < currentMoves.length) {
    const task = playOne(1);
    activeStepPromise = task;
    const ok = await task;
    if (activeStepPromise === task) activeStepPromise = null;
    if (!ok) break;
    await new Promise(resolve => setTimeout(resolve, 190));
  }
  if (token === loopToken) stopPlayback();
}
async function jumpTo(index, preserveQueuedSteps = false) {
  stopPlayback();
  if (!preserveQueuedSteps) queuedStepDirections.length = 0;
  moveGeneration++;
  cube3d.cancelAnimation();
  activeAnimation = false;
  animatingMoveIndex = -1;
  const target = Math.max(0, Math.min(currentMoves.length, index));
  const variant = STAGES[stageIndex].variants[variantIndex];
  cube3d.reset();
  cube3d.applyFocus(variant.focus || 'full', variant.keepCenters !== false);
  currentSetup.forEach(m => cube3d.rotateInstant(m));
  for (let i = 0; i < target; i++) cube3d.rotateInstant(currentMoves[i]);
  stepIndex = target;
  updateMoveDisplay();
}

variantSelect.addEventListener('change', () => {
  variantIndex = Number(variantSelect.value);
  loadVariant();
});
document.querySelector('#play-button').addEventListener('click', playAll);
document.querySelector('#next-button').addEventListener('click', () => enqueueStep(1));
document.querySelector('#previous-button').addEventListener('click', () => enqueueStep(-1));
document.querySelector('#reset-button').addEventListener('click', () => jumpTo(0));
document.querySelector('#speed-select').addEventListener('change', e => { speed = Number(e.target.value); });
document.querySelectorAll('.camera-button').forEach(button => {
  button.addEventListener('click', () => {
    cube3d.setCamera(button.dataset.camera);
    document.querySelectorAll('.camera-button').forEach(b => b.classList.toggle('active', b === button));
  });
});

document.querySelectorAll('.concept-art[data-concept]').forEach(el => {
  el.innerHTML = conceptArtSvg(el.dataset.concept);
});
populateVariantSelect();
loadVariant();
