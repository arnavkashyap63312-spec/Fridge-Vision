# Fridge Vision — Agent Instructions

## Frontend Design Rule
For all frontend edits, always follow `@design.md` and reuse existing shared primitives (`Button`, `Card`, `Badge`, `Switch`, `inputClassName`, `selectClassName`) from `@frontend/src/components/ui.tsx`.

- Keep changes consistent with the Botanical Minimal color palette, light/dark CSS tokens, typography hierarchy, hairline borders, soft shadows, spacing, and mobile/PWA safe-area rules defined in `@design.md`.
- Preserve desktop layouts unless explicitly asked to change them.
- Keep work strictly in `frontend/` unless backend changes are requested; never open, print, or commit `.env` or database files.
