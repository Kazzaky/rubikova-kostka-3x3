# Rubikova kostka 3×3 — interaktivní 3D průvodce

Statická česká webová aplikace pro začátečníky. Kostka je vykreslená pomocí Three.js/WebGL, tahy se přehrávají animovaně a jednotlivé fáze mají samostatné ukázkové situace.

## Funkce

- 9 fází skládání a přepínání variant.
- 3D model 3×3×3 s animovaným otáčením jednotlivých vrstev.
- Krokování vpřed/vzad, přehrání celé sekvence, reset a volba rychlosti.
- Ovládání kamery myší a rychlé pohledy zleva a zespodu.
- Pevné barevné osy kostky: žlutá nahoře, bílá dole, modrá vpředu, červená vpravo, oranžová vlevo, zelená vzadu.
- Všechny tahy jsou v uživatelském rozhraní popsané názvem strany a směrem; standardní tahová notace není zobrazena.
- Bez serveru, databáze, analytiky nebo ukládání uživatelských dat.

## Lokální spuštění

Aplikace používá ES moduly a načítá Three.js a OrbitControls z jsDelivr. Spusť ji přes lokální HTTP server (neotevírej `index.html` přímo jako `file://`). Například:

```bash
python -m http.server 8000
```

Pak otevři <http://localhost:8000>.

## Publikování na GitHub Pages

V repozitáři je workflow `.github/workflows/deploy.yml`. Po nahrání na větev `main` automaticky nasadí obsah kořene repozitáře na GitHub Pages.

1. Vytvoř nový prázdný veřejný repozitář `rubikova-kostka-3x3` pod účtem `Kazzaky` na <https://github.com/new>. Nepoužívej existující repozitář `gemacast`.
2. Nahraj obsah této složky přímo do kořene výchozí větve `main` (nikoliv nadřazenou složku `rubikova-kostka-web/`).
3. V repozitáři otevři **Settings → Pages → Build and deployment** a jako zdroj vyber **GitHub Actions**.
4. Po úspěšném běhu workflow bude web dostupný na `https://kazzaky.github.io/rubikova-kostka-3x3/`.

## Hlavní soubory

- `index.html` — struktura a obsah stránky.
- `styles.css` — responzivní vzhled.
- `app.js` — datové fáze, model kostky, animace a ovládání.
- `.github/workflows/deploy.yml` — automatické publikování.
- `POKRACOVANI_V_NOVEM_CHATU.md` — předávací kontext pro další úpravy.

## Poznámka k ukázkovým algoritmům

Každá varianta má samostatný výchozí demonstrační stav vytvořený z definované sekvence tahů. Algoritmy a jejich didaktické vysvětlení je vhodné dále ověřovat na fyzické kostce; projekt je připravený na průběžné zpřesňování jednotlivých variant.
