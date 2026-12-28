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
    preIntro: 'Toto je první fáze skládání. Začátečníci si pomáhají „bílou kopretinou“, protože usnadňuje natáčení hran a umisťování ke správným stranám na bílé straně. Lze rovnou skládat bílý kříž s tím, že se hrany umisťují už správně natočené a na správné místo pomocí otáčení bílé strany, ale to prozatím nechme.',
    intro: 'Dostaň čtyři bílé hrany kolem žlutého středu. Druhou barvu každé hrany zatím neřeš. Pokud je místo, kam chceš bílou nálepku přesunout, už obsazené jinou bílou hranou, nejprve otoč žlutou horní stranou tak, aby se uvolnilo volné místo.',
    variants: [
      { focus: 'whiteEdges', title: 'Bílá nálepka dole', description: 'Najdi bílou hranu na spodní straně. Otoč její sousední boční stranu o půl otáčky a přesuň bílou nálepku nahoru k žlutému středu.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: [], moves: seq(['F2']), tip: 'Při půl otáčce se spodní bílá nálepka dostane na horní stranu.' },
      { focus: 'whiteEdges', title: 'Bílá nálepka na boku', description: 'Ukázková hrana má bílou nálepku na přední ploše. Otoč červenou pravou stranu tak, aby se bílá nálepka přesunula nahoru.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: seq(['R']), moves: seq(['R']), tip: 'Kostku nepřetáčej. Sleduj bílou nálepku na hraně mezi modrou a červenou stranou.' },
      {
        focus: 'whiteEdges',
        title: 'Tři správné hrany · jedna špatně natočená',
        description: 'Ukázka situace, kdy je potřeba změnit orientaci jedné hrany, ale ostatní místa kolem žlutého středu už jsou obsazená správně.',
        orientation: 'Žlutá nahoře · tři bílé nálepky míří nahoru · špatně natočená bílo-oranžová hrana je vpředu nahoře mezi žlutým a modrým středem.',
        setup: seq(['F', 'D', 'F', 'L2', 'B2', "R'", 'U']),
        moves: seq(['F', "U'", 'R']),
        tip: 'Po sekvenci zůstanou všechny čtyři bílé hrany kolem žlutého středu. Špatně natočená hrana se přesune dopředu-vpravo mezi žlutý a červený střed a její bílá nálepka bude mířit nahoru.'
      }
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
    intro: 'Nyní vložíme hrany prostřední vrstvy. Jsou to hrany, které nemají ani žlutou, ani bílou nálepku. Vyber libovolnou takovou hranu v horní žluté vrstvě a otáčej žlutou horní stranou, dokud její boční barva nebude souhlasit s barvou bočního středu. Tím ji dostaneš do výchozí pozice pro vložení.',
    variants: [
      { focus: 'middleEdges', title: 'Vložení vpravo', description: 'Druhá barva hrany patří k červenému středu. Hranu srovnej nad modrý střed a proveď pravé vložení.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo.', setup: invert(seq(['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F'])), moves: seq(['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F']), tip: 'Hranu se žlutou nálepkou nech v horní vrstvě; patří do poslední fáze.' },
      { focus: 'middleEdges', title: 'Vložení vlevo', description: 'Druhá barva hrany patří k oranžovému středu. Hranu srovnej nad modrý střed a proveď levé vložení.', orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · oranžová vlevo.', setup: invert(seq(["U'", "L'", 'U', 'L', 'U', 'F', "U'", "F'"])), moves: seq(["U'", "L'", 'U', 'L', 'U', 'F', "U'", "F'"]), tip: 'Hranu se žlutou nálepkou nech v horní vrstvě; patří do poslední fáze.' }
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
    intro: 'Cílem této fáze je srovnat boční barvy všech čtyř žlutých hran s odpovídajícími středy. Mohou nastat tři typické varianty rozmístění hran, které najdeš v ukázkách níže. Všechny lze vyřešit opakováním jednoho jednoduchého algoritmu: nastav dvě nesrovnané hrany dopředu a vlevo, proveď algoritmus a zkontroluj výsledek. Pro konkrétní situace jsou v ukázkách také přímější, rychlejší postupy.',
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
        focus: 'yellowOppositeEdgesAndCorners',
        diagramSelection: 'yellow-edge-alignment',
        title: 'Doplňkově · prohození dvou protilehlých hran',
        description: 'Tento pokročilejší postup prohodí dvě protilehlé horní hrany a současně dva horní rohy. Nejde tedy jen o výměnu hran. Po tomto algoritmu mohou být rohy na jiných místech; následující fáze je srovná bez ohledu na to, kde se právě nacházejí.',
        orientation: 'Žlutá nahoře · modrá vpředu · prohozené hrany vlevo a vpravo.',
        setup: invert(seq(['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"])),
        moves: seq(['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"]),
        camera: 'standard',
        algorithm: 'Doplňkový T-postup prohodí dvě protilehlé hrany a současně dva rohy. Jejich nové pozice nyní nemusíš řešit: v následující fázi se rohy srovnají bez ohledu na to, kde se po tomto postupu nacházejí.',
        tip: 'Po tomto postupu není nutné rohy vracet na původní místa. Pokračuj do následující fáze, která je srovná bez ohledu na jejich aktuální pozice.'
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
    intro: 'Kostka už je téměř složená: všechny rohy jsou na správných místech, ale některé žluté nálepky ještě nemíří nahoru. Cílem této poslední fáze je natočit všechny rohy tak, aby žluté nálepky směřovaly nahoru. Rohy nelze dokončit jeden po druhém jako samostatné dílky. Používá se jeden souvislý postup: základní čtyřtahový algoritmus se u každého rohu opakuje 2× nebo 4× podle toho, kam míří žlutá nálepka. Mezi rohy otáčej pouze žlutou horní vrstvou. Během postupu může kostka po správném natočení jednoho rohu vypadat rozházeně. To je v pořádku — pokračuj bez přerušení, dokud nejsou natočené všechny rohy.',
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
        description: 'Otoč kostku tak, aby nesprávně natočený roh byl v pracovní pozici vpravo nahoře vpředu. Podívej se, kam míří jeho žlutá nálepka: pokud do strany, proveď základní čtyřtahový algoritmus 2×; pokud dopředu, proveď ho 4×. Po správném natočení musí roh zůstat na svém místě a žlutá nálepka mířit nahoru. Potom otoč pouze žlutou horní vrstvu tak, aby se další špatně natočený roh dostal na stejnou pracovní pozici, a postup zopakuj.',
        orientation: 'Žlutá nahoře · bílá dole · modrá vpředu · červená vpravo. Pracovní roh je vpravo nahoře vpředu.',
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
        algorithm: 'Základní čtyřtahový algoritmus opakuj 2×, pokud žlutá nálepka míří do strany, a 4×, pokud míří dopředu. Každé opakování dokonči celé. Potom otoč pouze žlutou horní vrstvu a přiveď další špatně natočený roh na pracovní pozici vpravo nahoře vpředu. Stejně pokračuj, dokud všechny žluté nálepky nebudou mířit nahoru.',
        tip: 'Po správném natočení jednoho rohu může zbytek kostky vypadat rozházeně. Je to očekávaná součást postupu. Nepokoušej se kostku průběžně skládat zpět ani algoritmus nepřerušuj. Mezi jednotlivými rohy otáčej pouze žlutou horní vrstvou a dokonči celý postup.'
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


const TRANSLATION_VARIANT = (title, description, orientation, tip, algorithm, moveGroups) => {
  const item = { title, description, orientation, tip };
  if (algorithm) item.algorithm = algorithm;
  if (moveGroups) item.moveGroups = moveGroups;
  return item;
};

const BASE_UI = {
  pause: 'Pozastavit',
  playing: 'PŘEHRÁVÁNÍ',
  animationError: 'Animaci se nepodařilo dokončit. Zkus tah resetovat.',
  information: 'INFORMACE',
  done: 'DOKONČENO',
  inProgress: 'ROZEHRÁNO',
  ready: 'PŘIPRAVENO',
  noAlgorithm: 'Bez algoritmu',
  infoPhase: 'Informativní fáze',
  demoDone: 'Ukázka dokončena',
  prepared: 'Připraveno',
  chooseAndPlay: 'Vyber tah a spusť animaci.',
  checkingOnly: 'V této fázi se kontroluje stav kostky, neprovádí se algoritmus.',
  playAgain: 'Můžeš si přehrát postup znovu.',
  stepLabel: 'Tah',
  moveLabel: 'TAH',
  movesLabel: 'TAHŮ',
  halfTurn: 'Půl otáčky · 180°',
  clockwise: '90° · po směru',
  counterClockwise: '90° · proti směru',
  frontInView: 'vpředu v pohledu',
  backInView: 'vzadu v pohledu',
  rightInView: 'vpravo v pohledu',
  leftInView: 'vlevo v pohledu',
  topInView: 'nahoře v pohledu',
  bottomInView: 'dole v pohledu',
  rear: 'ZADNÍ',
  resetToast: 'Animace se nepodařila dokončit. Zkus tah resetovat.',
  selectMove: 'Vyber tah a spusť animaci.',
  phaseWord: 'Fáze',
  phaseOf: 'z',
  phaseNumber: 'FÁZE',
  moveRunning: 'Provádí se tah',
  moveReturning: 'Vrací se tah',
  checkingList: 'Co zkontrolovat',
  checking: 'KONTROLA'
};

const CS_STATIC_UI = {
  navStages: 'Fáze skládání', navGuide: '3D průvodce', navBasics: 'Základy', topLink: 'Prohlédnout fáze',
  eyebrow: 'INTERAKTIVNÍ NÁVOD PRO ZAČÁTEČNÍKY', heroTitle: 'Slož svou první<br><em>Rubikovu kostku.</em>',
  heroLead: 'Devět přehledných fází. Každý tah si můžeš přehrát v animovaném 3D modelu a prohlédnout ze všech stran.',
  heroAction: 'Začít skládat', heroNote: 'Bez tahové notace. Jen barvy, šipky a pohyb.',
  orientationAria: 'Pevná orientace kostky', yellowTop: 'Žlutá nahoře', blueFront: 'Modrá vpředu', redRight: 'Červená vpravo',
  heroCaption: '3D MODEL · OTÁČEJ MYŠÍ', introKicker: 'JAK TO FUNGUJE', introHeading: 'Uč se pohybem, ne zpaměti.',
  introText: 'Vyber fázi, zvol variantu a přehrávej tahy pomalu. Kostka zachovává stále stejnou orientaci: žlutá nahoře, bílá dole, modrá vpředu a červená vpravo. Kameru můžeš volně otáčet kolem kostky.',
  phaseKicker: 'TVŮJ POSTUP', phaseHeading: 'Fáze skládání', progressTemplate: 'Fáze {n} z 9',
  variantLabel: 'UKÁZKOVÁ SITUACE', viewerLabel: 'ŽIVÝ 3D MODEL', cameraLabel: 'Pohled kamery',
  cameraStandard: 'Základní', cameraBelow: 'Zespodu', cameraStandardTitle: 'Pohled zepředu zprava shora',
  cameraBelowTitle: 'Kamera zespodu – bílá strana', viewportHint: 'TAHEJ PRO ZMĚNU POHLEDU',
  cubeTop: 'HORNÍ · ŽLUTÁ', cubeBottom: 'SPODNÍ · BÍLÁ', cubeFront: 'PŘEDEK · MODRÁ', cubeRight: 'PRAVÁ · ČERVENÁ',
  currentMove: 'AKTUÁLNÍ TAH', readySubtitle: 'Vyber tah a spusť animaci.',
  resetTitle: 'Vrátit ukázkový stav', previousTitle: 'Předchozí tah', nextTitle: 'Další tah',
  play: 'Přehrát postup', speed: 'RYCHLOST', slow: 'Pomalu', normal: 'Normálně', fast: 'Rychle',
  doingNow: 'CO PRÁVĚ DĚLÁŠ', orientation: 'ORIENTACE KOSTKY', algorithmOverview: 'PŘEHLED ALGORITMU',
  beforeGoal: 'VÝCHOZÍ STAV / CÍL', moveList: 'Tahy v symbolech', syncSymbols: 'Symboly podle pohledu 3D modelu',
  syncOff: 've výchozím stavu vypnuto', lessonTip: 'TIP', basicsKicker: 'ZÁKLADY', basicsHeading: 'Poznej dílky kostky',
  basicsIntro: 'Středy určují barvy stran. Hrany a rohy se přesouvají.',
  notationTitle: 'Standardní tahová notace', notationIntro: 'Notace používá písmena pro jednotlivé strany kostky. Zápis vždy vychází z přední strany, kterou sis zvolil: F je právě tato přední strana, U horní, D dolní, R pravá, L levá a B zadní.', notationDirection: 'Směr po nebo proti směru hodinových ručiček se určuje při pohledu kolmo přímo na otáčenou stranu, ne z pohledu na celou kostku.', notationQuarter: 'Bez značky: otočení o 90° po směru hodinových ručiček.', notationPrime: 'Apostrof (′): otočení o 90° proti směru hodinových ručiček.', notationHalf: 'Číslo 2: otočení o 180°. Směr není důležitý.', notationSymbols: 'V ukázkách používáme také šipky na mřížce 3×3: šipka ukazuje směr otočení při pohledu přímo na danou stranu; dvě šipky a označení 180° znamenají půl otáčky.', notationUp: 'horní', notationDown: 'dolní', notationFront: 'přední', notationBack: 'zadní', notationRight: 'pravá', notationLeft: 'levá',
  centerTitle: 'Střed', centerDescription: 'Jedno barevné políčko. Určuje barvu celé strany a při skládání zůstává na místě.',
  edgeTitle: 'Hrana', edgeDescription: 'Dvě barevná políčka. Spojuje dvě strany kostky.',
  cornerTitle: 'Roh', cornerDescription: 'Tři barevná políčka. Setkávají se tu tři strany kostky.',
  footerText: 'Interaktivní průvodce skládáním Rubikovy kostky 3×3.', footerLicense: 'Licence CC BY-NC-SA 4.0', footerThirdParty: 'Použité knihovny', backTop: 'Zpět nahoru',
  language: 'Jazyk stránky', switchToLight: 'Světlý režim', switchToDark: 'Tmavý režim', pageTitle: 'Rubikova kostka 3×3 — interaktivní 3D průvodce', metaDescription: 'Interaktivní 3D návod pro začátečníky: naučte se složit Rubikovu kostku 3×3 krok za krokem.',
  ...BASE_UI
};

const APP_I18N = {
  en: {
    ui: {
      navStages: 'Solving stages', navGuide: '3D guide', navBasics: 'Basics', topLink: 'Explore stages',
      eyebrow: 'INTERACTIVE BEGINNER GUIDE', heroTitle: 'Solve your first<br><em>Rubik’s Cube.</em>',
      heroLead: 'Nine clear stages. Play every move in an animated 3D model and inspect the cube from every side.',
      heroAction: 'Start solving', heroNote: 'No move notation. Just colours, arrows and movement.',
      orientationAria: 'Fixed cube orientation', yellowTop: 'Yellow on top', blueFront: 'Blue in front', redRight: 'Red on the right',
      heroCaption: '3D MODEL · DRAG TO ROTATE', introKicker: 'HOW IT WORKS', introHeading: 'Learn by moving, not memorising.',
      introText: 'Choose a stage, select a situation and play the moves slowly. The cube keeps the same orientation: yellow on top, white on the bottom, blue in front and red on the right. You can freely rotate the camera around the cube.',
      phaseKicker: 'YOUR PROGRESS', phaseHeading: 'Solving stages', progressTemplate: 'Stage {n} of 9',
      variantLabel: 'SAMPLE SITUATION', viewerLabel: 'LIVE 3D MODEL', cameraLabel: 'Camera view',
      cameraStandard: 'Default', cameraBelow: 'From below', cameraStandardTitle: 'View from above, front and right',
      cameraBelowTitle: 'Camera underneath – white face', viewportHint: 'DRAG TO CHANGE VIEW',
      cubeTop: 'TOP · YELLOW', cubeBottom: 'BOTTOM · WHITE', cubeFront: 'FRONT · BLUE', cubeRight: 'RIGHT · RED',
      currentMove: 'CURRENT MOVE', readySubtitle: 'Choose a move and play the animation.',
      resetTitle: 'Reset sample position', previousTitle: 'Previous move', nextTitle: 'Next move',
      play: 'Play sequence', speed: 'SPEED', slow: 'Slow', normal: 'Normal', fast: 'Fast',
      doingNow: 'WHAT YOU ARE DOING', orientation: 'CUBE ORIENTATION', algorithmOverview: 'ALGORITHM OVERVIEW',
      beforeGoal: 'START / GOAL', moveList: 'Moves in symbols', syncSymbols: 'Symbols follow the 3D view',
      syncOff: 'off by default', lessonTip: 'TIP', basicsKicker: 'BASICS', basicsHeading: 'Get to know the cube pieces',
      basicsIntro: 'Centres define the face colours. Edges and corners move.',
      notationTitle: 'Standard move notation', notationIntro: 'Notation uses letters for the cube faces. It is based on the chosen front face: F is that front face, U is up, D is down, R is right, L is left and B is back.', notationDirection: 'Clockwise or counter-clockwise is determined while looking straight at the face being turned, perpendicular to it—not from the front view of the whole cube.', notationQuarter: 'No suffix: turn 90° clockwise.', notationPrime: 'Prime (′): turn 90° counter-clockwise.', notationHalf: 'Number 2: turn 180°. The direction does not matter.', notationSymbols: 'Move diagrams also use arrows on a 3×3 grid: the arrow shows the direction when looking directly at that face; two arrows and 180° mean a half-turn.', notationUp: 'up', notationDown: 'down', notationFront: 'front', notationBack: 'back', notationRight: 'right', notationLeft: 'left',
      centerTitle: 'Centre', centerDescription: 'One coloured sticker. It defines the colour of the whole face and stays in place while solving.',
      edgeTitle: 'Edge', edgeDescription: 'Two coloured stickers. It connects two faces of the cube.',
      cornerTitle: 'Corner', cornerDescription: 'Three coloured stickers. Three faces of the cube meet at a corner.',
      footerText: 'Interactive guide to solving a 3×3 Rubik’s Cube.', footerLicense: 'CC BY-NC-SA 4.0 license', footerThirdParty: 'Third-party notices', backTop: 'Back to top',
      language: 'Page language', switchToLight: 'Light mode', switchToDark: 'Dark mode', pageTitle: 'Rubik’s Cube 3×3 — interactive 3D guide', metaDescription: 'An interactive 3D beginner guide to solving a 3×3 Rubik’s Cube step by step.',
      pause: 'Pozastavit', playing: 'PLAYING', animationError: 'The animation could not finish. Reset the move and try again.',
      information: 'INFO', done: 'DONE', inProgress: 'IN PROGRESS', ready: 'READY', noAlgorithm: 'No algorithm',
      infoPhase: 'Information', demoDone: 'Sequence complete', prepared: 'Ready', chooseAndPlay: 'Choose a move and play the animation.',
      checkingOnly: 'This stage checks the cube state; no algorithm is performed here.', playAgain: 'You can play the sequence again.',
      stepLabel: 'Move', moveLabel: 'MOVE', movesLabel: 'MOVES', halfTurn: 'Half turn · 180°', clockwise: '90° · clockwise', counterClockwise: '90° · counter-clockwise',
      frontInView: 'front in view', backInView: 'back in view', rightInView: 'right in view', leftInView: 'left in view', topInView: 'top in view', bottomInView: 'bottom in view',
      rear: 'BACK', resetToast: 'The animation could not finish. Reset the move and try again.', selectMove: 'Choose a move and play the animation.',
      phaseWord: 'Stage', phaseOf: 'of', phaseNumber: 'STAGE', moveRunning: 'Playing move', moveReturning: 'Reversing move', checkingList: 'What to check', checking: 'CHECK'
    },
    faces: {
      U: { side: 'yellow face', position: 'on top' }, D: { side: 'white face', position: 'on the bottom' },
      F: { side: 'blue face', position: 'in front' }, B: { side: 'green face', position: 'at the back' },
      R: { side: 'red face', position: 'on the right' }, L: { side: 'orange face', position: 'on the left' }
    },
    stages: [
      {
        title: 'White daisy',
        preIntro: 'This is the first stage of solving. Beginners often use the “white daisy” because it makes it easier to orient the edges and place them next to the matching side centres on the white face. It is also possible to build the white cross directly, placing each edge in the correct position and orientation by turning the white face, but we will leave that for later.',
        intro: 'Place four white edges around the yellow centre. Ignore the second colour of each edge for now. If the spot where you want to move a white sticker is already occupied by another white edge, turn the yellow top face first to free a spot.',
        variants: [
          TRANSLATION_VARIANT('White sticker on the bottom', 'Find a white edge on the bottom face. Turn its neighbouring side face by 180° to move the white sticker to the top, beside the yellow centre.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'A half-turn moves the white sticker from the bottom face to the top.'),
          TRANSLATION_VARIANT('White sticker on a side', 'The sample edge has its white sticker facing the front. Turn the red right face so the white sticker moves to the top.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'Do not rotate the cube itself. Follow the white sticker on the edge between the blue and red faces.'),
          TRANSLATION_VARIANT('Three correct edges · one flipped edge', 'All four white edges are in the top layer around the yellow centre. Three white stickers face up. The fourth edge is at the upper-front position between the yellow and blue centres; its white sticker faces forward and its orange sticker faces up. Perform three moves: turn the blue front face 90° clockwise, the yellow top face 90° counter-clockwise, then the red right face 90° clockwise. The edge moves between the yellow and red centres with its white sticker facing up.', 'Yellow on top · three white stickers face up · the misoriented white-orange edge is at the upper-front position between the yellow and blue centres.', 'After the sequence, all four white edges remain around the yellow centre. The misoriented edge moves to the upper-right position between the yellow and red centres, with its white sticker facing up.')
        ]
      },
      {
        title: 'White cross',
        intro: 'After making the white daisy, align each edge one at a time: turn the yellow top face until the side colour of the selected edge matches the centre of the same colour. Then turn the matching side face by 180° to move the edge down. Repeat for all four edges.',
        variants: [
          TRANSLATION_VARIANT('Full sequence · four edges', 'The starting position has all four white edges around the yellow centre. In normal solving, align one edge at a time: turn the yellow top face until the edge’s side colour is above the centre of the same colour. Then turn that side face by 180° to move the edge down. Repeat with the remaining edges. The animation shows one example pass.', 'Yellow on top · four white edges around the yellow centre, with their side colours deliberately misaligned.', 'Align each white edge separately: turn the yellow top face until its second colour matches the side centre, then turn that side face by 180°. Repeat for all four edges.', 'Align each white edge individually. Turn the yellow top face until its second colour lines up with the side centre, then rotate that side face by 180°. Repeat for all four edges.', [
            '1 / 5 · align the edges with the yellow face',
            '2 / 5 · blue-white edge',
            '3 / 5 · red-white edge',
            '4 / 5 · green-white edge',
            '5 / 5 · orange-white edge'
          ])
        ]
      },
      {
        title: 'White corners',
        intro: 'Find a white corner and first turn the yellow top face so the target corner is directly opposite its matching bottom slot (above it). Then choose the algorithm according to the direction of the white sticker. Repeat for all four corners.',
        variants: [
          TRANSLATION_VARIANT('White sticker on the right', 'Turn the yellow top face so the target corner is directly opposite its bottom slot (above it), in the working position at the upper-front-right. The white sticker faces right. Perform the four-move insertion sequence; repeat it if needed.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'Repeating the sequence rotates the corner into place, between its three matching centres.'),
          TRANSLATION_VARIANT('White sticker on the left', 'Turn the yellow top face so the target corner is directly opposite its bottom slot (above it), in the upper-front-left working position. The white sticker faces left. Use the mirrored four-move sequence from the left side.', 'Yellow on top · the target corner’s white sticker faces left · corner at the upper-front-left.', 'When complete, the white sticker faces down and the corner sits between its three matching centres.'),
          TRANSLATION_VARIANT('White sticker on top (3× right-side sequence)', 'Turn the yellow top face so the target corner is directly opposite its bottom slot (above it), in the upper-front-right working position. The white sticker faces up. Perform the same four-move sequence as for the white sticker on the right three times in a row.', 'Yellow on top · the target corner’s white sticker faces up · corner at the upper-front-right.', 'Repeat the full four-move sequence three times without interruption. The white sticker will face down at the end.'),
          TRANSLATION_VARIANT('Supplementary · white sticker on top (direct)', 'Turn the yellow top face so the target corner is directly opposite its bottom slot (above it). The white sticker faces up. This direct sequence brings the corner out of the top layer and inserts it into the correct bottom corner.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'Use this option when the target corner’s white sticker points straight up.')
        ]
      },
      {
        title: 'Second-layer edges',
        intro: 'Now we need to insert the middle-layer edges. These are the edges that have neither a yellow nor a white sticker. Choose any such edge in the yellow top layer and turn the yellow top face until its side colour matches the side centre. This puts the edge in the starting position for insertion.',
        variants: [
          TRANSLATION_VARIANT('Insert to the right', 'The edge’s second colour belongs with the red centre. Align the edge above the blue centre, then insert it to the right.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'Leave edges with a yellow sticker in the top layer; they belong to the last layer.', null),
          TRANSLATION_VARIANT('Insert to the left', 'The edge’s second colour belongs with the orange centre. Align the edge above the blue centre, then insert it to the left.', 'Yellow on top · white on the bottom · blue in front · orange on the left.', 'Leave edges with a yellow sticker in the top layer; they belong to the last layer.', null)
        ]
      },
      {
        title: 'Yellow cross',
        intro: 'Start with the simplest pattern: turn the dot into an L, the L into a line, and the line into the yellow cross. These three variants are the basic steps and follow one another.',
        variants: [
          TRANSLATION_VARIANT('Basic · Line → cross', 'Hold the two yellow edges opposite each other in a horizontal line from left to right on the yellow face. Perform the basic six-move sequence to make the yellow cross.', 'Yellow on top · horizontal yellow line from left to right · blue in front.', 'This is the basic algorithm for the stage. Learn it; you will also use it in the two basic L-shape and dot variants.'),
          TRANSLATION_VARIANT('Basic · L shape → line', 'Hold the yellow edges in the L shape shown in the illustration. Use the basic line algorithm. The result will be a line, not yet the full cross.', 'Yellow on top · two yellow edges in an L at the back and left · blue in front.', 'Once the line appears, repeat the basic Line → cross algorithm without changing the setup.'),
          TRANSLATION_VARIANT('Basic · Dot → L shape', 'Start with a dot. Perform the basic line algorithm and then turn the yellow top face by 180°. This places the new L shape in the correct position for the next repetition.', 'Yellow on top · no yellow edge sticker currently faces the top · blue in front.', 'The L shape is now in the correct starting position. Use L → line, then repeat the same algorithm once more to make the cross.'),
          TRANSLATION_VARIANT('Supplementary · L shape (direct method)', 'A direct option when the yellow face already has an L in the correct position. This supplementary algorithm creates the full cross in one sequence.', 'Yellow on top · yellow edges in an L at the back and left · blue in front.', 'This is an alternative direct sequence. The basic method is to learn the line algorithm and repeat it.'),
          TRANSLATION_VARIANT('Supplementary · Dot (direct method)', 'A longer direct sequence from a dot to the full yellow cross. It is included as an alternative; the beginner method is to make an L first and then repeat the basic algorithm.', 'Yellow on top · no yellow edge sticker faces the top · blue in front.', 'Keep this direct sequence as an alternative. For the main method, use the first three basic steps that build on the same learned algorithm.')
        ]
      },
      {
        title: 'Align yellow edges with centres',
        intro: 'The goal of this stage is to align the side colours of all four yellow edges with their matching centres. Three typical edge-position patterns can occur; they are shown in the examples below. All three can be solved by repeating one simple algorithm: place the two misaligned edges at the front and left, perform the algorithm, and check the result. The examples also include more direct, faster sequences for specific situations.',
        variants: [
          TRANSLATION_VARIANT('Basic sequence · front and left edges', 'Find two misaligned edges on the top layer. Rotate the whole cube in your hands so one is at the front and the other on the left. In the example, the blue centre is at the front and the orange centre is on the left. Then play this sequence.', 'Yellow on top · misaligned edges at the front and left. Rotate the cube in your hands into this position.', 'Repeat this same algorithm until all four top edges match their side centres. Only the way you hold the cube changes, not the algorithm.', 'This basic algorithm works in all cases. Rotate the whole cube in your hands so the two edges that need to swap are at the front and left, then perform the sequence. Check the top edges again; reposition the cube and repeat the algorithm as needed.'),
          TRANSLATION_VARIANT('Supplementary · cycle three edges', 'An advanced three-edge cycle. Keep one correctly aligned top edge at the back; the remaining three edges move in a cycle.', 'Yellow on top · keep one correctly aligned top edge at the back.', 'Afterwards, check all four side colours of the top edges against the centres.', 'Supplementary three-edge cycle from the learning reference.'),
          TRANSLATION_VARIANT('Supplementary · swap two opposite edges', 'This advanced sequence swaps two opposite top edges and also swaps two top corners. It is therefore not an edge-only swap. The corners may end up in different positions; the next stage will put them right regardless of where they are after this sequence.', 'Yellow on top · blue in front · swapped edges on the left and right.', 'You do not need to put the corners back after this sequence. Continue to the next stage, which will place them correctly regardless of their current positions.', 'This supplementary T-permutation swaps two opposite edges and two corners. Their new positions do not need to be handled here; the next stage will resolve the corners wherever they are.')
        ]
      },
      {
        title: 'Correct corner positions',
        intro: 'Check whether each yellow corner sits between the three centres that match its colours. The yellow sticker does not need to face up yet.',
        variants: [
          TRANSLATION_VARIANT('How to recognise a correctly placed corner', 'Compare the three colours of each yellow corner with the three adjacent centres. A corner is correctly placed even if its yellow sticker faces sideways.', 'Yellow on top · the camera angle may change, but the cube keeps the same physical orientation.', 'The correct position is determined by the corner’s three colours and the adjacent centres. Yellow-sticker orientation is fixed in stage 9.', 'This is a checking stage, not an algorithm. If no corner is correct, use the cycle in stage 8. If all four are correct, continue to stage 9.')
        ]
      },
      {
        title: 'Permute yellow corners',
        intro: 'If one corner is correctly placed, leave it in place and use the cycle on the other three corners. If no corner is correct, perform the algorithm anyway and check again. Sometimes the cycle needs to be repeated.',
        variants: [
          TRANSLATION_VARIANT('Cycle three corners', 'If one corner is correctly placed, hold it at the upper-front-right and perform the cycle. If no corner is correct, run the same algorithm from any position, then check whether one corner is now in the correct place. Repeat the algorithm if needed.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'When finished, all four corners are in their correct positions. Their orientation is fixed in the final stage.', 'One cycle moves three corners and leaves one in place. If no corner is correct, perform the cycle and check the result; depending on the new position of the correctly placed corner, you may need to repeat it.')
        ]
      },
      {
        title: 'Orient yellow corners',
        intro: 'The cube is almost solved: all corners are in their correct positions, but some yellow stickers do not yet face up. The goal of this final stage is to orient every corner so that all yellow stickers face up. This stage is not solved one corner at a time as separate pieces. Instead, follow one continuous sequence: repeat the basic four-move algorithm either twice or four times for each corner, depending on where its yellow sticker points. Between corners, turn only the yellow top layer. After one corner is correctly oriented, the rest of the cube may temporarily look scrambled. That is expected—keep going without interrupting the sequence until every corner is oriented.',
        variants: [
          TRANSLATION_VARIANT('Yellow sticker on the right', 'Bring the incorrectly oriented corner to the upper-front-right position. Perform the same four-move sequence twice in a row. Each repetition is separated in the move list.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'Always complete all four moves of each repetition. The corner temporarily moves down.', null, ['Repetition 1 / 2', 'Repetition 2 / 2']),
          TRANSLATION_VARIANT('Yellow sticker in front', 'Perform the same four-move sequence four times in a row until the yellow sticker faces up. Each repetition is separated in the move list.', 'Yellow on top · white on the bottom · blue in front · red on the right.', 'Never skip the last move of the four-move cycle. It restores the surrounding pieces for the next step.', null, ['Repetition 1 / 4', 'Repetition 2 / 4', 'Repetition 3 / 4', 'Repetition 4 / 4']),
          TRANSLATION_VARIANT('Two incorrectly oriented corners', 'Turn the cube so that an incorrectly oriented corner is in the upper-front-right working position. Look at the direction of its yellow sticker: if it points to the side, perform the basic four-move algorithm twice; if it points forward, perform it four times. Once correctly oriented, the corner must remain in its correct position with its yellow sticker facing up. Then turn only the yellow top layer to bring the next incorrectly oriented corner into the same working position and repeat.', 'Yellow on top · white on the bottom · blue in front · red on the right. The working corner is in the upper-front-right position.', 'After one corner has been correctly oriented, the rest of the cube may look scrambled. This is expected. Do not try to solve the other pieces in the middle of the process or interrupt the algorithm. Between corners, turn only the yellow top layer and complete the full sequence.', 'Repeat the basic four-move algorithm twice if the yellow sticker points to the side, and four times if it points forward. Complete every repetition. Then turn only the yellow top layer to bring the next incorrectly oriented corner into the upper-front-right working position. Continue until all yellow stickers face up.', [
            'First corner · repetition 1 / 2',
            'First corner · repetition 2 / 2',
            'Turn the yellow top layer towards the second corner',
            'Second corner · repetition 1 / 4',
            'Second corner · repetition 2 / 4',
            'Second corner · repetition 3 / 4',
            'Second corner · repetition 4 / 4',
            'Realign the yellow top layer'
          ]),
          TRANSLATION_VARIANT('Yellow sticker on top', 'This corner is finished. Do not rotate it again. Turn only the yellow top layer until the next corner with a side-facing yellow sticker reaches the upper-front-right position.', 'Yellow on top · white on the bottom · blue in front · red on the right. Do not rotate the cube.', 'There is no separate algorithm in this variant. It only moves the next incorrectly oriented corner to the same working position.', 'Yellow on top means this corner is finished. Turn only the top layer and use the Yellow sticker on the right or Yellow sticker in front variant on the next corner.')
        ]
      }
    ]
  },
  ru: {
    ui: {
      navStages: 'Этапы сборки', navGuide: '3D-инструкция', navBasics: 'Основы', topLink: 'Посмотреть этапы',
      eyebrow: 'ИНТЕРАКТИВНАЯ ИНСТРУКЦИЯ ДЛЯ НАЧИНАЮЩИХ', heroTitle: 'Собери свой первый<br><em>кубик Рубика.</em>',
      heroLead: 'Девять понятных этапов. Каждый ход можно посмотреть в анимированной 3D-модели и осмотреть куб со всех сторон.',
      heroAction: 'Начать сборку', heroNote: 'Без буквенной нотации. Только цвета, стрелки и движения.',
      orientationAria: 'Постоянная ориентация куба', yellowTop: 'Жёлтый сверху', blueFront: 'Синий спереди', redRight: 'Красный справа',
      heroCaption: '3D-МОДЕЛЬ · ПОВОРАЧИВАЙ МЫШЬЮ', introKicker: 'КАК ЭТО РАБОТАЕТ', introHeading: 'Учись движением, а не зубрёжкой.',
      introText: 'Выбери этап и ситуацию, затем медленно воспроизводи ходы. Ориентация куба остаётся неизменной: жёлтый сверху, белый снизу, синий спереди, красный справа. Камеру можно свободно вращать вокруг куба.',
      phaseKicker: 'ТВОЙ ПРОГРЕСС', phaseHeading: 'Этапы сборки', progressTemplate: 'Этап {n} из 9',
      variantLabel: 'ПРИМЕР СИТУАЦИИ', viewerLabel: 'ЖИВАЯ 3D-МОДЕЛЬ', cameraLabel: 'Ракурс камеры',
      cameraStandard: 'Основной', cameraBelow: 'Снизу', cameraStandardTitle: 'Вид сверху, спереди и справа',
      cameraBelowTitle: 'Камера снизу — белая сторона', viewportHint: 'ПОТЯНИ, ЧТОБЫ ИЗМЕНИТЬ РАКУРС',
      cubeTop: 'ВЕРХ · ЖЁЛТЫЙ', cubeBottom: 'НИЗ · БЕЛЫЙ', cubeFront: 'ПЕРЕД · СИНИЙ', cubeRight: 'ПРАВО · КРАСНЫЙ',
      currentMove: 'ТЕКУЩИЙ ХОД', readySubtitle: 'Выбери ход и запусти анимацию.',
      resetTitle: 'Вернуть исходное положение примера', previousTitle: 'Предыдущий ход', nextTitle: 'Следующий ход',
      play: 'Воспроизвести шаги', speed: 'СКОРОСТЬ', slow: 'Медленно', normal: 'Обычно', fast: 'Быстро',
      doingNow: 'ЧТО ТЫ ДЕЛАЕШЬ', orientation: 'ОРИЕНТАЦИЯ КУБА', algorithmOverview: 'ОБЗОР АЛГОРИТМА',
      beforeGoal: 'ДО / ЦЕЛЬ', moveList: 'Ходы в символах', syncSymbols: 'Символы по ракурсу 3D-модели',
      syncOff: 'по умолчанию выключено', lessonTip: 'СОВЕТ', basicsKicker: 'ОСНОВЫ', basicsHeading: 'Познакомься с элементами куба',
      basicsIntro: 'Центры задают цвета сторон. Рёбра и углы перемещаются.',
      notationTitle: 'Стандартная нотация ходов', notationIntro: 'Нотация использует буквы для сторон куба и зависит от выбранной передней стороны: F — передняя, U — верхняя, D — нижняя, R — правая, L — левая, B — задняя.', notationDirection: 'Направление по или против часовой стрелки определяется при взгляде прямо на поворачиваемую сторону, перпендикулярно ей, а не с передней стороны всего куба.', notationQuarter: 'Без знака: поворот на 90° по часовой стрелке.', notationPrime: 'Штрих (′): поворот на 90° против часовой стрелки.', notationHalf: 'Число 2: поворот на 180°. Направление не имеет значения.', notationSymbols: 'На схемах используются стрелки на сетке 3×3: стрелка показывает направление при взгляде прямо на эту сторону; две стрелки и 180° означают половину оборота.', notationUp: 'верхняя', notationDown: 'нижняя', notationFront: 'передняя', notationBack: 'задняя', notationRight: 'правая', notationLeft: 'левая',
      centerTitle: 'Центр', centerDescription: 'Одна цветная наклейка. Она задаёт цвет всей стороны и остаётся на месте во время сборки.',
      edgeTitle: 'Ребро', edgeDescription: 'Две цветные наклейки. Оно соединяет две стороны куба.',
      cornerTitle: 'Угол', cornerDescription: 'Три цветные наклейки. В углу встречаются три стороны куба.',
      footerText: 'Интерактивная инструкция по сборке кубика Рубика 3×3.', footerLicense: 'Лицензия CC BY-NC-SA 4.0', footerThirdParty: 'Сторонние библиотеки', backTop: 'Наверх',
      language: 'Язык страницы', switchToLight: 'Светлая тема', switchToDark: 'Тёмная тема', pageTitle: 'Кубик Рубика 3×3 — интерактивная 3D-инструкция', metaDescription: 'Интерактивная 3D-инструкция для начинающих по сборке кубика Рубика 3×3 шаг за шагом.',
      pause: 'Пауза', playing: 'ВОСПРОИЗВЕДЕНИЕ',
      animationError: 'Не удалось завершить анимацию. Сбрось ход и попробуй снова.',
      information: 'ИНФОРМАЦИЯ', done: 'ГОТОВО', inProgress: 'В ПРОЦЕССЕ', ready: 'ГОТОВО К СТАРТУ',
      noAlgorithm: 'Без алгоритма', infoPhase: 'Информационный этап', demoDone: 'Пример завершён',
      prepared: 'Готово', chooseAndPlay: 'Выбери ход и запусти анимацию.',
      checkingOnly: 'На этом этапе проверяется состояние куба, алгоритм не выполняется.',
      playAgain: 'Можно воспроизвести последовательность ещё раз.',
      stepLabel: 'Ход', moveLabel: 'ХОД', movesLabel: 'ХОДОВ',
      halfTurn: 'Поворот на 180°', clockwise: '90° · по часовой', counterClockwise: '90° · против часовой',
      frontInView: 'спереди в ракурсе', backInView: 'сзади в ракурсе', rightInView: 'справа в ракурсе',
      leftInView: 'слева в ракурсе', topInView: 'сверху в ракурсе', bottomInView: 'снизу в ракурсе',
      rear: 'ЗАДНЯЯ', resetToast: 'Не удалось завершить анимацию. Сбрось ход и попробуй снова.',
      selectMove: 'Выбери ход и запусти анимацию.', phaseWord: 'Этап', phaseOf: 'из', phaseNumber: 'ЭТАП',
      moveRunning: 'Выполняется ход', moveReturning: 'Возвращается ход', checkingList: 'Что проверить', checking: 'ПРОВЕРКА'
    },
    faces: {
      U: { side: 'жёлтая сторона', position: 'сверху' }, D: { side: 'белая сторона', position: 'снизу' },
      F: { side: 'синяя сторона', position: 'спереди' }, B: { side: 'зелёная сторона', position: 'сзади' },
      R: { side: 'красная сторона', position: 'справа' }, L: { side: 'оранжевая сторона', position: 'слева' }
    },
    stages: [
      {
        title: 'Белая ромашка',
        preIntro: 'Это первый этап сборки. Новички часто используют «белую ромашку», потому что с её помощью проще ориентировать рёбра и размещать их на белой стороне так, чтобы их боковые цвета совпадали с соответствующими центрами. Можно сразу собрать белый крест, правильно ориентируя рёбра и устанавливая их на нужные места поворотами белой стороны, но пока оставим этот способ на потом.',
        intro: 'Расположи четыре белых ребра вокруг жёлтого центра. Пока не обращай внимания на второй цвет каждого ребра. Если место, куда нужно перенести белую наклейку, уже занято другим белым ребром, сначала поверни верхнюю жёлтую сторону, чтобы освободить место.',
        variants: [
          TRANSLATION_VARIANT('Белая наклейка снизу', 'Найди белое ребро на нижней стороне. Поверни соседнюю боковую сторону на 180°, чтобы перенести белую наклейку наверх, к жёлтому центру.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'При повороте на 180° белая наклейка с нижней стороны перейдёт на верхнюю.'),
          TRANSLATION_VARIANT('Белая наклейка сбоку', 'В примере белая наклейка ребра обращена вперёд. Поверни красную правую сторону, чтобы перенести белую наклейку наверх.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'Не вращай сам куб. Следи за белой наклейкой на ребре между синей и красной сторонами.'),
          TRANSLATION_VARIANT('Три правильных ребра · одно перевёрнуто', 'Все четыре белых ребра находятся в верхнем слое вокруг жёлтого центра. Три белые наклейки смотрят вверх. Четвёртое ребро находится спереди сверху между жёлтым и синим центрами; белая наклейка направлена вперёд, а оранжевая — вверх. Выполни три хода: поверни синюю переднюю сторону на 90° по часовой стрелке, жёлтую верхнюю на 90° против часовой, затем красную правую на 90° по часовой стрелке. Ребро переместится между жёлтым и красным центрами, белой наклейкой вверх.', 'Жёлтый сверху · три белые наклейки смотрят вверх · неправильно ориентированное бело-оранжевое ребро находится спереди сверху между жёлтым и синим центрами.', 'После последовательности все четыре белых ребра останутся вокруг жёлтого центра. Неправильно ориентированное ребро переместится в верхнее правое положение между жёлтым и красным центрами, белой наклейкой вверх.')
        ]
      },
      {
        title: 'Белый крест',
        intro: 'После создания белой ромашки выравнивай каждое ребро отдельно: поворачивай верхнюю жёлтую сторону, пока боковой цвет выбранного ребра не совпадёт с центром такого же цвета. Затем поверни соответствующую боковую сторону на 180° и опусти ребро вниз. Повтори для всех четырёх рёбер.',
        variants: [
          TRANSLATION_VARIANT('Полная последовательность · четыре ребра', 'В исходном положении все четыре белых ребра находятся вокруг жёлтого центра. При обычной сборке выравнивай по одному ребру: поворачивай верхнюю жёлтую сторону, пока боковой цвет ребра не окажется над центром такого же цвета. Затем поверни эту боковую сторону на 180° и опусти ребро вниз. Повтори для остальных рёбер. Анимация показывает один пример.', 'Жёлтый сверху · четыре белых ребра вокруг жёлтого центра, их боковые цвета намеренно не совпадают с центрами.', 'Выравнивай каждое белое ребро отдельно: поворачивай верхнюю жёлтую сторону, пока второй цвет не совпадёт с боковым центром, затем поверни эту сторону на 180°. Повтори для всех четырёх рёбер.', 'Выравнивай каждое белое ребро по отдельности. Поворачивай верхнюю жёлтую сторону, пока второй цвет не совпадёт с боковым центром, затем поверни эту боковую сторону на 180°. Повтори для всех четырёх рёбер.', [
            '1 / 5 · выровняй рёбра жёлтой стороной',
            '2 / 5 · сине-белое ребро',
            '3 / 5 · красно-белое ребро',
            '4 / 5 · зелёно-белое ребро',
            '5 / 5 · оранжево-белое ребро'
          ])
        ]
      },
      {
        title: 'Белые углы',
        intro: 'Найди белый угол и сначала поворачивай верхнюю жёлтую сторону так, чтобы нужный угол оказался прямо напротив своего нижнего слота (над ним). Затем выбери алгоритм по направлению белой наклейки. Повтори для всех четырёх углов.',
        variants: [
          TRANSLATION_VARIANT('Белая наклейка справа', 'Поверни верхнюю жёлтую сторону так, чтобы нужный угол оказался прямо напротив своего нижнего слота (над ним), в рабочей позиции сверху спереди справа. Белая наклейка направлена вправо. Выполни алгоритм из четырёх ходов; при необходимости повтори его.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'Повторение последовательности повернёт угол и установит его между тремя соответствующими центрами.'),
          TRANSLATION_VARIANT('Белая наклейка слева', 'Поверни верхнюю жёлтую сторону так, чтобы нужный угол оказался прямо напротив своего нижнего слота (над ним), в рабочей позиции сверху спереди слева. Белая наклейка направлена влево. Используй зеркальную последовательность из четырёх ходов с левой стороны.', 'Жёлтый сверху · белая наклейка целевого угла направлена влево · угол сверху спереди слева.', 'В конце белая наклейка будет направлена вниз, а угол окажется между тремя нужными центрами.'),
          TRANSLATION_VARIANT('Белая наклейка сверху (3× справа)', 'Поверни верхнюю жёлтую сторону так, чтобы нужный угол оказался прямо напротив своего нижнего слота (над ним), в рабочей позиции сверху спереди справа. Белая наклейка направлена вверх. Трижды подряд выполни ту же последовательность из четырёх ходов, что и для белой наклейки справа.', 'Жёлтый сверху · белая наклейка целевого угла направлена вверх · угол сверху спереди справа.', 'Повтори всю последовательность из четырёх ходов три раза без остановки. В конце белая наклейка будет направлена вниз.'),
          TRANSLATION_VARIANT('Дополнительно · белая наклейка сверху (напрямую)', 'Поверни верхнюю жёлтую сторону так, чтобы нужный угол оказался прямо напротив своего нижнего слота (над ним). Белая наклейка направлена вверх. Эта прямая последовательность выведет угол из верхнего слоя и установит его в правильный нижний угол.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'Используй этот вариант, когда белая наклейка целевого угла направлена прямо вверх.')
        ]
      },
      {
        title: 'Рёбра второго слоя',
        intro: 'Теперь нужно вставить рёбра среднего слоя. Это рёбра, на которых нет ни жёлтой, ни белой наклейки. Выбери любое такое ребро в верхнем жёлтом слое и поворачивай верхнюю жёлтую сторону, пока его боковой цвет не совпадёт с цветом бокового центра. Так ты установишь ребро в исходное положение для вставки.',
        variants: [
          TRANSLATION_VARIANT('Вставка вправо', 'Второй цвет ребра соответствует красному центру. Совмести ребро над синим центром и вставь его вправо.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'Оставь рёбра с жёлтой наклейкой в верхнем слое — они относятся к последнему слою.', null),
          TRANSLATION_VARIANT('Вставка влево', 'Второй цвет ребра соответствует оранжевому центру. Совмести ребро над синим центром и вставь его влево.', 'Жёлтый сверху · белый снизу · синий спереди · оранжевый слева.', 'Оставь рёбра с жёлтой наклейкой в верхнем слое — они относятся к последнему слою.', null)
        ]
      },
      {
        title: 'Жёлтый крест',
        intro: 'Начинай с самого простого рисунка: из точки сделай уголок L, из L — линию, а из линии — жёлтый крест. Эти три варианта являются основными шагами и выполняются последовательно.',
        variants: [
          TRANSLATION_VARIANT('Основной · Линия → крест', 'На жёлтой стороне удерживай два противоположных жёлтых ребра в горизонтальной линии слева направо. Выполни базовую последовательность из шести ходов, чтобы получить жёлтый крест.', 'Жёлтый сверху · горизонтальная жёлтая линия слева направо · синий спереди.', 'Это основной алгоритм этапа. Выучи его — он понадобится и в двух следующих основных вариантах для L и точки.'),
          TRANSLATION_VARIANT('Основной · Форма L → линия', 'Расположи жёлтые рёбра в форме L, как на иллюстрации. Используй базовый алгоритм для линии. В результате получится линия, но ещё не полный крест.', 'Жёлтый сверху · два жёлтых ребра в форме L сзади и слева · синий спереди.', 'Когда появится линия, повтори алгоритм «Линия → крест», не меняя положение.'),
          TRANSLATION_VARIANT('Основной · Точка → форма L', 'Начни с точки. Выполни базовый алгоритм для линии, затем поверни верхнюю жёлтую сторону на 180°. Новая форма L окажется в правильном положении для следующего повторения.', 'Жёлтый сверху · пока ни одна жёлтая наклейка ребра не направлена вверх · синий спереди.', 'Теперь форма L находится в правильном исходном положении. Примени L → линия, затем повтори тот же алгоритм ещё раз для получения креста.'),
          TRANSLATION_VARIANT('Дополнительно · форма L (прямой способ)', 'Прямой вариант для случая, когда на жёлтой стороне уже есть L в правильном положении. Этот дополнительный алгоритм сразу создаёт полный крест.', 'Жёлтый сверху · жёлтые рёбра в форме L сзади и слева · синий спереди.', 'Это альтернативная прямая последовательность. Основной способ — выучить алгоритм для линии и повторять его.'),
          TRANSLATION_VARIANT('Дополнительно · точка (прямой способ)', 'Более длинная прямая последовательность от точки до полного жёлтого креста. Она приведена как альтернатива; для начинающих лучше сначала получить L и затем повторять базовый алгоритм.', 'Жёлтый сверху · ни одна жёлтая наклейка ребра не направлена вверх · синий спереди.', 'Оставь эту последовательность как альтернативу. Основной способ — первые три шага, основанные на одном изученном алгоритме.')
        ]
      },
      {
        title: 'Совмещение жёлтых рёбер с центрами',
        intro: 'Цель этого этапа — совместить боковые цвета всех четырёх жёлтых рёбер с соответствующими центрами. Возможны три типичных варианта расположения рёбер; они показаны в примерах ниже. Все три можно решить повторением одного простого алгоритма: расположи два несовмещённых ребра спереди и слева, выполни алгоритм и проверь результат. В примерах также приведены более прямые и быстрые последовательности для отдельных ситуаций.',
        variants: [
          TRANSLATION_VARIANT('Основная последовательность · переднее и левое ребро', 'Найди два несовмещённых ребра верхнего слоя. Поверни весь куб в руках так, чтобы одно оказалось спереди, а другое слева. В примере спереди синий центр, слева оранжевый. Затем запусти последовательность.', 'Жёлтый сверху · несовмещённые рёбра спереди и слева. Поверни куб в руках в это положение.', 'Повторяй этот алгоритм, пока все четыре верхних ребра не совпадут с боковыми центрами. Меняется только положение куба в руках, а не сам алгоритм.', 'Этот базовый алгоритм подходит для всех случаев. Поверни весь куб в руках так, чтобы рёбра, которые нужно поменять местами, оказались спереди и слева, и выполни последовательность. Затем снова проверь верхние рёбра; при необходимости измени положение куба и повтори алгоритм.'),
          TRANSLATION_VARIANT('Дополнительно · цикл трёх рёбер', 'Продвинутый цикл для трёх рёбер. Оставь одно правильно совмещённое верхнее ребро сзади; остальные три ребра переместятся по циклу.', 'Жёлтый сверху · одно правильно совмещённое верхнее ребро сзади.', 'После выполнения проверь боковые цвета всех четырёх верхних рёбер относительно центров.', 'Дополнительный цикл трёх рёбер из учебного материала.'),
          TRANSLATION_VARIANT('Дополнительно · обмен двух противоположных рёбер', 'Этот продвинутый алгоритм меняет местами два противоположных верхних ребра и одновременно два верхних угла. Это не только обмен рёбер. После алгоритма углы могут оказаться на других местах; следующий этап расставит их правильно независимо от их нового положения.', 'Жёлтый сверху · синий спереди · меняемые рёбра слева и справа.', 'После этого алгоритма не нужно возвращать углы на прежние места. Переходи к следующему этапу: там углы будут расставлены правильно независимо от их текущих позиций.', 'Эта дополнительная T-перестановка меняет местами два противоположных ребра и одновременно два угла. Их новые позиции не нужно исправлять здесь — следующий этап разберётся с углами независимо от того, где они оказались.')
        ]
      },
      {
        title: 'Правильные позиции углов',
        intro: 'Проверь, находится ли каждый жёлтый угол между тремя центрами соответствующих цветов. Жёлтая наклейка пока не обязана смотреть вверх.',
        variants: [
          TRANSLATION_VARIANT('Как распознать угол на правильном месте', 'Сравни три цвета каждого жёлтого угла с тремя соседними центрами. Угол находится на правильном месте, даже если его жёлтая наклейка направлена в сторону.', 'Жёлтый сверху · угол камеры можно менять, но физическая ориентация куба остаётся неизменной.', 'Правильное место определяется тремя цветами угла и соседними центрами. Направление жёлтой наклейки исправляется только на этапе 9.', 'Это этап проверки, а не алгоритм. Если ни один угол не стоит правильно, используй цикл на этапе 8. Если все четыре правильны, переходи к этапу 9.')
        ]
      },
      {
        title: 'Перестановка жёлтых углов',
        intro: 'Если один угол стоит правильно, оставь его на месте и используй цикл для остальных трёх углов. Если ни один угол не стоит правильно, всё равно выполни алгоритм и проверь состояние снова. Иногда цикл нужно повторить.',
        variants: [
          TRANSLATION_VARIANT('Цикл трёх углов', 'Если один угол стоит правильно, удерживай его сверху спереди справа и выполни цикл. Если ни один угол не стоит правильно, запусти тот же алгоритм из любого положения, затем проверь, появился ли правильно стоящий угол. При необходимости повтори алгоритм.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'После завершения все четыре угла будут на правильных местах. Их ориентация исправляется на последнем этапе.', 'Один цикл перемещает три угла, оставляя один на месте. Если ни один угол не стоит правильно, выполни цикл и проверь результат; в зависимости от нового положения правильного угла алгоритм может понадобиться повторить.')
        ]
      },
      {
        title: 'Ориентация жёлтых углов',
        intro: 'Куб почти собран: все углы находятся на своих местах, но не все жёлтые наклейки направлены вверх. Цель этого последнего этапа — повернуть все углы так, чтобы жёлтые наклейки смотрели вверх. На этом этапе нельзя исправлять каждый угол отдельно. Нужно выполнить одну непрерывную последовательность: базовый алгоритм из четырёх ходов повторяется для каждого угла 2 или 4 раза в зависимости от направления жёлтой наклейки. Между углами поворачивай только верхний жёлтый слой. После правильного поворота одного угла куб может временно выглядеть перемешанным. Это нормально — не прерывай последовательность и продолжай, пока все углы не будут ориентированы правильно.',
        variants: [
          TRANSLATION_VARIANT('Жёлтая наклейка справа', 'Перемести неправильно ориентированный угол в позицию сверху спереди справа. Выполни одну и ту же последовательность из четырёх ходов два раза подряд. Каждое повторение отделено в списке ходов.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'Всегда выполняй все четыре хода каждого повторения. Во время последовательности угол временно перемещается вниз.', null, ['Повторение 1 / 2', 'Повторение 2 / 2']),
          TRANSLATION_VARIANT('Жёлтая наклейка спереди', 'Выполни одну и ту же последовательность из четырёх ходов четыре раза подряд, пока жёлтая наклейка не будет смотреть вверх. Каждое повторение отделено в списке ходов.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа.', 'Не пропускай последний ход четырёхходового цикла. Он возвращает окружающие элементы в состояние для следующего шага.', null, ['Повторение 1 / 4', 'Повторение 2 / 4', 'Повторение 3 / 4', 'Повторение 4 / 4']),
          TRANSLATION_VARIANT('Два неправильно ориентированных угла', 'Поверни куб так, чтобы неправильно ориентированный угол оказался в рабочей позиции сверху спереди справа. Посмотри, куда направлена его жёлтая наклейка: если в сторону, выполни базовый алгоритм из четырёх ходов 2 раза; если вперёд — 4 раза. После правильного поворота угол должен остаться на своём месте, а жёлтая наклейка — смотреть вверх. Затем поверни только верхний жёлтый слой, чтобы следующий неправильно ориентированный угол оказался в той же рабочей позиции, и повтори процедуру.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа. Рабочий угол находится сверху спереди справа.', 'После правильного поворота одного угла остальные части куба могут выглядеть перемешанными. Это ожидаемо. Не пытайся собирать остальные элементы по ходу процесса и не прерывай алгоритм. Между углами поворачивай только верхний жёлтый слой и заверши всю последовательность.', 'Повторяй базовый алгоритм из четырёх ходов 2 раза, если жёлтая наклейка направлена в сторону, и 4 раза, если она направлена вперёд. Выполняй каждое повторение полностью. Затем поверни только верхний жёлтый слой, чтобы следующий неправильно ориентированный угол оказался в рабочей позиции сверху спереди справа. Продолжай, пока все жёлтые наклейки не будут смотреть вверх.', [
            'Первый угол · повторение 1 / 2',
            'Первый угол · повторение 2 / 2',
            'Поверни верхний жёлтый слой ко второму углу',
            'Второй угол · повторение 1 / 4',
            'Второй угол · повторение 2 / 4',
            'Второй угол · повторение 3 / 4',
            'Второй угол · повторение 4 / 4',
            'Выровняй верхний жёлтый слой'
          ]),
          TRANSLATION_VARIANT('Жёлтая наклейка сверху', 'Этот угол готов. Не поворачивай его снова. Поворачивай только верхний жёлтый слой, пока следующий угол с боковой жёлтой наклейкой не окажется сверху спереди справа.', 'Жёлтый сверху · белый снизу · синий спереди · красный справа. Не поворачивай куб.', 'В этом варианте нет отдельного алгоритма. Он только перемещает следующий неправильно ориентированный угол в ту же рабочую позицию.', 'Жёлтая наклейка сверху означает, что угол готов. Поверни только верхний слой и используй для следующего угла вариант «Жёлтая наклейка справа» или «Жёлтая наклейка спереди».')
        ]
      }
    ]
  }
};

let currentLanguage = 'cs';
let currentTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
try {
  const savedLanguage = window.localStorage.getItem('rubikova-kostka-language');
  if (savedLanguage === 'en' || savedLanguage === 'ru') currentLanguage = savedLanguage;
} catch (_) {}

function i18nText(key) {
  if (currentLanguage === 'cs') return CS_STATIC_UI[key] || BASE_UI[key] || key;
  return (APP_I18N[currentLanguage] && APP_I18N[currentLanguage].ui[key]) || BASE_UI[key] || key;
}
function localizedStage(index) {
  const base = STAGES[index];
  const localized = APP_I18N[currentLanguage] && APP_I18N[currentLanguage].stages[index];
  if (!localized) return base;
  return {
    ...base,
    ...localized,
    variants: base.variants.map((variant, variantIndex) => ({
      ...variant,
      ...(localized.variants[variantIndex] || {})
    }))
  };
}
function localizedFace(face) {
  return (APP_I18N[currentLanguage] && APP_I18N[currentLanguage].faces[face]) || FACE[face];
}
function moveCountLabel(count) {
  if (currentLanguage === 'en') return count === 1 ? '1 MOVE' : count + ' MOVES';
  if (currentLanguage === 'ru') {
    const n10 = count % 10, n100 = count % 100;
    const word = n10 === 1 && n100 !== 11 ? 'ХОД' : n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? 'ХОДА' : 'ХОДОВ';
    return count + ' ' + word;
  }
  return count === 1 ? '1 TAH' : count + ' TAHŮ';
}
function moveProgressLabel(done, total) {
  if (currentLanguage === 'en') return done + ' / ' + total + ' moves';
  if (currentLanguage === 'ru') return done + ' / ' + total + ' ходов';
  return done + ' / ' + total + ' tahů';
}

function setText(selector, value) {
  const node = document.querySelector(selector);
  if (node) node.textContent = value;
}
function setInner(selector, value) {
  const node = document.querySelector(selector);
  if (node) node.innerHTML = value;
}
function setDecoratedText(selector, value) {
  const node = document.querySelector(selector);
  if (!node) return;
  const decoration = node.querySelector('.swatch, .live-dot, .eyebrow-dot, .viewer-pulse');
  if (!decoration) { node.textContent = value; return; }
  [...node.childNodes].forEach(child => {
    if (child !== decoration) child.remove();
  });
  node.append(document.createTextNode(value));
}
function applyStaticTranslations() {
  const ui = currentLanguage === 'cs' ? CS_STATIC_UI : APP_I18N[currentLanguage].ui;
  document.documentElement.lang = currentLanguage;
  document.querySelector('#language-select').value = currentLanguage;
  const nav = document.querySelectorAll('.topnav a');
  [ui.navStages, ui.navGuide, ui.navBasics].forEach((value, i) => { if (nav[i]) nav[i].textContent = value; });
  document.querySelector('.topnav')?.setAttribute('aria-label', ui.navStages + ' / ' + ui.navGuide + ' / ' + ui.navBasics);
  setInner('.top-link', ui.topLink + ' <span aria-hidden="true">↓</span>');
  document.querySelectorAll('.brand').forEach(node => node.setAttribute('aria-label', currentLanguage === 'en' ? 'Rubik’s Cube – home' : currentLanguage === 'ru' ? 'Кубик Рубика — на главную' : 'Rubikova kostka – začátek'));
  document.querySelector('#phase-grid')?.setAttribute('aria-label', currentLanguage === 'en' ? 'Solving stage navigation' : currentLanguage === 'ru' ? 'Навигация по этапам сборки' : 'Navigace fázemi skládání');
  document.querySelector('#hero-cube')?.setAttribute('aria-label', currentLanguage === 'en' ? 'Fully coloured 3D Rubik’s Cube' : currentLanguage === 'ru' ? 'Цветная 3D-модель кубика Рубика' : 'Plně barevná 3D Rubikova kostka');
  document.querySelector('#main-cube')?.setAttribute('aria-label', currentLanguage === 'en' ? 'Interactive Rubik’s Cube. Drag to change the view.' : currentLanguage === 'ru' ? 'Интерактивный кубик Рубика. Потяни, чтобы изменить ракурс.' : 'Interaktivní Rubikova kostka. Táhni pro změnu pohledu.');
  setDecoratedText('.eyebrow', ui.eyebrow);
  setInner('.hero h1', ui.heroTitle);
  setText('.hero-lead', ui.heroLead);
  setInner('.button-primary', ui.heroAction + ' <span>↓</span>');
  setText('.hero-note', ui.heroNote);
  document.querySelector('.orientation-strip')?.setAttribute('aria-label', ui.orientationAria);
  const orient = document.querySelectorAll('.orientation-strip span');
  [ui.yellowTop, ui.blueFront, ui.redRight].forEach((value, i) => { if (orient[i]) orient[i].lastChild.textContent = value; });
  setInner('.hero-caption', '<span class="live-dot"></span>' + ui.heroCaption);
  setDecoratedText('.chip-top', ui.yellowTop);
  setDecoratedText('.chip-right', ui.redRight);
  setDecoratedText('.chip-front', ui.blueFront);
  setText('.intro-band .section-kicker', ui.introKicker);
  setText('.intro-band h2', ui.introHeading);
  setText('.intro-band p', ui.introText);
  setText('.phase-section .section-kicker', ui.phaseKicker);
  setText('.section-heading h2', ui.phaseHeading);
  setText('.variant-picker label', ui.variantLabel);
  setDecoratedText('.viewer-label', ui.viewerLabel);
  document.querySelector('.camera-buttons')?.setAttribute('aria-label', ui.cameraLabel);
  const cameras = document.querySelectorAll('.camera-button');
  if (cameras[0]) { cameras[0].textContent = ui.cameraStandard; cameras[0].title = ui.cameraStandardTitle; }
  if (cameras[1]) { cameras[1].textContent = ui.cameraBelow; cameras[1].title = ui.cameraBelowTitle; }
  setText('.viewport-hint', ui.viewportHint);
  const cubeOrientation = document.querySelectorAll('.cube-orientation span');
  [ui.cubeTop, ui.cubeBottom, ui.cubeFront, ui.cubeRight].forEach((value, i) => { if (cubeOrientation[i]) cubeOrientation[i].lastChild.textContent = value; });
  setText('.move-now .section-kicker', ui.currentMove);
  document.querySelector('#reset-button').title = ui.resetTitle;
  document.querySelector('#previous-button').title = ui.previousTitle;
  document.querySelector('#next-button').title = ui.nextTitle;
  setText('.speed-control span', ui.speed);
  const speedOptions = document.querySelectorAll('#speed-select option');
  [ui.slow, ui.normal, ui.fast].forEach((value, i) => { if (speedOptions[i]) speedOptions[i].textContent = value; });
  setText('.lesson-top .section-kicker', ui.doingNow);
  setText('.callout-label', ui.orientation);
  setText('.algorithm-visual-heading span', ui.algorithmOverview);
  setText('.algorithm-visual-heading small', ui.beforeGoal);
  setText('.lesson-list-head h4', ui.moveList);
  setText('.move-symbol-sync > span:last-child', ui.syncSymbols);
  setText('.move-symbol-sync-note', ui.syncOff);
  setText('.basics-section .section-kicker', ui.basicsKicker);
  setText('.basics-section h2', ui.basicsHeading);
  setText('.basics-section .section-heading > p', ui.basicsIntro);
  setText('.notation-guide h3', ui.notationTitle);
  setText('.notation-intro', ui.notationIntro);
  const notationFaces = ['Up','Down','Front','Back','Right','Left'];
  document.querySelectorAll('.notation-face-grid span').forEach((el, i) => { if (notationFaces[i]) el.textContent = ui['notation' + notationFaces[i]]; });
  setText('.notation-direction', ui.notationDirection);
  setText('.notation-quarter', ui.notationQuarter);
  setText('.notation-prime', ui.notationPrime);
  setText('.notation-half', ui.notationHalf);
  setText('.notation-symbols', ui.notationSymbols);
  const concepts = document.querySelectorAll('.concept-card');
  const conceptData = [
    [ui.centerTitle, ui.centerDescription],
    [ui.edgeTitle, ui.edgeDescription],
    [ui.cornerTitle, ui.cornerDescription]
  ];
  concepts.forEach((card, i) => {
    if (conceptData[i]) {
      const title = card.querySelector('h3'), desc = card.querySelector('p');
      if (title) title.textContent = conceptData[i][0];
      if (desc) desc.textContent = conceptData[i][1];
    }
  });
  setText('.footer > p', ui.footerText);
  setText('.footer-license', ui.footerLicense);
  setText('.footer-third-party', ui.footerThirdParty);
  setText('.footer > a:last-child', ui.backTop + ' ↑');
  const languageLabel = document.querySelector('.language-picker');
  if (languageLabel) languageLabel.title = ui.language;
  document.querySelector('#language-select')?.setAttribute('aria-label', ui.language);
  updateThemeToggle();
  document.title = ui.pageTitle || (currentLanguage === 'en' ? 'Rubik’s Cube 3×3 — interactive 3D guide' : currentLanguage === 'ru' ? 'Кубик Рубика 3×3 — интерактивная 3D-инструкция' : 'Rubikova kostka 3×3 — interaktivní 3D průvodce');
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.content = ui.metaDescription || (currentLanguage === 'en' ? 'An interactive 3D beginner guide to solving a 3×3 Rubik’s Cube step by step.' : currentLanguage === 'ru' ? 'Интерактивная 3D-инструкция для начинающих по сборке кубика Рубика 3×3.' : 'Interaktivní 3D návod pro začátečníky: naučte se složit Rubikovu kostku 3×3 krok za krokem.');
}


function updateThemeToggle() {
  const button = document.querySelector('#theme-toggle');
  if (!button) return;
  const label = i18nText(currentTheme === 'dark' ? 'switchToLight' : 'switchToDark');
  const labelNode = button.querySelector('.theme-toggle-label');
  const iconNode = button.querySelector('.theme-toggle-icon');
  if (labelNode) labelNode.textContent = label;
  if (iconNode) iconNode.textContent = currentTheme === 'dark' ? '☼' : '☾';
  button.title = label;
  button.setAttribute('aria-label', label);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = currentTheme === 'dark' ? '#0b111a' : '#101722';
}

function setTheme(theme, persist = true) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = currentTheme;
  if (persist) {
    try { window.localStorage.setItem('rubikova-kostka-theme-v2', currentTheme); } catch (_) {}
  }
  updateThemeToggle();
}

function setLanguage(language) {
  if (language !== 'cs' && language !== 'en' && language !== 'ru') return;
  if (language === currentLanguage) return;
  currentLanguage = language;
  try { window.localStorage.setItem('rubikova-kostka-language', currentLanguage); } catch (_) {}
  applyStaticTranslations();
  populateVariantSelect();
  loadVariant();
}

const moveFaceName = (face) => localizedFace(face).side;
function moveNotation(move, view = getMoveSymbolView()) {
  const notationFace = move.face === view.front ? 'F'
    : move.face === view.back ? 'B'
    : move.face === view.right ? 'R'
    : move.face === view.left ? 'L'
    : move.face === view.top ? 'U'
    : move.face === view.bottom ? 'D'
    : move.face;
  return notationFace + (move.turns === 2 ? '2' : move.turns === -1 ? "'" : '');
}
function moveFaceMarkup(face) {
  return '<span class="move-face-label face-' + face.toLowerCase() + '">' + localizedFace(face).side + '</span>';
}
function moveTitleMarkup(move, view = getMoveSymbolView()) {
  const turn = move.turns === 2 ? i18nText('halfTurn') : move.turns === 1 ? i18nText('clockwise') : i18nText('counterClockwise');
  return moveFaceMarkup(move.face) +
    ' <span class="move-title-separator">·</span> ' +
    '<span class="move-notation move-notation-inline">' + moveNotation(move, view) + '</span>' +
    ' <span class="move-title-separator">·</span> ' + turn;
}
function moveText(move, view = getMoveSymbolView()) {
  const face = localizedFace(move.face);
  const turn = move.turns === 2 ? i18nText('halfTurn') : move.turns === 1 ? i18nText('clockwise') : i18nText('counterClockwise');
  return face.side + ' · ' + moveNotation(move, view) + ' · ' + turn;
}
function moveSymbol(move) { return move.turns === 2 ? '180°' : move.turns === 1 ? '↻' : '↺'; }

let moveGlyphCounter = 0;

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

  const isDarkTheme = document.documentElement.dataset.theme === 'dark';
  const ink = isDarkTheme ? '#ff1744' : '#303d9d';
  const markerFill = isDarkTheme ? '#a20f2d' : '#303d9d';
  let arrow = '';
  let halfTurnPath = '';
  let arrowStrokeWidth = '3';
  if (mode === 'curve') {
    halfTurnPath = direction === 'cw'
      ? 'M13 32 C5 26 6 13 16 8 C24 4 34 8 37 17'
      : 'M35 32 C43 26 42 13 32 8 C24 4 14 8 11 17';
    arrowStrokeWidth = '3.1';
    arrow = direction === 'cw'
      ? '<path d="' + halfTurnPath + '" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round"/><path d="M30 15 L38 19 L38 10" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="' + halfTurnPath + '" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round"/><path d="M18 15 L10 19 L10 10" fill="none" stroke="' + ink + '" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>';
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
    halfTurnPath = 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2;
    arrow = '<path d="' + halfTurnPath +
      '" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="' + head + '" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  // A half turn has one path with a triangular arrowhead at both ends.
  const markerId = 'move-half-turn-' + (++moveGlyphCounter);
  const displayedArrow = move.turns === 2
    ? '<defs>' +
        '<marker id="' + markerId + '-start" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M8 0 L0 4 L8 8 Z" fill="' + ink + '"/></marker>' +
        '<marker id="' + markerId + '-end" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="' + ink + '"/></marker>' +
      '</defs>' +
      '<path d="' + halfTurnPath + '" fill="none" stroke="' + ink + '" stroke-width="' + arrowStrokeWidth +
      '" stroke-linecap="round" marker-start="url(#' + markerId + '-start)" marker-end="url(#' + markerId + '-end)"/>'
    : arrow;
  const halfTurn = move.turns === 2
    ? '<g><rect x="23" y="0" width="24" height="13" rx="3.5" fill="' + markerFill + '"/><text x="35" y="9.8" text-anchor="middle" font-size="8.2" font-weight="900" fill="#fff">180°</text></g>'
    : '';
  const rearMarker = isBackFace
    ? '<rect x="14" y="44" width="20" height="7" rx="2.5" fill="' + markerFill + '"/><text x="24" y="49.2" text-anchor="middle" font-size="4.3" font-weight="800" letter-spacing=".35" fill="#fff">' + i18nText('rear') + '</text>'
    : '';
  const rearFrame = isBackFace
    ? '<rect x="3.5" y="3.5" width="41" height="41" rx="1" fill="none" stroke="' + ink + '" stroke-width=".8" stroke-dasharray="2 1.5"/>'
    : '';
  return '<svg viewBox="0 0 48 52" role="img" aria-label="' + moveText(move) +
    '" xmlns="http://www.w3.org/2000/svg">' + cells.join('') + rearFrame + displayedArrow + halfTurn + rearMarker + '</svg>';
}

function moveViewPosition(face, view) {
  if (face === view.front) return i18nText('frontInView');
  if (face === view.back) return i18nText('backInView');
  if (face === view.right) return i18nText('rightInView');
  if (face === view.left) return i18nText('leftInView');
  if (face === view.top) return i18nText('topInView');
  if (face === view.bottom) return i18nText('bottomInView');
  return localizedFace(face).position;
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
  if (!cubie) return '#9aa5b2';
  const sticker = cubie.stickers.find(item => item.normal.every((n, i) => n === normal[i]));
  if (!sticker) return '#9aa5b2';
  // The six fixed centre cubies stay in their real colours on every diagram.
  if (cubie.stickers.length === 1) return FACE[sticker.face].color;
  if (stickerMode === 'yellow-cross-top-only') {
    return cubie.stickers.length === 2 && sticker.face === 'U' && normal[1] === 1 ? FACE.U.color : '#9aa5b2';
  }
  return highlightedIds.has(cubie.id) ? FACE[sticker.face].color : '#9aa5b2';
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

  if (!yellowCrossMode && variant.diagramStickerMode) stickerMode = variant.diagramStickerMode;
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
  const gray = '#9aa5b2';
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
const moveListMore = document.querySelector('#move-list-more');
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
      if (focus === 'yellowOppositeEdgesAndCorners') {
        const home = c.userData.initial;
        const isSwappedEdge = stickers.length === 2 && home.y === 1 && home.z === 0 && Math.abs(home.x) === 1;
        const isSwappedCorner = stickers.length === 3 && home.x === 1 && home.y === 1 && Math.abs(home.z) === 1;
        highlight = isSwappedEdge || isSwappedCorner;
      }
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
  if (activeMove) {
    const view = getMoveSymbolView();
    moveSymbolEl.innerHTML = moveGlyphSvg(activeMove, view);
    moveTitle.innerHTML = moveTitleMarkup(activeMove, view);
  }
}

cube3d.controls.addEventListener('change', () => {
  if (!syncMoveViewToggle.checked) return;
  refreshMoveSymbols();
});

syncMoveViewToggle.addEventListener('change', refreshMoveSymbols);

function stopPlayback() {
  running = false;
  loopToken++;
  playButton.innerHTML = '<span>▶</span> ' + i18nText('play');
  lessonStatus.textContent = i18nText('ready');
}
function loadVariant() {
  stopPlayback();
  queuedStepDirections.length = 0;
  moveGeneration++;
  cube3d.cancelAnimation();
  activeAnimation = false;
  const sourceVariant = STAGES[stageIndex].variants[variantIndex];
  const displayStage = localizedStage(stageIndex);
  const variant = displayStage.variants[variantIndex];
  currentMoves = sourceVariant.moves;
  currentSetup = sourceVariant.setup || [];
  currentGroups = variant.moveGroups || sourceVariant.moveGroups || [];
  currentAlgorithm = variant.algorithm || sourceVariant.algorithm || '';
  animatingMoveIndex = -1;
  cube3d.reset();
  cube3d.applyFocus(sourceVariant.focus || 'full', sourceVariant.keepCenters !== false);
  const phaseCamera = sourceVariant.camera || (stageIndex === 1 ? 'below' : 'standard');
  cube3d.setCamera(phaseCamera);
  document.querySelectorAll('.camera-button').forEach(button => {
    button.classList.toggle('active', button.dataset.camera === phaseCamera);
  });
  currentSetup.forEach(m => cube3d.rotateInstant(m));
  stepIndex = 0;
  phaseTitle.textContent = displayStage.title;
  const phasePreIntro = document.querySelector('#phase-pre-intro');
  if (phasePreIntro) {
    phasePreIntro.textContent = displayStage.preIntro || '';
    phasePreIntro.hidden = !displayStage.preIntro;
  }
  phaseIntro.textContent = displayStage.intro;
  const phaseImage = document.querySelector('#phase-main-image');
  if (phaseImage) phaseImage.innerHTML = cubeSvgMarkup(stageIndex);
  phaseKicker.textContent = `${i18nText('phaseNumber')} ${stageIndex + 1} / 9`;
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
  moveListTitle.textContent = infoOnly ? i18nText('checkingList') : i18nText('moveList');
  moveCountSmall.textContent = infoOnly ? i18nText('checking') : moveCountLabel(currentMoves.length);
  renderMoveList();
  updateMoveDisplay();
  renderPhaseCards();
}
function renderPhaseCards() {
  stageGrid.innerHTML = '';
  STAGES.forEach((stage, i) => {
    const displayStage = localizedStage(i);
    const card = document.createElement('button');
    card.className = `phase-card${i === stageIndex ? ' active' : ''}`;
    card.type = 'button';
    card.innerHTML = `<span class="phase-thumb" aria-hidden="true">${cubeSvgMarkup(i)}</span><span class="phase-info"><small>${i18nText('phaseNumber')} ${i + 1}</small><strong>${displayStage.title}</strong></span><span class="phase-chevron">›</span>`;
    card.addEventListener('click', () => {
      stageIndex = i;
      variantIndex = 0;
      populateVariantSelect();
      loadVariant();
      document.querySelector('#pruvodce').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    stageGrid.append(card);
  });
  progressLabel.textContent = (APP_I18N[currentLanguage]?.ui.progressTemplate || CS_STATIC_UI.progressTemplate).replace('{n}', String(stageIndex + 1));
  overallProgress.style.width = `${((stageIndex + 1) / 9) * 100}%`;
}
function populateVariantSelect() {
  variantSelect.innerHTML = '';
  localizedStage(stageIndex).variants.forEach((variant, i) => {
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
    row.setAttribute('aria-label', i18nText('stepLabel') + ' ' + (i + 1) + ': ' + moveText(move));
    if (isPlaying) row.setAttribute('aria-current', 'step');
    row.innerHTML =
      '<span class="move-symbol-number">' + (i + 1) + '</span>' +
      '<span class="move-symbol-art">' + moveGlyphSvg(move, view) + '</span>' +
      '<span class="move-symbol-face">' + moveFaceMarkup(move.face) + '</span>' +
      '<span class="move-notation move-symbol-notation">' + moveNotation(move, view) + '</span>' +
      '<span class="move-symbol-turn">' +
        (move.turns === 2 ? i18nText('halfTurn') : move.turns === 1 ? i18nText('clockwise') : i18nText('counterClockwise')) +
      '</span>' +
      (i < stepIndex ? '<span class="move-symbol-check" aria-hidden="true">✓</span>' : '') +
      (isPlaying ? '<span class="move-symbol-live">' + i18nText('playing') + '</span>' : '');
    row.addEventListener('click', () => jumpTo(i));
    moveList.append(row);
  });
  updateMoveListMore();
}
function updateMoveListMore() {
  const hasOverflow = moveList.scrollHeight > moveList.clientHeight + 2;
  const hasMoreBelow = moveList.scrollTop + moveList.clientHeight < moveList.scrollHeight - 2;
  moveListMore.hidden = !hasOverflow;
  moveListMore.classList.toggle('is-visible', hasOverflow && hasMoreBelow);
}
moveList.addEventListener('scroll', updateMoveListMore, { passive: true });
window.addEventListener('resize', updateMoveListMore, { passive: true });
function updateMoveDisplay() {
  const count = currentMoves.length;
  const infoOnly = STAGES[stageIndex].variants[variantIndex].infoOnly === true;
  const pct = count ? Math.round(stepIndex / count * 100) : 0;
  sequenceCount.textContent = infoOnly ? i18nText('noAlgorithm') : moveProgressLabel(stepIndex, count);
  sequencePercent.textContent = infoOnly ? '—' : `${pct} %`;
  sequenceProgress.style.width = `${pct}%`;
  const active = currentMoves[stepIndex];
  if (active) {
    moveTitle.innerHTML = moveTitleMarkup(active, getMoveSymbolView());
    moveSubtitle.textContent = `${i18nText('stepLabel')} ${stepIndex + 1} ${i18nText('phaseOf')} ${count}`;
    moveSymbolEl.innerHTML = moveGlyphSvg(active, getMoveSymbolView());
  } else {
    const infoOnly = STAGES[stageIndex].variants[variantIndex].infoOnly === true;
    moveTitle.textContent = infoOnly ? i18nText('infoPhase') : count ? i18nText('demoDone') : i18nText('prepared');
    moveSubtitle.textContent = infoOnly ? i18nText('checkingOnly') : count ? i18nText('playAgain') : i18nText('chooseAndPlay');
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
  moveTitle.innerHTML = moveTitleMarkup(move, getMoveSymbolView());
  moveSubtitle.textContent = direction > 0
    ? `${i18nText('moveRunning')} ${moveIndex + 1} ${i18nText('phaseOf')} ${currentMoves.length}`
    : `${i18nText('moveReturning')} ${moveIndex + 1} ${i18nText('phaseOf')} ${currentMoves.length}`;
  moveSymbolEl.innerHTML = moveGlyphSvg(move, getMoveSymbolView());
  const duration = (move.turns === 2 ? 1050 : 560) * Number(document.querySelector('#speed-select').value || 1);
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
    refreshMoveSymbols();
    document.querySelectorAll('.camera-button').forEach(b => b.classList.toggle('active', b === button));
  });
});

document.querySelectorAll('.concept-art[data-concept]').forEach(el => {
  el.innerHTML = conceptArtSvg(el.dataset.concept);
});
document.querySelector('#language-select').addEventListener('change', event => setLanguage(event.target.value));
document.addEventListener('rubikova-theme-change', event => {
  const theme = event.detail?.theme;
  if (theme !== 'light' && theme !== 'dark') return;
  currentTheme = theme;
  updateThemeToggle();
  refreshMoveSymbols();
});
setTheme(currentTheme, false);
applyStaticTranslations();
populateVariantSelect();
loadVariant();
