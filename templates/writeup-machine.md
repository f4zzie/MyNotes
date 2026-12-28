---
title: "<% tp.file.title %> — Hack The Box Writeup"
description: "One sentence for listings and search results."
category: "HTB Writeup"
tags: [hackthebox]
date: <% tp.date.now("YYYY-MM-DD") %>
published: false
status: archive
image: ""
---
<%*
/*
  AutoRpt-style machine writeup.
  SAFETY: keep published:false until the machine is RETIRED, and replace every
  real flag/credential with flag{REDACTED}. Raw values live only in a gitignored
  flag.txt next to the note. status:"official" features the note on the homepage.
*/
-%>

# <% tp.file.title %> — Hack The Box Writeup

## Summary

| Field | Value |
|---|---|
| Machine | <% tp.file.title %> |
| Platform | Hack The Box |
| Target IP | `10.10.x.x` |
| OS | |
| Difficulty | |
| Classification | Official |
| User flag | `flag{REDACTED}` |
| Root flag | `flag{REDACTED}` |

| Area | Lessons learned |
|---|---|
| **Objective** | |
| **Key takeaway** | |
| **Biggest struggle** | |

## Introduction

Describe the box, the attack chain in one paragraph, and the headline result.

- Target: `10.10.x.x`
- Domain: ``
- Host: ``

## Service Enumeration

```bash
nmap -p- --min-rate=2000 -T4 10.10.x.x
nmap -sC -sV -p<ports> 10.10.x.x
```

| Port | Service | Notes |
|---|---|---|
| | | |

## Exploitation & Low-Privilege Shell

**Vulnerability.** What it is, severity, why it works.

Steps to reproduce:

1.
2.

```bash
# proof-of-concept
```

Recovered credential: `user : flag{REDACTED}`

## user.txt

```text
flag{REDACTED}
```

## Privilege Escalation

**Vulnerability.** What it is and why it escalates.

Steps to reproduce:

1.
2.

```bash
# privesc proof-of-concept
```

## root.txt

```text
flag{REDACTED}
```

## Recommendations

-

## Conclusion

<% tp.file.cursor(0) %>
