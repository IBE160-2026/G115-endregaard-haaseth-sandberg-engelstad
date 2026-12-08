# People for the walk-around prototype (story 4.12) and the 3D card (story 4.11)

Used by the prototype page `/byggeplass.html` and, since story 4.11, by the game's 3D card in stage 2 (Oskar, 2026-12-08: first "bruk CC0-figurer bare i prototypen", then "jeg vil ha med cc0, lastebiler osv med i spillet"; this changes choice A of story 2.12 for people only). Every file here is **CC0 1.0** (public domain), by Quaternius: free to use, change and publish, no
attribution required. The source is listed anyway.

| File                                                              | From                                                                                                                                       | Licence |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| `male.gltf`, `male.bin`, `male_*.jpg`, `brow_male.png`, `eye.jpg` | [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html), Standard (free) version: `Superhero_Male_FullBody` | CC0     |
| `female.gltf`, `female.bin`, `female_*.jpg`, `brow_female.png`    | the same pack: `Superhero_Female_FullBody`                                                                                                 | CC0     |
| `animations.glb`                                                  | [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), Standard (free) version: `UAL1_Standard.glb`   | CC0     |

Changes, so the set stays small: textures re-encoded with ffmpeg (body colour and normal maps at 1024 px JPG, eyes
and eyebrows at 256 px; the roughness maps dropped for a constant). The animation file keeps 8 of 43 clips
(Idle, Walk, Interact, PickUp_Table, Fixing_Kneeling, Driving, Sitting_Idle, Idle_Talking), without finger channels
and resampled (gltf-transform `resample`, tolerance 1e-3); the mannequin mesh is removed. Work clothes, hard hats
and vests are added in code (`src/ui/walk/people.ts`).
