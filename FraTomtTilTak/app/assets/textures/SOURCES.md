# Textures, sky and models for the 3D card (stories 2.4 and 2.12)

Every file here, in `../hdri/` and in `../models/` is **CC0 1.0** (public domain): free to use, change and publish,
no permission and no attribution required. The sources are listed anyway, so anyone can check them.
The images were re-encoded from the 1K JPG downloads (facades 1024 px, ground 512 px) to keep the
whole set small; nothing else was changed.

| Folder                                                                    | Used for                                                                           | Source                                                                                                              | Licence |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------- |
| `facade006/`                                                              | Steel and glass curtain wall                                                       | [ambientCG Facade006](https://ambientcg.com/view?id=Facade006)                                                      | CC0     |
| `concrete034/`                                                            | Precast concrete panels, roof                                                      | [ambientCG Concrete034](https://ambientcg.com/view?id=Concrete034)                                                  | CC0     |
| `plaster001/`                                                             | Cast-in-place concrete, rendered                                                   | [ambientCG Plaster001](https://ambientcg.com/view?id=Plaster001)                                                    | CC0     |
| `woodsiding008/`                                                          | CLT, timber cladding                                                               | [ambientCG WoodSiding008](https://ambientcg.com/view?id=WoodSiding008)                                              | CC0     |
| `facade018a/`                                                             | Neighbouring brick blocks                                                          | [ambientCG Facade018A](https://ambientcg.com/view?id=Facade018A)                                                    | CC0     |
| `facade001/`                                                              | Neighbouring glass block                                                           | [ambientCG Facade001](https://ambientcg.com/view?id=Facade001)                                                      | CC0     |
| `gravel043/`                                                              | The plot                                                                           | [ambientCG Gravel043](https://ambientcg.com/view?id=Gravel043)                                                      | CC0     |
| `grass004/`                                                               | Ground around the plot                                                             | [ambientCG Grass004](https://ambientcg.com/view?id=Grass004)                                                        | CC0     |
| `asphalt031/`                                                             | The street                                                                         | [ambientCG Asphalt031](https://ambientcg.com/view?id=Asphalt031)                                                    | CC0     |
| `../hdri/sky_1k.hdr`                                                      | Sky, daylight and reflections                                                      | [Poly Haven: Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | CC0     |
| `pavingstones138/`                                                        | Pavements (story 2.12)                                                             | [ambientCG PavingStones138](https://ambientcg.com/view?id=PavingStones138)                                          | CC0     |
| `bark014/`                                                                | Tree trunks (story 2.12)                                                           | [ambientCG Bark014](https://ambientcg.com/view?id=Bark014)                                                          | CC0     |
| `leafset024/`                                                             | Leaf cards in the tree crowns (story 2.12)                                         | [ambientCG LeafSet024](https://ambientcg.com/view?id=LeafSet024)                                                    | CC0     |
| `2k/plaster001/`, `2k/concrete034/`, `2k/facade006/`, `2k/woodsiding008/` | 2K colour and normal maps of the four facades, high quality step only (story 2.12) | the same ambientCG materials as above, 2K-JPG downloads                                                             | CC0     |
| `../models/street_lamp_01/`                                               | Street lights (story 2.12)                                                         | [Poly Haven: Street Lamp 01](https://polyhaven.com/a/street_lamp_01), 1K glTF                                       | CC0     |

Each material folder has `color.jpg` (sRGB), `normal.jpg` (OpenGL convention), `roughness.jpg` and,
where the facade has metal, `metalness.jpg`. Story 2.12 re-encoded its downloads with ffmpeg: the 2K
facade maps at 2048 px (colour and normal only), bark, leaves, paving and the street light's textures at 512 px;
`leafset024/opacity.jpg` is the leaf cut-out (alpha). People, cars and trees are built in code, not downloaded
(story 2.12, Oskar's choice A). Photos from real projects are only a visual reference
and are never shipped (story 2.4, decision 1).
