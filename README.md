# StyleRecall

Project website for **StyleRecall: Long-Term Appearance Consistency for Rendered Video Stylization**.

[Project page](https://flzcn.github.io/StyleRecall-site/) · [arXiv:2612.31079](https://arxiv.org/abs/2612.31079) · [Paper and appendix (PDF)](https://arxiv.org/pdf/2612.31079)

Liangzhen Fei and Zhizhen Wu share first authorship. Yazhen Yuan and Juyong Zhang are the corresponding authors. Yazhen Yuan is the project lead.

This repository contains the static website, demonstration media and a [local copy of the manuscript](assets/paper/StyleRecall.pdf).

## Citation

```bibtex
@misc{fei2026stylerecall,
  title = {{StyleRecall}: Long-Term Appearance Consistency for Rendered Video Stylization},
  author = {Liangzhen Fei and Zhizhen Wu and Ganggui Ding and Yazhen Yuan and Juyong Zhang},
  year = {2026},
  eprint = {2612.31079},
  archivePrefix = {arXiv},
  primaryClass = {cs.CV},
  url = {https://arxiv.org/abs/2612.31079}
}
```

## Website editions

The [main address](https://flzcn.github.io/StyleRecall-site/) serves the current homepage. Each numbered tag also has a browsable archive and its own paper PDF.

| Edition | Project page | Complete source and media |
| --- | --- | --- |
| v1 · Previous public homepage | [Browse v1](https://flzcn.github.io/StyleRecall-site/v1/) | [Git tag v1](https://github.com/flzcn/StyleRecall-site/tree/v1) |
| v2 · Four-style highlights and gallery | [Browse v2](https://flzcn.github.io/StyleRecall-site/v2/) | [Git tag v2](https://github.com/flzcn/StyleRecall-site/tree/v2) |

On pushes to `main`, GitHub Pages builds these editions from their Git tags. Each archive uses the styles, scripts and paper from that tag. It shares a media directory only when all of the archived files in that directory have identical Git blobs. To preview the published layout locally, run `python .github/build_pages.py OUT` with an empty output directory and serve that directory.

## Preview

Serve this directory using an HTTP server with byte-range support for media seeking. There is no build step, external font dependency, analytics or third-party JavaScript. The entry point is `index.html`.

The default palette pairs cobalt blue with apricot. Append `?palette=coral` to preview the coral version with the same footage and layout.

## Page structure

1. Title, author information and paper links.
2. One presentation area with **Highlights**, **Compare** and **Full video** tabs. A 13-second silent reel opens the page. The comparison and narrated presentation have direct links at `#quick-demo` and `#full-demo`.
3. **Gallery — Worlds in style.** The four featured clips are Airport concourse in Flat Vector, Small City in Anime, Downtown in Watercolor and Art gallery in Comic. Seven additional clips include the longer Airport character sequence and the Anime version of Art gallery.
4. **Abstract**, verbatim, aligned with the shared two-column section grid.
5. **Method — Find. Recall. Restyle.** An actual query, selected historical patches and output explain the process. The original paper diagram remains available under Full architecture.
6. **Comparisons — Style across time.** Revisit examples are followed by a complete 32-second Small City sequence in two styles against three baselines.
7. **3DGS Applications — Reconstructed. Restyled.** Art gallery (Anime), Grocery store (Comic) and Living room (Flat Vector) lead this section. Four more clips include Neighborhood shop. The section also offers source/output revisit pairs and a two-scene style explorer.
8. **BibTeX**.

## Presentation details

- Compact author/title block and a custom vector identity.
- The silent opening reel contains 390 output frames at 30 fps. It opens on Small City Watercolor (frame 150), followed at 5.2 s by Living room Flat Vector (frame 207), at 7.9 s by the Airport Anime runner (frames 240–320 of C054), and at 10.6 s by Grocery store Comic (frame 315). Frame numbers refer to the original sequences. Each scene button uses its shot's first frame. Playback pauses offscreen and respects manual pauses, reduced motion and data saving.
- The Compare tab presents the same-checkpoint Watercolor street ablation (C031), initially paused at frame 607, with the earlier StyleRecall appearance at frame 65. Play sequence starts at the beginning of the 19.7-second clip.
- The revisit comparison opens on Downtown Watercolor at frame 607. The gallery shows a wider view from frame 290 of the same output. Both revisit wipes open at 30% baseline and 70% StyleRecall. The Small City system comparison opens at 50/50. All three support dragging, keyboard control, equal-width centering and side-by-side inspection.
- Revisit controls seek both methods to the same frame. Playback, buffering and source expansion share the same timeline. The divider only changes visibility; it never resizes, blends or warps the outputs.
- Small City initially shows recorded frame 120 (4.0 seconds), matching the existing posters. Its Play sequence control starts at frame 0. Baseline/style changes retain the chosen position after media has been loaded. Switching study tabs pauses hidden players.
- Eight UE-rendered outputs and seven 3DGS clips. The Anime and Comic art gallery videos share the same full source sequence. Their native generated revisit frames are specific to each style.
- A real retrieval example at frame 260, with actual selected patches for query group 257–260, switchable between scene-guided and image-guided branches. The original full architecture and retrieval provenance remain expandable.
- Small City uses only the 961-frame, 30 fps Anime and Watercolor results. Its Flat Vector and 60 fps versions are not included. Earlier Flat Vector examples from other scenes remain unchanged.
- Small City compares complete systems: original TeleStyle, windowed VACE-14B and native-streaming JoyAI-0811. These are not same-checkpoint memory ablations. The setup note discloses unequal model/sampling budgets and first-frame provenance.
- Three revisit cases, with separately labeled original-backbone and same-checkpoint history-off comparisons.
- Original-pixel frame pairs and equal-coordinate detail crops. Changed viewpoints are not presented as geometrically aligned images.
- The full narrated video appears only in the opening presentation area.
- Responsive wipe and side-by-side viewing on phones, synchronized method switches, keyboard controls and reduced-motion support. Earlier/revisit frame evidence remains in separate columns, including when camera viewpoints change.

## Evidence and media

The original eighteen silent clips are trimmed from existing experiment videos. The expansion adds seventeen complete, silent presentation encodes: four files for two UE examples, four 3DGS output videos, and nine files for the two Small City system comparisons (with a shared source). All displayed Small City methods use the same complete 961-frame timeline at 30 fps. Added videos preserve 960×544 resolution, original frames and timing; H.264 compression and fast-start metadata are used for web delivery. No model outputs were regenerated, retouched, interpolated or color-graded. The selected qualitative examples do not replace aggregate evaluation.

The complete E02 Anime art gallery output and its source each contain 865 frames. Both H.264 streams were copied from the archived result. Curated gallery posters are lossless WebP encodes of decoded output frames, whose global indices are recorded in `media-data.js`. The Small City comparison continues to show synchronized posters from frame 120 for all methods.

`comparison-viewer.js` and `comparison-viewer.css` implement the shared comparison interaction. `editorial.css` defines the refined page grid, contrast, curated galleries and disclosures. `media-data.js` contains public clip/frame metadata; `extras-data.js` contains the actual retrieval and style-explorer images. Native stills are converted losslessly to WebP. The style explorer distinguishes sampled output frames from continuous videos. Original source paths, checkpoint bindings and file hashes are retained in a separate local audit outside this public folder. The manuscript includes the main paper and appendix.

Retrieval illustrations composite the recorded generated history with the supplied selection-mask and outline layers. Selected patches are not inferred or redrawn. Unselected regions are faded only in these explicitly labeled retrieval illustrations.

## Publication

GitHub Pages serves the repository root on the `main` branch at:

https://flzcn.github.io/StyleRecall-site/

The `.nojekyll` file allows direct static publication. No build dependencies are required. Push updates to `main` to publish a new website version.

The arXiv button opens the paper's abstract page. The Paper PDF link in the navigation bar opens the full paper on arXiv.
