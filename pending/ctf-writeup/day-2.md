---
title: "DAY 2"
description: "CyberStudents Day 2 challenge involving Wireshark packet capture analysis to extract credentials and hidden data from network traffic."
category: "CTF Writeup"
tags: ["ctf", "writeup"]
published: true
---
The challenge description is as follows:
![Image](/images/Pasted_image_20251221230433.png)

Open the file in wireshark and sorting according to length, I observed this:

![Image](/images/Pasted_image_20251221231253.png)

A User logged in successful message.

Sorting in Ascending we should get the sequence of steps that led to this:
![Image](/images/Pasted_image_20251221231647.png)

USERNAME: [redacted]
PASSWORD: [redacted] (together these two values form the flag)

The flag is finally: csd{REDACTED}
