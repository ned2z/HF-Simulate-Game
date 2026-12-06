# Mentor avatar credits

The mentor portraits in this folder are generated with
[DiceBear](https://www.dicebear.com/) using the **`lorelei`** style.

- DiceBear core library: **MIT License**
- `lorelei` style: **CC0 1.0 Universal (public domain)** — free for personal and commercial use, no attribution required.

Generation (see repo history) used the DiceBear v9 SVG endpoint and were
rasterized to 512×512 PNG via `sharp`, e.g.:

```
https://api.dicebear.com/9.x/lorelei/svg?seed=Araya&backgroundType=gradientLinear&backgroundColor=ff9900,3b2a12&radius=8
```

| File | Character | Seed | Background (gradient) |
|---|---|---|---|
| `mentor-rinrada.png` | รินรดา / Rinrada — Chief Risk Officer | `Araya` | `#FF9900 → #3B2A12` |
| `mentor-marcus.png`  | มาร์คัส / Marcus — Head of Macro & Commodities | `Somchai` | `#00E676 → #0F2A1A` |
| `mentor-sora.png`    | โซระ / Sora — Lead Volatility Quant | `SoraQuant` | `#00D4FF → #0F2733` |

To replace with final commissioned art, drop-in files with the **same
filenames** (square PNG, ~512–1024px) — no code changes required.
