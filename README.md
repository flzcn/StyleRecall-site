# StyleRecall

Project website for **StyleRecall: Long-Term Appearance Consistency for Rendered Video Stylization**.

[Project page](https://flzcn.github.io/StyleRecall-site/) · [Paper and appendix](https://flzcn.github.io/StyleRecall-site/assets/paper/StyleRecall.pdf)

Liangzhen Fei, Zhizhen Wu, Ganggui Ding, Yazhen Yuan, and Juyong Zhang.

This repository contains the static website, demonstration media and manuscript.

## Preview

Serve this directory using an HTTP server with byte-range support for media seeking. There is no build step, external font dependency, analytics or third-party JavaScript. The entry point is `index.html`.

## Page structure

1. Title, author information and paper links.
2. One presentation area with **Interactive Demo** and **Full Presentation** tabs. The interactive comparison is the default. Switching pauses the other mode and retains playback positions; chapter links remain available in the full presentation.
3. **Abstract**, unchanged from the preceding version.
4. **Gallery**, with a Small City feature (Anime / Watercolor, 30 fps) and six other UE-rendered clips.
5. **Method**, with paper-aligned subsection names.
6. **Long-Term Appearance Consistency**, with same-view, changed-view and dynamic-object cases.
7. **Continuous Stylization in Small City**, with a selected baseline / StyleRecall wipe, optional synchronized source view, two styles, and complete 32-second videos.
8. **3DGS Applications**, with six reconstructed-scene videos, native source/output revisit pairs for the four new Comic scenes, and a two-scene style explorer.
9. **BibTeX**.

## Presentation details

- Compact author/title block and a custom vector identity.
- Same-checkpoint history-off/on Watercolor street hero (C031), initially paused at the actual F0607 revisit. The earlier StyleRecall appearance at F0065 remains visible below. Play full sequence starts from the beginning of the existing 19.7-second clip.
- Three shared comparison viewers use a full-frame draggable wipe by default. Side-by-side mode preserves playback time. Native range controls support pointer dragging, touch and keyboard arrows/Home/End; the center button restores 50/50.
- Revisit controls seek both methods to the same frame. Playback, buffering and source expansion share the same timeline. The divider only changes visibility; it never resizes, blends or warps the outputs.
- Small City initially shows recorded frame F0120 (4.0 seconds), matching the existing posters. Its Play full sequence control starts at F0000. Baseline/style changes retain the chosen position after media has been loaded.
- Eight UE-rendered outputs (including two styles of the same Small City sequence) and six separate 3DGS clips. Viewers cycle within their group. Source/output video switching is available where complete source videos exist; the four new Comic scenes instead expose native source/output frame pairs.
- A real retrieval example at F0260, with actual selected patches for query group F0257–F0260, switchable between scene-guided and image-guided branches.
- Small City uses only the 961-frame, 30 fps Anime and Watercolor results. Its Flat Vector and 60 fps versions are not included. Earlier Flat vector examples from other scenes remain unchanged.
- Small City compares complete systems: original TeleStyle, windowed VACE-14B and native-streaming JoyAI-0811. These are not same-checkpoint memory ablations. The setup note discloses unequal model/sampling budgets and first-frame provenance.
- Three revisit cases, with separately labeled original-backbone and same-checkpoint history-off comparisons.
- Original-pixel frame pairs and equal-coordinate detail crops. Changed viewpoints are not presented as geometrically aligned images.
- The full narrated video appears only in the opening presentation area. Method figure, unchanged paper PDF and citation are retained.
- Responsive wipe and side-by-side viewing on phones, synchronized method switches, keyboard controls and reduced-motion support. The initial hero does not autoplay. Earlier/revisit frame evidence remains in separate columns, including when camera viewpoints change.

## Evidence and media

The original eighteen silent clips are trimmed from existing experiment videos. The expansion adds seventeen complete, silent presentation encodes: four files for two UE examples, four 3DGS output videos, and nine files for the two Small City system comparisons (with a shared source). All displayed Small City methods use the same complete 961-frame timeline at 30 fps. Added videos preserve 960×544 resolution, original frames and timing; H.264 compression and fast-start metadata are used for web delivery. No model outputs were regenerated, retouched, interpolated or color-graded. The selected qualitative examples do not replace aggregate evaluation.

`comparison-viewer.js` and `comparison-viewer.css` implement the shared comparison interaction. `media-data.js` contains public clip/frame metadata; `extras-data.js` contains the actual retrieval and style-explorer images. Native stills are converted losslessly to WebP. The style explorer distinguishes sampled output frames from continuous videos. Original source paths, checkpoint bindings and file hashes are retained in a separate local audit outside this public folder. The manuscript includes the main paper and appendix.

Retrieval illustrations composite the recorded generated history with the supplied selection-mask and outline layers. Selected patches are not inferred or redrawn. Unselected regions are faded only in these explicitly labeled retrieval illustrations.

## Publication

GitHub Pages serves the repository root on the `main` branch at:

https://flzcn.github.io/StyleRecall-site/

The `.nojekyll` file allows direct static publication. No build dependencies are required. Push updates to `main` to publish a new website version.

The paper button links to the manuscript hosted on this site. An arXiv link and a separate research-code link can be added when available. No conference acceptance is implied.
