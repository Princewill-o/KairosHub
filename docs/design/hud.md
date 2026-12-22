# HUD spec

> **Template**: HUD Design (Claude Code Game Studios method)

**Philosophy.** The world is the screen. The HUD shows who you are, where you are and what is next; everything else waits until it matters or is asked for. Web and phone use the same pieces.

| Element | When | Web | Phone |
|---|---|---|---|
| You: face, money, level bar | Always | Top left | Top left |
| Map and clock | Always | Top right | Top right |
| Menu | Always | Top right | Top right |
| One goal | Until today's goals are done; hidden while driving | Under you | Under you, or beside in landscape |
| Low needs | Only below 35, three at most; pulses below 15 | Beside the goal | Same |
| What's in front of you | Near a door, person or seat | Bottom centre | Above the right thumb |
| Phone, Bible, Map | Always on web, with their keys | Bottom right | Phone button; the rest in the menu |
| Stick, Jump, Push, Sit, View | Touch only; Sit only near seats | – | Thumbs |
| Place name | 3.4 s on arrival | Centre top | Centre top |
| Key hints | First 16 s in a place | Bottom left | – |
| Needs, tasks, level, server | On demand | Panel from the left | Sheet |
| Travel, friends, photo, music, graphics, zoom, view | On demand | Panel from the right | Sheet |

**Budget.** At most seven things on screen while walking on the web. The middle third stays clear.

**Sizes.** Thumb controls 60 px (Apple's minimum for frequent controls is 44 pt), text 12 px or more. Everything respects the notch, the home bar, reduced motion, left-handed mode and the controller.

**Accept when**
- No two controls overlap on 390×844, 844×390 or 1280×720.
- Every on-demand panel closes with Esc, B/○ or a tap outside.
- No need is shown at 35 or above; the lowest comes first.
- The game font loads inside the world, not a system fallback.
