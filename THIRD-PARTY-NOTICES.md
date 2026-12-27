# Third-party notices

This file identifies third-party software and assets used by the project. These
materials are **not** covered by the repository's root `LICENSE` (CC BY-NC-SA
4.0). Each item remains under its own license and copyright notice.

## Three.js 0.169.0 and OrbitControls

- **Used by:** `app.js` imports the Three.js module and
  `three/addons/controls/OrbitControls.js`; the import map in `index.html`
  resolves both to the `three@0.169.0` package on jsDelivr.
- **Source:** https://github.com/mrdoob/three.js/tree/r169
- **License:** MIT
- **Copyright:** © 2010–2024 three.js authors
- **License file:** https://github.com/mrdoob/three.js/blob/r169/LICENSE

OrbitControls is part of the same Three.js 0.169.0 distribution and is covered
by the Three.js MIT license.

### MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## DM Sans

- **Used by:** loaded from Google Fonts in `index.html`.
- **Copyright:** © 2014 The DM Sans Project Authors.
- **License:** SIL Open Font License 1.1 (OFL-1.1).
- **Source and license metadata:** https://github.com/google/fonts/tree/main/ofl/dmsans
- **Upstream project:** https://github.com/googlefonts/dm-fonts

## Manrope

- **Used by:** loaded from Google Fonts in `index.html`.
- **Copyright:** © 2018 The Manrope Project Authors.
- **License:** SIL Open Font License 1.1 (OFL-1.1).
- **Source and license metadata:** https://github.com/google/fonts/tree/main/ofl/manrope
- **Upstream project:** https://github.com/googlefonts/manrope

The font files are requested from Google Fonts at runtime and are not stored in
this repository. Their use and any future redistribution remain subject to the
license terms for each font family. The official OFL 1.1 text is available at:
https://openfontlicense.org/open-font-license-official-text/

## Scope note

The application currently loads Three.js and the two font families from external
services; those upstream files are not relicensed by this project. Any additional
third-party material added later must be listed here with its own license before
being included or redistributed.
