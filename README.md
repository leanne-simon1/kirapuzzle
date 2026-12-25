# Puzzle Nest

Ten puzzle and memory games for phone and tablet. Every puzzle is generated fresh. Stars hatch creatures.

- **Stack** – plain HTML, CSS and JavaScript; no build step, no dependencies
- **Offline** – works without internet after the first visit
- **Privacy** – progress and name stay on the device; no accounts, tracking or outside requests

## Publish on GitHub Pages

1. **Settings → Pages**
2. **Source** – Deploy from a branch
3. **Branch** – the branch holding these files, folder `/ (root)`, then **Save**
4. Open `https://<owner>.github.io/<repo>/` on the tablet, then **Add to Home Screen**

Safari can delete saved progress for sites left unused for a week. Home Screen apps are exempt. **Settings → Copy backup code** moves progress between devices.

## Games

| Game | Type | Easy | Medium | Hard |
|---|---|---|---|---|
| Echo Path | Memory | 9 stones, copy the path | 16 stones, longer paths | 16 stones, path in reverse |
| Pattern Flash | Memory | 4 by 4 | 5 by 5 | 5 by 5, board rotates |
| Pairs | Memory | 6 pairs | 10 pairs | 12 lookalike pairs |
| Shopping List | Memory | Any order | In order | In order, list changes |
| Match-Back | Memory | 1 card back | 2 cards back | 2 back, lookalikes, cards hide |
| Maze | Puzzle | 8 by 8 | 12 by 12, 3 gems | 12 by 12, lights out |
| Word Search | Puzzle | 8 by 8, 5 words | 10 by 10, 7 words | 12 by 12, 9 words, list hidden |
| Mini Sudoku | Puzzle | 4 by 4 | 6 by 6 | 6 by 6, few clues |
| Connect the Dots | Puzzle | 5 by 5 | 6 by 6 | 7 by 7 |
| Picture Logic | Puzzle | 5 by 5 | 8 by 8 | 10 by 10 |

## Rewards

- **Stars** – 1 to 3 per game; doubled on Medium, tripled on Hard
- **Eggs** – each star adds a speckle; a full egg hatches (6 stars, then 10, then 15)
- **Creatures** – 12 families of 3 forms, 36 in total
- **Daily quests** – 3 per day; no streaks, no penalty for missed days
- **Level advice** – harder after two 3-star games in a row, easier after two 1-star games

## What the evidence supports

- **Working memory games** – improve similar memory tasks; little or no carry-over to schoolwork or IQ ([Sala and Gobet 2017](https://www.gwern.net/doc/dual-n-back/2017-sala.pdf), [2020 meta-analysis](https://www.doi.org/10.3758/S13423-019-01681-Y))
- **Dyslexia fonts** – no reliable effect on reading speed or accuracy ([2026 meta-analysis](https://strathprints.strath.ac.uk/97732/1/Azzarello-etal-AD-2026-Does-font-improve-reading-in-dyslexic-children-meta-analysis.pdf)); three fonts are offered as a comfort choice
- **Game rewards** – raise motivation and time spent; effect on learning is mixed ([example trial](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5990857/))

## Editing

- **Words** – `js/words.js`; capital letters only
- **Pictures** – `js/engine/pictures.js`
- **Difficulty** – `LEVELS` at the top of each file in `js/games/`
- **Egg cost** – `eggCost` in `js/rewards.js`
- **New files** – add to the list in `sw.js`, or they will not work offline

```sh
npm start   # http://localhost:8000
npm test    # checks every generated puzzle is solvable
```

## Credits

- **Fonts** – Lexend, Atkinson Hyperlegible, OpenDyslexic; SIL Open Font License, copies in `fonts/`
- **Creatures** – original artwork drawn in code
- **Pokémon** – names appear only as Word Search words; trademarks of Nintendo, Creatures Inc. and GAME FREAK; no affiliation
