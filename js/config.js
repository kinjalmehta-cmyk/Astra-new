/* ==========================================================================
   MOTION SETTINGS. Everything you are likely to tune lives in this file.
   Seconds for time-based motion, 0–100 for scroll-based motion.
   Eases are GSAP names: https://gsap.com/docs/v3/Eases
   ========================================================================== */
window.Astra = window.Astra || {};

Astra.config = {

  /* ---------- 1. Page load: `at` = start time, `for` = duration (seconds) ---------- */
  intro: {
    sky:       { at: 0.00, for: 1.30, ease: 'sine.out' },
    leaves:    { at: 0.20, for: 1.50, ease: 'power3.out', angle: 9, drop: 46 },   // starts `angle`° lifted and `drop`px higher, settles once
    nav:       { at: 0.60, for: 0.65, ease: 'power2.out', y: -14 },
    badge:     { at: 0.85, for: 0.60, ease: 'power2.out', y: 14 },
    headline:  { at: 0.95, for: 0.85, ease: 'power3.out', y: 30, stagger: 0.13 }, // stagger = gap between lines
    underline: { at: 1.90, for: 0.65, ease: 'power2.inOut' },
    ctas:      { at: 2.05, for: 0.60, ease: 'power2.out', y: 14, stagger: 0.09 },
    hands:     { at: 2.25, for: 1.20, ease: 'power3.out', distance: 0.36 },       // distance = share of the window width travelled
    nodes:     { at: 3.15, for: 0.45, ease: 'power2.out' },
    energy:    { at: 3.25, for: 0.80, ease: 'power2.inOut' }
  },

  /* ---------- 2. Energy between the hands ---------- */
  energy: {
    amplitude: 7,          // how far the current strays from the straight line, px at 1920
    speed: 1,              // 0.5 = calmer, 2 = more nervous
    sparks: 6,             // particles travelling along the lines
    sparkSpeed: 0.42,      // line lengths per second
    glow: 0.55             // fingertip glow opacity
  },

  /* Slow wave through the blue AI hand. The fingertips stay still so the lines stay attached. */
  handWave: {
    amplitude: 7,          // height of the long swell, px at 1920 (0 for both this and ripple = off)
    ripple: 2.2,           // height of the finer ripple on top of it
    speed: 1,              // 1 = one swell about every 12 seconds, 0.5 = half as fast
    sheen: 0.05,           // how much the light shifts with the wave
    fadeIn: 3              // seconds to grow from still to full movement
  },

  /* ---------- 3. Scroll: hero → dashboard ----------
     `length` is the scroll distance of the whole transition in window heights.
     Each step is [from, to] in percent of that distance. Steps may overlap.          */
  scroll: {
    length: 1.6,
    pinned: 0.92,          // the scene is held for this share of the distance, then the page scrolls normally
    smoothing: 0.6,        // seconds the timeline takes to catch up with the scrollbar (0 = locked to it)

    // Stage 1: energy transformation
    descriptions: { range: [0, 13],   ease: 'none' },
    calm:         { range: [3, 24],   ease: 'sine.inOut' },   // current and sparks die down
    hands:        { range: [4, 50],   ease: 'sine.inOut' },
    bundle:       { range: [12, 42],  ease: 'none' },         // seven lines collapse into one

    // Stage 2: rectangle
    sides:        { range: [42, 62],  ease: 'sine.inOut' },   // corners pull the vertical lines down
    bottom:       { range: [59, 70],  ease: 'sine.inOut' },   // bottom edge closes from both corners
    sky:          { range: [38, 88],  ease: 'none' },

    // Stage 3: dashboard
    tabs:         { range: [64, 86],  ease: 'power1.out' },   // left to right, with the divider and hatch
    dashboard:    { range: [72, 95],  ease: 'power2.out', y: 56 }
  },

  /* ---------- 4. Dashboard walkthrough ---------- */
  walkthrough: {
    startAt: 0.95,         // scroll progress after which it may start
    initialStage: 1,       // 0 Discover · 1 Exploit · 2 Validate · 3 Fix
    firstDelay: 0.5,
    cursor: { min: 0.6, max: 0.9, ease: 'power2.inOut', curve: 0.16 },   // seconds per move; curve = bend of the path
    pause: 0.18,           // beat between arriving and reacting
    lift: { y: -6, scale: 1.02, for: 0.5, ease: 'power2.out' },
    panel: { for: 0.6, ease: 'power3.out', x: 18 }
  },

  /* Stages: `target` is the dashboard element the cursor explains (data-target in index.html).
     Discover is the Figma copy. The other three reuse the stage copy of the earlier Astra homepage
     and only figures that are already on the dashboard. */
  stages: [
    { name: 'Discover', target: 'running', place: 'figma', eyebrow: 'Discover - Live Scan', title: 'Mapping your attack surface',
      text: 'The discovery agent behind this running scan is crawling your domains, APIs and cloud accounts, queuing every new asset for testing.',
      stats: [['Domains', '42'], ['API endpoints', '186'], ['Cloud assets', '27']] },
    { name: 'Exploit', target: 'running', place: 'figma', eyebrow: 'Exploit - Live Scan', title: 'Chaining real attack paths',
      text: 'Agents chain real attack paths against every discovered asset, safely proving which weaknesses can actually be exploited.',
      stats: [['Domains', '42'], ['API endpoints', '186'], ['Cloud assets', '27']] },
    { name: 'Validate', target: 'findings', place: 'right', eyebrow: 'Validate - Live Scan', title: 'Only confirmed findings',
      text: 'Each exploit is re-run and reviewed by security experts, so only confirmed, reproducible findings reach your team.',
      stats: [['Open findings', '700'], ['Still running', '1'], ['Security grade', 'D']] },
    { name: 'Fix', target: 'actions', place: 'above-left', eyebrow: 'Fix - Live Scan', title: 'Ready-to-merge fixes',
      text: 'Validated findings arrive with ready-to-merge fixes in your workflow, then get rescanned to confirm they are closed.',
      stats: [['Open findings', '700'], ['Still running', '1'], ['Security grade', 'D']] }
  ]
};
