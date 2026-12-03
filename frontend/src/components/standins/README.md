# Stand-in components

These three files are original, minimal implementations. They are **not** React Bits Pro
code. They stand in for three paid components until a license key is available.

| Stand-in             | React Bits Pro component | Registry item                              |
| -------------------- | ------------------------ | ------------------------------------------ |
| `StaggeredText.jsx`  | Staggered Text           | `@reactbits-starter/staggered-text-tw`     |
| `AsciiStream.jsx`    | ASCII Stream             | `@reactbits-starter/ascii-stream-tw`       |
| `TerminalReplay.jsx` | Terminal Replay          | `@reactbits-starter/terminal-replay-tw`    |

## Swapping in the real ones

1. Create `frontend/.env.local` containing `REACTBITS_LICENSE_KEY=...` (git ignores it).
2. From `frontend/`, run `npx shadcn@latest add @reactbits-starter/staggered-text-tw`
   (and the other two). `components.json` already lists the registries.
3. Point the imports in `Hero.jsx` and `Pipeline.jsx` at the installed files.
4. Check the props. The stand-ins support only a small subset, and the terminal's
   script format may differ.
