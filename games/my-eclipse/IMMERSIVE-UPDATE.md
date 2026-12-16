# ECLIPSE – Immersive Edition

Install: upload all files from this update into the existing `games/my-eclipse/` folder. Do not remove any original files, including `online.js`, `online.css`, `room-*.webp` and `voices/`.

- Five interactive spherical views, with projected hotspots, keyboard and touch navigation, zoom via mouse wheel, and inventory selection. Object interactions use the original game logic and return to the puzzle view.
- Rooms 1 and 2 have independently generated panoramic backgrounds. Rooms 3–5 are composite spherical backgrounds, with the original puzzle view projected into the front and an industrial panorama used as the surrounding background. They are not independent, physically coherent 360-degree scans.
- The introduction and five chapter MP4s use animated still images, not newly generated moving-scene footage. The original speech recordings and background music are retained. First entry into each subsequent chapter plays a skippable sequence in solo mode; online mode skips chapter videos.
- Original room views remain available, including on devices without WebGL. Original puzzle code and shared-room transport are retained.
- Verification: JavaScript syntax checked; 36 existing repository unit tests passed. Browser navigation is blocked in the test environment; device and live multiplayer validation remain outstanding.
