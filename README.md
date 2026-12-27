# Rubikova kostka 3×3 — interaktivní 3D průvodce

Statická česká webová aplikace pro začátečníky. Kostka je vykreslená pomocí Three.js/WebGL, tahy se přehrávají animovaně a jednotlivé fáze mají samostatné ukázkové situace.

## Funkce

- 9 fází skládání a přepínání variant.
- 3D model 3×3×3 s animovaným otáčením jednotlivých vrstev.
- Krokování vpřed/vzad, přehrání celé sekvence, reset a volba rychlosti.
- Ovládání kamery myší a rychlé pohledy zleva a zespodu.
- Pevné barevné osy kostky: žlutá nahoře, bílá dole, modrá vpředu, červená vpravo, oranžová vlevo, zelená vzadu.
- Tahy jsou popsané názvy stran, grafickými symboly i standardní tahovou notací.
- Bez serveru, databáze, analytiky nebo ukládání uživatelských dat.

## Lokální spuštění

Aplikace používá ES moduly a načítá Three.js a OrbitControls z jsDelivr. Spusť ji přes lokální HTTP server (neotevírej `index.html` přímo jako `file://`). Například:

```bash
python -m http.server 8000
```

Pak otevři <http://localhost:8000>.

## Hlavní soubory

- `index.html` — struktura a obsah stránky.
- `styles.css` — responzivní vzhled.
- `app.js` — datové fáze, model kostky, animace a ovládání.
- `.github/workflows/deploy.yml` — automatické publikování.
- `POKRACOVANI_V_NOVEM_CHATU.md` — předávací kontext pro další úpravy.

## Poznámka k ukázkovým algoritmům

Každá varianta má samostatný výchozí demonstrační stav vytvořený z definované sekvence tahů. Algoritmy a jejich didaktické vysvětlení je vhodné dále ověřovat na fyzické kostce; projekt je připravený na průběžné zpřesňování jednotlivých variant.

## Licence

Vlastní zdrojový kód i vlastní výukový obsah tohoto projektu (HTML, CSS,
JavaScript, texty, algoritmy, diagramy, ilustrace a dokumentace) jsou licencovány
pod **CC BY-NC-SA 4.0**. Při sdílení je nutné uvést autora, odkaz na licenci a
případné změny; odvozená díla je nutné šířit pod stejnou nebo kompatibilní
licencí. Komerční použití není touto licencí povoleno.

- Úplné znění: https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode
- Lidsky čitelné shrnutí: https://creativecommons.org/licenses/by-nc-sa/4.0/
- Přehled externích knihoven a materiálů s jejich vlastními licencemi:
  [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)

**Pozor:** CC BY-NC-SA 4.0 se nevztahuje na knihovny a další materiály třetích
stran uvedené v souboru `THIRD-PARTY-NOTICES.md`. Ty zůstávají pod vlastními
licencemi.

Doporučená atribuce: **„Rubikova kostka 3×3“ by Kazzaky** —
https://github.com/Kazzaky/rubikova-kostka-3x3.
