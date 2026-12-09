# Repository content hygiene

During the X-platform rebuild, byte-identical large artifacts were identified by their Git blob SHA.

- .agents/aistudio.md is retained as the canonical copy of the 11.16 MB AI Studio agent reference.
- aistudio/gemini-skill.asc and platform/Fasthtml-skill were exact copies of that same Git blob and were removed to avoid storing the same 11.16 MB payload three times.
- Other large files remain untouched until their contents and references are audited. Similar size is not proof of duplication.

No external repository or service was modified. This cleanup changes only files inside auraecosystem/X-platform.
