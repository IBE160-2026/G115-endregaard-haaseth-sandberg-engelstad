# Manual test plan

What automated tests cannot see: how it looks and how fast it runs on real machines (AD-19 layer 3).
Run before a release and after any change to the 3D view. Epic 6 (story 6.3) extends this plan.

## 3D card (story 2.4)

Open `npm run dev`, then `http://localhost:5173/?ramme`. A concept is not chosen until story 2.5, so the
card shows the empty site; after 2.5, check each row with the Konsept step.

| #   | Check                                            | Expected                                                                                                                                     |
| --- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The card loads                                   | "Laster 3D-visningen …" briefly, then the site in daylight; the landing page without `?ramme` loads no `three` (DevTools Network)            |
| 2   | Empty site                                       | Gravel plot inside a white edge, dashed limit line at 28 m, text "Tom tomt på 2 000 m². Høydegrense 28 m."                                   |
| 3   | Each system at 3–8 floors (after 2.5)            | Facade is the system's material: render (cast), concrete panels (precast), glass curtain wall (steel), timber (CLT); windows sit in the wall |
| 4   | 8 floors                                         | The top floor red, the limit line red, badge "Over grensen", text "1 etasje over grensen."                                                   |
| 5   | `?ramme&kvalitet=lav`                            | No ambient occlusion, pixel ratio 1, smaller shadows; still readable                                                                         |
| 6   | DevTools CPU 4× slowdown                         | After about 7 s the view drops to low quality by itself and stays above 30 fps                                                               |
| 7   | WebGL off (`chrome://flags` or a VM without GPU) | Static drawing and the visible text, no error                                                                                                |
| 8   | Reduced motion on (OS setting)                   | The camera does not drift; the skeleton does not pulse                                                                                       |
| 9   | Scroll the card out of view                      | Rendering pauses (GPU use drops in Task Manager)                                                                                             |
| 10  | Texture budget                                   | `dist/textures` + `dist/hdri` ≤ 15 MB                                                                                                        |
