# SimDFKs: Divergence-Free Kernels as Spatial Representations for Flow Simulations

Jingrui Xing<sup>&#42;</sup>, Yizao Tang<sup>&#42;</sup>, Xingyu Ni<sup>†</sup>, Mengyu Chu<sup>†</sup>, and Baoquan Chen<sup>†</sup>

<sup>&#42;</sup> Equal contribution · <sup>†</sup> Corresponding authors

[Paper (PDF)](https://xjr01.github.io/files/SimDFKs.pdf) · [Project page source](index.html)

This repository contains the project page, a synchronized teaser, and 27 videos across ten simulation and recovery scenes. The PDF is hosted on Jingrui Xing’s personal website. The page loads its fonts, styles, scripts, posters, and videos locally. Open `index.html` to preview it. There is no build step, package installation, or Git LFS dependency.

## Publish with GitHub Pages

Push the `main` branch to an empty GitHub repository. For a remote named `origin`, run `git push -u origin main`.

On first publication, open **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, select **main** and **/ (root)**, then save. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) publishes future pushes automatically. The relative links work at the domain root and under a repository name.

## Video comparisons

The videos cover vortex preservation, solid boundaries, incompressibility, buoyant smoke, harmonic components, and simulation recovery. Each group shares a video timeline. Shorter clips hold their last frame. Playback multipliers are relative to the encoded video speed. Only the preview loops automatically, and it respects reduced motion preferences.

## Maintenance

Edit the paper metadata, abstract, and citation in `index.html`. Scene descriptions, clip IDs, dimensions, durations, and frame rates live in `static/js/demos.js`. Each ID matches an MP4 in `static/videos/` and a poster in `static/images/`.

The teaser combines `rings-ours`, `rings-gaussian`, and `rings-nfm` from left to right in `rings-teaser.mp4`. All three panels use the same 624 × 504 crop at (480, 128) and retain all 706 frames at 50 fps. A single video keeps the panels in sync through seeking and looping. The full five-method comparison retains the original framing and color scales.

Run `node --test` with Node.js 20 or later to check the page assets, scene inventory, and synchronized playback controls. Node.js is only needed for the tests.

## Credits

The website layout adapts [Gaussian Fluids](https://github.com/xjr01/GaussianFluids) and [Nerfies](https://github.com/nerfies/nerfies.github.io). The adaptation adds local assets, responsive comparisons, and a synchronized player. The adapted website design is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The paper and scientific media retain their respective rights.

[Bulma 0.9.1](static/css/bulma-LICENSE.txt) is distributed under the MIT license. The Latin variable fonts [Google Sans](static/fonts/GoogleSans-OFL.txt) and [Noto Sans](static/fonts/NotoSans-OFL.txt) are distributed under the SIL Open Font License 1.1 via [Fontsource](https://fontsource.org/).
