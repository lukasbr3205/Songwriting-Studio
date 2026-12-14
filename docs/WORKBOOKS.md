# Lesson workbooks

Choose **Lessons → Read or print notes** inside any lesson or visit [the first workbook](https://pocket-rehearsal-studio-preview.bracedbison32.chatgpt.site/notes.html?lesson=held) in the private preview. The selector switches lessons. The ten pages are optional reading alongside each timed session.

For the complete set, use Node 24 and Google Chrome. Follow the root README to start a fresh build and local preview. In another terminal at the repository root run the following commands.

```sh
npm install --no-save --package-lock=false playwright-core
node --experimental-strip-types scripts/workbooks.mjs
```

The script opens the local reader in a temporary browser profile. It checks each workbook for ten printable sheets and overflow, then writes individual PDFs and a combined edition under the ignored `workbooks/` directory. Each video link is on page three. The separately typeset, bookmarked edition uses the same source material with different typography and pagination styling.

To revise the notes, edit the ten teaching paragraphs for the relevant lesson ID in `app/src/studio/curriculum/notes.ts`. The reader combines these with the exercise, individual listening test, references, musical examples, charts and reflection prompts in `workbook.ts`. Run the unit and resource checks in the README before regenerating the PDFs. Do not edit a generated PDF as the source of truth.
