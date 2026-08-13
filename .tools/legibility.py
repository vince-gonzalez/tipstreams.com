#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Legibility gate for tipstreams.com.

Fails the build if any rendered text is too small or too low-contrast.
Run before every push:   python .tools/legibility.py

RULES (non-negotiable)
  1. No font-size below 12px. Anywhere. Inline, CSS, or generated template.
     Cut words before you shrink type.
  2. No text colour below 7:1 (AAA) against what it actually sits on.
     This includes the --text*/--success/--danger PALETTE VARIABLES: darkening
     one of those turns the whole page grey-on-navy while every per-element
     `color:` still looks fine. That exact blind spot is why this file exists.
  3. No text at alpha < 0.85, and no resting opacity < 0.85 on text/controls.
     A disabled control still has to be readable -- dim the background, not
     the label.

These exist because low-contrast micro-type shipped repeatedly and made the
product unphotographable. If you need an exemption, add it to ALLOW with a
reason -- don't loosen the rule.
"""
from __future__ import print_function
import re, sys, io, os, glob

MIN_PX      = 12.0
MIN_RATIO   = 7.0     # AAA. Nothing dim on a dark page -- ever.
MIN_ALPHA   = 0.85
MIN_OPACITY = 0.85

# Darkest background any body text sits on (page background).
PAGE_BG = '#080b10'
ACCENT  = '#f7931a'   # buttons/badges that set background: var(--accent)

# (pattern, reason) -- matches are skipped. Keep this list short and justified.
ALLOW = [
    (r'@keyframes',            'animation keyframes, not static text'),
    (r'border-color',          'border, not text'),
    (r'background',            'background, not text'),
    (r'box-shadow',            'shadow, not text'),
    (r'stroke',                'svg stroke, not text'),
    (r'header-logo-text',      'fallback glyph inside .logo-mark, which paints the orange accent behind it'),
    (r':hover',                'transient hover feedback, not a resting state'),
]


def luminance(hex_color):
    c = hex_color.lstrip('#')
    if len(c) == 3:
        c = ''.join(ch * 2 for ch in c)
    parts = []
    for i in (0, 2, 4):
        v = int(c[i:i + 2], 16) / 255.0
        parts.append(v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]


def contrast(fg, bg):
    l1, l2 = luminance(fg), luminance(bg)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def allowed(line):
    return any(re.search(pat, line) for pat, _ in ALLOW)


def block_background(lines, idx):
    """Background set by the enclosing CSS rule (or the same inline style).

    A colour must be judged against what it actually sits on. Walk back to the
    opening brace of the rule containing this line and look for a background
    there; fall back to the page background.
    """
    same = lines[idx]
    m = re.search(r'background(?:-color)?:\s*(#[0-9a-fA-F]{3,6})\b', same)
    if m:
        return m.group(1)
    if re.search(r'background(?:-color)?:\s*var\(--accent\)', same):
        return ACCENT
    for j in range(idx - 1, max(-1, idx - 25), -1):
        line = lines[j]
        # A '}' means everything above belongs to a DIFFERENT rule -- stop
        # before borrowing its background. Check this first.
        if '}' in line:
            break
        # In JS template strings, an adjacent element is a SIBLING, not a
        # parent (e.g. the white QR box next to the card's text). Adjacency
        # is not nesting -- don't borrow a background across one.
        if '<div' in line or 'innerHTML' in line or 'cardCSS' in line:
            break
        m = re.search(r'background(?:-color)?:\s*(#[0-9a-fA-F]{3,6})\b', line)
        if m:
            return m.group(1)
        if re.search(r'background(?:-color)?:\s*var\(--accent\)', line):
            return ACCENT
        if '{' in line:                  # reached the top of our own rule
            break
    return PAGE_BG


def check(path):
    problems = []
    text = io.open(path, encoding='utf-8').read()
    lines = text.split('\n')

    for n, line in enumerate(lines, 1):
        # --- rule 1: font size floor ---
        for m in re.finditer(r'font-size:\s*([0-9.]+)px', line):
            if float(m.group(1)) < MIN_PX:
                problems.append((n, 'FONT  %spx  (min %gpx)' % (m.group(1), MIN_PX), line.strip()[:90]))

        # --- rule 2: hex text colour contrast ---
        # If the SAME rule sets its own background, measure against that instead
        # of the page (e.g. black text on the orange logo badge is fine).
        for m in re.finditer(r'(?<!-)color:\s*(#[0-9a-fA-F]{3,6})\b', line):
            if allowed(line):
                continue
            bg = block_background(lines, n - 1)
            try:
                r = contrast(m.group(1), bg)
            except Exception:
                continue
            if r < MIN_RATIO:
                problems.append((n, 'CONTRAST  %s on %s = %.2f:1  (min %.1f)'
                                 % (m.group(1), bg, r, MIN_RATIO), line.strip()[:90]))

        # --- rule 2b: TEXT PALETTE VARIABLES ---
        # The most dangerous case: darkening --text-2/--text-3 turns every
        # element using var(--text-3) into grey-on-navy at once, while every
        # per-element `color:` still looks clean. Check the source of truth.
        for m in re.finditer(r'(--(?:text|text-2|text-3|success|danger)):\s*(#[0-9a-fA-F]{3,6})\b', line):
            try:
                r = contrast(m.group(2), PAGE_BG)
            except Exception:
                continue
            if r < MIN_RATIO:
                problems.append((n, 'PALETTE  %s = %s on %s = %.2f:1  (min %.1f)'
                                 % (m.group(1), m.group(2), PAGE_BG, r, MIN_RATIO), line.strip()[:90]))

        # --- rule 3a: low-alpha text ---
        for m in re.finditer(r'(?<!-)color:\s*rgba\([^)]*?,\s*(0?\.[0-9]+)\s*\)', line):
            if allowed(line):
                continue
            if float(m.group(1)) < MIN_ALPHA:
                problems.append((n, 'ALPHA  text at %s  (min %g)' % (m.group(1), MIN_ALPHA), line.strip()[:90]))

        # --- rule 3b: opacity that dissolves text/controls ---
        for m in re.finditer(r'opacity:\s*(0?\.[0-9]+)', line):
            if allowed(line):
                continue
            if float(m.group(1)) < MIN_OPACITY:
                problems.append((n, 'OPACITY  %s  (min %g)' % (m.group(1), MIN_OPACITY), line.strip()[:90]))

    return problems


def main():
    targets = sys.argv[1:]
    if not targets:
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        targets = [f for f in glob.glob(os.path.join(root, '*.html'))]

    total = 0
    for path in targets:
        problems = check(path)
        if problems:
            total += len(problems)
            print('\n%s' % os.path.basename(path))
            for n, what, snippet in problems:
                print('  line %-6d %s' % (n, what))
                print('         %s' % snippet)

    print('')
    if total:
        print('LEGIBILITY GATE: FAIL -- %d violation(s).' % total)
        print('Fix them. Do not lower the thresholds.')
        return 1
    print('LEGIBILITY GATE: PASS -- no text under %gpx, under %.1f:1, or dissolved by alpha/opacity.'
          % (MIN_PX, MIN_RATIO))
    return 0


if __name__ == '__main__':
    sys.exit(main())
