# Safaricom CTF (safctf) — Beginner Writeups

Beginner-friendly, step-by-step writeups for the challenges we solved. Each follows the same
10-section format (Overview → What You Need → Recon → Identify the Vuln → Exploit →
Capture the Flag → Why It Works → Common Mistakes → How to Defend → Key Takeaways). Tooling
favors **curl / browser DevTools / Burp / standard CLI**; where a solver script is genuinely
needed it's kept optional at the end under *"Advanced Alternative."*

| Pts | Challenge | Category | Core technique | Writeup |
|----:|-----------|----------|----------------|---------|
| 150 | Pixel Courier | Reversing | ELF crackme: recover password, XOR-decode flag | [pixel-courier-writeup.md](pixel-courier-writeup.md) |
| 200 | Night Bus | Web / IDOR | Hidden order; object id = `sha256(reference)[:24]` | [night-bus-writeup.md](night-bus-writeup.md) |
| 250 | Second Pressing | Forensics | SQLite WAL holds overwritten (base64+zlib) flag | [second-pressing-writeup.md](second-pressing-writeup.md) |
| 300 | Captain Orders | AI / Prompt Injection | Base64-encode bypass of a keyword guardrail | [captain-orders-writeup.md](captain-orders-writeup.md) |
| 300 | Fancy Details | Forensics / Stego | EXIF ROT13 → `password`; openssl PBKDF2 iter=100000 | [fancy-details-writeup.md](fancy-details-writeup.md) |
| 300 | Harbor Lights | Web / Access Control | Path-traversal past a `public/` prefix check | [harbor-lights-writeup.md](harbor-lights-writeup.md) |
| 350 | Stageworks | Web / Access Control | AssumeRole: leaked ExternalId + session tag | [stageworks-writeup.md](stageworks-writeup.md) |
| 450 | Prism Orchestra | Reversing | Bytecode VM; invert ops to recover password | [prism-orchestra-writeup.md](prism-orchestra-writeup.md) |
| 550 | Blue Meridian | Web / Correlation | Triangulate the voyage → `SHA256(ref\|station\|HH:MMZ)` | [blue-meridian-writeup.md](blue-meridian-writeup.md) |

**Total: 9 solved, 2550 points.**

## Flags

```
Pixel Courier     safctf{REDACTED}
Night Bus         safctf{REDACTED}
Second Pressing   safctf{REDACTED}
Captain Orders    safctf{REDACTED}
Fancy Details     safctf{REDACTED}
Harbor Lights     safctf{REDACTED}
Stageworks        safctf{REDACTED}
Prism Orchestra   safctf{REDACTED}
Blue Meridian     safctf{REDACTED}
```

## Still open (not solved here)

- **Citrus Proof** (`:8320`) — JWT role escalation; signature uses a strong secret, `alg:none`
  and other forgeries rejected. No hidden route found. Unsolved.
- **Quick Recovery** (`:8010`) — enumeration stalled before completion.

> Targets were event-local (`54.72.82.22:<port>`) and are likely offline after the CTF.

---

## Numbered beginner series (this set)

These 12 writeups follow the exact 10-section beginner format (Overview → What You
Need → Recon → Identify the Vuln → Exploit → Capture the Flag → Why It Works →
Common Mistakes → How to Defend → Key Takeaways). Tooling favors **curl / browser
DevTools / Burp / standard CLI**; the rare solver script is kept short and explained
line by line, with a fuller version under an optional *Advanced Alternative* heading.

| Pts | Challenge | Category | Core technique | Writeup |
|----:|-----------|----------|----------------|---------|
| 200 | Know Your Limits | Web | SQL injection login bypass (`admin'--`) | [01-know-your-limits.md](01-know-your-limits.md) |
| 250 | Head Office | Web / Access Control | Spoofed `X-Real-IP: 127.0.0.1` header | [02-head-office.md](02-head-office.md) |
| 250 | Archived | Web | XXE file read (`/fetch_user`) | [03-archived.md](03-archived.md) |
| 300 | Second Look | Web / RCE | SSTI via `message` parameter | [04-second-look.md](04-second-look.md) |
| 300 | Secret Vault | Web | SQLi + decrypting with a weak Base64 key | [05-secret-vault.md](05-secret-vault.md) |
| 300 | Upload Your Art | Web | Unrestricted PHP upload → webshell | [06-upload-your-art.md](06-upload-your-art.md) |
| 350 | Ginger Juice Shop | Web / RCE | SSTI with a WAF-bypass payload | [07-ginger-juice-shop.md](07-ginger-juice-shop.md) |
| 450 | Tomcat Path Traversal | Web | Path traversal → leaked Basic creds → `/admin` | [08-tomcat-path-traversal.md](08-tomcat-path-traversal.md) |
| 150 | Comeback Pocket | Forensics / Crypto | Android backup + PBKDF2/AES-GCM | [09-comeback-pocket.md](09-comeback-pocket.md) |
| 200 | Northern Lights | Forensics / Crypto | iOS backup + PBKDF2/AES-GCM | [10-northern-lights.md](10-northern-lights.md) |
| 300 | Three Encores | Crypto | Håstad broadcast attack (`e=3`, reused `c`) | [11-three-encores.md](11-three-encores.md) |
| 350 | Parallel Lines | Crypto | Keystream reuse + byte permutation | [12-parallel-lines.md](12-parallel-lines.md) |

**Total: 12 solved — 3400 points.**

### Flags

```
Know Your Limits        safctf{REDACTED}
Head Office             safctf{REDACTED}
Archived                safctf{REDACTED}
Second Look             safctf{REDACTED}
Secret Vault            safctf{REDACTED}
Upload Your Art         safctf{REDACTED}
Ginger Juice Shop       safctf{REDACTED}
Tomcat Path Traversal   safctf{REDACTED}
Comeback Pocket         safctf{REDACTED}
Northern Lights         safctf{REDACTED}
Three Encores           safctf{REDACTED}
Parallel Lines          safctf{REDACTED}
```

(For Comeback Pocket, Northern Lights, Three Encores, and Parallel Lines the value you
recover offline is an *internal answer*; the value above is what `POST /submit`
returns. See each writeup's Section 6.)
