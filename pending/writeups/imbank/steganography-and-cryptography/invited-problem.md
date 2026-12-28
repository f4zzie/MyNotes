---
title: "Invited Problem — IMBank CTF Writeup"
description: "A payload is stacked three ways in a PNG: interleaved RGB LSB stego, double base64, then ROT13."
category: "CTF Writeup"
tags: [imbank, ctf, forensics, stego]
date: 2026-10-31
published: true
status: archive
---

| | |
|---|---|
| **Category** | Steganography & Cryptography |
| **Flag** | `flag{REDACTED}` |

## Files

`IM_Logo.png` and `Invited_Problem.zip` were copied from `~/Downloads/` into `files/`
(originals preserved).

```
$ file IM_Logo.png Invited_Problem.zip
IM_Logo.png:         PNG image data, 600 x 600, 8-bit/color RGBA, non-interlaced
Invited_Problem.zip: Zip archive data, made by v2.0 UNIX, last modified Sep 25 2026 16:06:52, uncompressed size 0, method=store

$ sha256sum IM_Logo.png Invited_Problem.zip
eedf96ad3a013b048f436ee65e5c12314168a5e7add4c585c41a255403d07532  IM_Logo.png
e5bb83d79cac6539f492792238ade524c6fa34e8672d81cd50cd7316e5ae207e  Invited_Problem.zip

sizes: IM_Logo.png = 25788 bytes, Invited_Problem.zip = 57158 bytes
```

## Scratch / observations

- Description says the message was **hidden *and* encrypted "more than once"** → expect **multiple stacked layers** (e.g. stego → archive → encrypted blob → stego again).
- `IM_Logo.png` is a clean 600×600 RGBA PNG — candidates: LSB stego (zsteg), palette/alpha tricks, appended data, chunk analysis.
- `Invited_Problem.zip` reports **uncompressed size 0, method=store** — unusual; may be an outer/decoy archive or contain a nested archive/PNG.
- Hint word: **"Careful"** → suggests paying attention to ordering/layers, possibly a subtle detail (bit order, password reuse, nested container).

## Candidate checks (when solving)

```
file, binwalk, exiftool, pngcheck, zsteg -a, stegseek/stegdetect, strings
unzip -l Invited_Problem.zip ; unzip -o ...
foremost / binwalk -e for carved members
check PNG trailing bytes after IEND (appended archive)
```

## Commands tried

```
file, binwalk, exiftool, pngcheck, zsteg -a, stegseek, steghide, strings
unzip -l Invited_Problem.zip ; unzip -o ...
foremost / binwalk -e
check PNG trailing bytes after IEND (appended archive)
```

Key observations:
- `IM_Logo.png` (provided) == `I&M Logo.png` inside the zip (sha256 `eedf96ad…`), 600×600 RGBA.
- Zip real members: `Bank.jpeg` (true JPEG 240×240), `I&M.jpeg` (paletted PNG 662×463),
  `I&M Logo.exe` / `I&M Logo.jpeg` / `INM Logo.jpeg` (identical paletted PNGs 600×600),
  `I&M Logo.png` (RGBA). All PNGs structurally clean; no trailing bytes, no tEXt, CRCs OK.
- Big visual look-alike red herrings: JPEG DCT (`steghide`/`stegseek` on `Bank.jpeg` empty),
  palette permutation, appended archives, `strings`/`MZ` false positives — all negative.

## Dead ends

- LSB bit-plane scans that treated R/G/B **separately** (and my first pass reading bit-1)
  all missed the payload. The payload is in the **interleaved** RGB LSB stream, so a
  per-channel scan or the wrong bit index yields nothing.
- `steghide` / `stegseek` on `Bank.jpeg` (capacity only 291 B), `zsteg -a` "nothing",
  `foremost`, `binwalk -e` → no hidden members.
- `outguess`/`jpegio` build/download attempts failed (JPEG branch abandoned, not needed).

## Solution

The message is stacked three ways, exactly as the description hinted
("hiding and encrypting a message more than once"):

1. **Stego (LSB):** the 600×600 RGBA `IM_Logo.png` carries data in the least-significant
   bit of each interleaved R, G, B sample, row-major (zsteg channel `b1,rgb,lsb,xy`).
   ```
   $ zsteg -E "b1,rgb,lsb,xy" IM_Logo.png
   [REDACTED — base64 payload]
   ```
2. **Base64 ×2:** decode the extracted ASCII twice.
   ```
   [REDACTED — base64 payload]
     -> [REDACTED — base64 of the ROT13 layer]
     -> [REDACTED]
   ```
3. **ROT13:** the remaining layer is ROT13 (`synt` -> `flag`, `vaz` -> `inm`).
   ```
   [REDACTED]
     --ROT13--> flag{REDACTED}
   ```

Reproduce with `solve/solve.py` (self-contained numpy/PIL LSB extractor + decode chain).

**Flag:** `flag{REDACTED}`

> ⚠️ Typo trap ("Careful"): the text extracted from the image contains a one-letter
> spelling mistake, and the grader rejects it as extracted. Read and correct the
> recovered text instead of copying it blindly. That is what the "Careful" hint means.
