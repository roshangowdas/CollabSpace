# CollabSpace — Design System & Tactile OS Specification

> **Document Version:** 2.4.0  
> **Status:** Production / Implemented  
> **Aesthetic Direction:** Hoy Editorial Warm Neutrals × Modern Tactile Skeuomorphism  
> **Platform Theme:** "Tactile OS — The Physical SaaS Operating System"

---

## 1. Design Philosophy & Vision

CollabSpace departs from flat, sterile SaaS interfaces and over-saturated glassmorphism. Instead, it fuses two foundational design traditions:

1. **Hoy Design System Foundations**:
   - Editorial warmth through restrained neutral surfaces (Warm Cream `#ECECEA` in light mode, Deep Neutral Warm Dark `#191918` in dark mode).
   - Consistent 6px micro-radii (`--radius: 6px`) conveying machined precision.
   - Purposeful brand accent bursts rather than overwhelming background gradients.

2. **Modern Tactile Skeuomorphism ("Tactile OS")**:
   - Physicality inspired by professional analog audio and synthesizer hardware decks (e.g., Teenage Engineering, Braun, and Roland gear).
   - Real-world lighting physics: A consistent top-center light source generating specular edge bevels, subtle drop shadows, and recessed groove sockets.
   - Mechanical micro-interactions: Depressable buttons (`active:translate-y-[1.5px]`), tactile toggle switches with embossed grip ridges (`|||`), rotary dial dish insets, and glowing status LEDs.

---

## 2. Color Palette & System Design Tokens

### 2.1 CSS Variables & System Foundation

```css
:root {
  /* Hoy Design System — Warm Editorial Light */
  --background: 60 6% 97%;           /* #FAF9F6 */
  --foreground: 60 2% 34%;           /* #585855 */
  --card: 0 0% 100%;                 /* #FFFFFF */
  --card-foreground: 60 2% 34%;
  --primary: 60 2% 34%;
  --primary-foreground: 60 6% 96%;
  --secondary: 60 6% 92%;           /* #ECECEA */
  --secondary-foreground: 60 2% 34%;
  --muted: 60 6% 92%;               /* #ECECEA */
  --muted-foreground: 60 2% 44%;    /* #73736F */
  --border: 60 4% 86%;              /* #DFDFDA */
  --radius: 6px;
}

.dark {
  /* Hoy Design System — Deep Neutral Warm Dark */
  --background: 60 3% 9.6%;         /* #191918 */
  --foreground: 60 6% 92%;          /* #ECECEA */
  --card: 60 2% 13.5%;              /* #232320 */
  --card-foreground: 60 6% 92%;
  --primary: 60 6% 92%;
  --primary-foreground: 60 3% 9.6%;
  --secondary: 60 2% 18%;           /* #2E2E2A */
  --secondary-foreground: 60 6% 92%;
  --muted: 60 2% 18%;
  --muted-foreground: 240 2% 57%;   /* #8E8E93 */
  --border: 60 2% 22%;              /* #393935 */
}
```

### 2.2 Skeuomorphic Hardware Color Palette

| Hardware Token | Hex Value | Visual Appearance | Application |
| :--- | :--- | :--- | :--- |
| **`skeuo-orange`** | `#FF4D2D` / `#E8360D` | Saturated industrial vermilion | Brand buttons, active deck accents, notification badges |
| **`skeuo-cyan`** | `#26D0CE` / `#1A9FB2` | Glossy analog cyan/teal | Active pill toggle switch thumb, live sync indicators |
| **`skeuo-dial`** | `#2A2D33` / `#1E2024` | Matte anodized dark charcoal | Rotary dial body, slider knobs, dark chassis borders |
| **`skeuo-chassis-light`** | `#E5E7EB` / `#D1D5DB` | Beveled industrial matte aluminum | Light hardware card chassis, button caps |
| **`skeuo-chassis-dark`** | `#1E2024` / `#141518` | Matte anodized black metal | Dark chassis cards, inset switch sockets |
| **`skeuo-led-green`** | `#22C55E` / `#86EFAC` | Illuminated phosphor green | Online status, successful connections, live presence |
| **`skeuo-led-orange`** | `#F59E0B` / `#FDE047` | Illuminated warm amber | In-progress tasks, pending sync, warning alerts |

---

## 3. Typography & Hierarchy

### 3.1 Font Family & Rendering
- **Primary Typeface**: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif.
- **Font Feature Settings**: `"cv02", "cv03", "cv04", "cv11"` enabled for enhanced glyph legibility.
- **Monospace Typeface**: JetBrains Mono, "Fira Code", monospace (applied to metadata, hardware presets, coordinates, and latency counters).

### 3.2 Typography Scale
```
Level               Size / Leading            Weight        Tracking       Class
───────────────────────────────────────────────────────────────────────────────────────────────────
Title 1 (Hero)      36px – 44px / 1.1         Bold (700)    -0.03em        text-3xl sm:text-4xl font-bold tracking-tight
Title 2 (Section)   24px – 28px / 1.2         Bold (700)    -0.02em        text-2xl font-bold tracking-tight
Title 3 (Card)      18px – 20px / 1.3         Semibold (600)-0.015em       text-lg font-semibold tracking-tight
Subheading          15px – 16px / 1.4         Medium (500)  Normal         text-base font-medium text-foreground
Body (Default)      14px / 1.5                Regular (400) Normal         text-sm text-foreground
Small / Muted       12px / 1.4                Normal (400)  +0.01em        text-xs text-muted-foreground
Micro / Badge       10px / 1.2                Bold (700)    +0.05em (Caps) text-[10px] font-mono uppercase font-bold
```

---

## 4. Elevation, Lighting & Tactile Physics

### 4.1 Lighting Vector
All skeuomorphic lighting operates with a simulated **light source at top-center (x: 0, y: -2)**:
- **Top Highlights**: Subtle white inner specular reflection (`inset 0 1px 1px rgba(255, 255, 255, 0.7)`).
- **Bottom Shadows**: Soft contact shadow grounding the element (`0 3px 8px rgba(0, 0, 0, 0.2)`).
- **Beveled Edges**: Dual-tone borders (lighter top border, darker bottom border).

### 4.2 Inset Grooves & Recessed Tracks
Used for text inputs, switch sockets, and fader channels:

```css
/* Recessed groove inner shadow for light surfaces */
.skeuo-groove-inset-light {
  background: #E5E7EB;
  box-shadow:
    inset 0 3px 6px rgba(0, 0, 0, 0.35),
    inset 0 1px 2px rgba(0, 0, 0, 0.25),
    0 1px 1px rgba(255, 255, 255, 0.8);
}

/* Recessed groove inner shadow for dark surfaces */
.skeuo-groove-inset {
  background: #141518;
  box-shadow:
    inset 0 3px 8px rgba(0, 0, 0, 0.65),
    inset 0 1px 3px rgba(0, 0, 0, 0.5),
    0 1px 1px rgba(255, 255, 255, 0.08);
}
```

### 4.3 Tactile Button Caps & Active Press States
When clicked or tapped, buttons physically depress by `1.5px`, compressing the drop shadow:

```css
.skeuo-button-tactile {
  background: linear-gradient(180deg, #FFFFFF 0%, #F3F4F6 60%, #E5E7EB 100%);
  border: 1px solid #D1D5DB;
  border-bottom: 2px solid #9CA3AF;
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  transition: all 0.08s ease-out;
}

.skeuo-button-tactile:active {
  transform: translateY(1.5px);
  border-bottom-width: 1px;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.18),
    inset 0 1.5px 3px rgba(0, 0, 0, 0.15);
}
```

---

## 5. Component Library Specifications

### 5.1 Switch (`Switch.jsx`)
The signature tactile pill toggle switch matching the physical hardware aesthetic:
- **Track Socket**: Recessed pill-shaped groove with dark gradient and deep inner shadow (`.skeuo-groove-inset`).
- **Thumb Cap**: Glossy cyan/teal convex pill (`.skeuo-switch-thumb-cyan`) with dual specular highlights.
- **Tactile Grip Ridges**: Three vertical embossed grip lines (`|||`) centered on the thumb cap for tactile realism.
- **State Indicator LED**: Micro green/cyan glow indicator illuminating when switch is active.
- **Accessibility**: Full keyboard control (Space / Enter), `role="switch"`, and `aria-checked`.

### 5.2 Button (`Button.jsx`)
- **Variants**:
  - `default`: Clean dark primary button with subtle contrast border.
  - `brand`: Electric blue corporate accent.
  - `skeuo`: Cream/light aluminum tactile beveled cap with mechanical active depression.
  - `skeuo-orange`: Vermilion industrial hardware cap (`#FF4D2D`) with white active label.
  - `skeuo-dark`: Charcoal anodized aluminum cap with micro specular rim.
  - `outline`, `ghost`, `destructive`.
- **Sizes**: `xs` (24px), `sm` (32px), `default` (38px), `lg` (44px), `icon` (38px), `icon-sm` (32px).
- **Features**: Built-in loading spinner, left and right icon slots.

### 5.3 Card (`Card.jsx`)
- **Variants**:
  - `default`: Clean card container with 1px border and soft shadow.
  - `skeuo`: Machined chassis panel with beveled perimeter highlights, subtle gradient fill, and grounding drop shadow.
  - `interactive`: Smooth hover elevation scale (`hover:-translate-y-0.5`).
- **Slots**: `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`.

### 5.4 Form Controls (`Input.jsx`, `Textarea.jsx`, `Select.jsx`)
- **Recessed Inset**: Inputs feature subtle top inner shadows mimicking stamped dashboard cutouts (`shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.12)]`).
- **Focus States**: High-contrast, clean 2px focus ring (`focus:ring-2 focus:ring-ring focus:ring-offset-1`).
- **Icon Support**: Integrated left/right icon anchors for search queries, mail prefixes, and visibility toggles.

### 5.5 Hardware Rotary Knob (`SkeuoKnob.jsx`)
- **Structure**: Concentric circular assembly featuring:
  1. Outer beveled dish with radial gradient (`.skeuo-knob-dish-light` / `.skeuo-knob-dish-dark`).
  2. Raised machined cylinder with side grip knurling (`.skeuo-knob-cylinder`).
  3. High-visibility indicator notch / dot showing angular rotation (0° to 270°).
  4. Radial LED or tick mark halo indicating calibration value.

### 5.6 Hardware Fader Slider (`SkeuoFader.jsx`)
- **Structure**:
  1. Recessed metallic track groove with center guideline.
  2. Machined rectangular fader thumb with horizontal finger grip indentation.
  3. Real-time percentage / calibration display with smooth scrubbing.

### 5.7 Badge (`Badge.jsx`)
- **Hardware Stamped Badges**:
  - `variant="skeuo"`: Stamped brushed aluminum plaque with inset border.
  - `variant="skeuo-orange"`: Vibrant hardware tag with subtle drop shadow.
  - `variant="skeuo-dark"`: Dark matte equipment badge.

---

## 6. Interaction Guidelines & Micro-Animations

1. **Restrained Transitions**:
   - Standard transition: `transition-all duration-150 ease-out`.
   - Avoid slow, floaty, or rubber-band animations. Hardware responses are immediate and mechanical.
2. **Hover States**:
   - Subtle brightness shift (`hover:brightness-105`) or micro-scale (`hover:scale-[1.02]`).
3. **Active / Pressed States**:
   - Buttons and switches translate downward by `1.5px` (`active:translate-y-[1.5px]`).
   - Shadows compress inwards to simulate mechanical physical travel.

---

## 7. Accessibility (a11y) Standards

- **Contrast Compliance**: All text tokens achieve minimum 4.5:1 contrast against their respective surface backgrounds (WCAG 2.1 AA).
- **Keyboard Navigation**: Every interactive control (Buttons, Switches, Modals, Tabs, Dropdowns) is fully navigable via `Tab`, `Space`, `Enter`, and `Escape`.
- **Visible Focus Rings**: Clean 2px focus rings (`ring-2 ring-ring ring-offset-2`) displayed on keyboard focus.
- **Screen Reader Support**: All icons accompanied by `aria-hidden="true"`, buttons equipped with `aria-label`, and switches carrying `role="switch" aria-checked={checked}`.

---

## 8. Directory & Component Mapping

```
src/
├── components/
│   ├── ui/
│   │   ├── Button.jsx               # Tactile & standard button variants
│   │   ├── Card.jsx                 # Chassis cards & panels
│   │   ├── Switch.jsx               # Tactile pill toggle with ||| grip ridges
│   │   ├── SkeuoKnob.jsx            # 3D rotary knob controller
│   │   ├── SkeuoFader.jsx           # Horizontal hardware fader slider
│   │   ├── Input.jsx                # Recessed groove input
│   │   ├── Textarea.jsx             # Recessed groove textarea
│   │   ├── Badge.jsx                # Stamped hardware badges
│   │   ├── Avatar.jsx               # User avatar with status indicator
│   │   ├── DropdownMenu.jsx         # Accessible floating menu
│   │   ├── Modal.jsx                # Elevated dialog overlay
│   │   ├── Skeleton.jsx             # Hardware placeholder loaders
│   │   └── index.js                 # Barrel exports
│   └── common/
│       ├── Header.jsx               # In-app top navigation with avatar menu
│       └── Sidebar.jsx              # Navigation rail with tactile active tabs
├── pages/
│   └── DesignSystemPage.jsx         # Interactive Design System Explorer
└── styles/
    └── globals.css                  # CSS variables, Hoy tokens, & skeuo classes
```
