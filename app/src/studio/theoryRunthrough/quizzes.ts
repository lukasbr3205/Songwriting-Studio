// 60 Hooktheory-style multiple-choice mastery questions (5 per chapter across all 12 chapters)
// for the Complete Music Theory Runthrough.
// Every token in `audioChords` is validated to parse cleanly with `parseChord` in `app/src/theory/chords.ts`.

export interface TheoryQuizQuestion {
  readonly id: string;
  readonly chapterId: string;
  readonly prompt: string;
  /** Optional space-separated parseable chord symbols so the user can HEAR the harmonic concept before answering. */
  readonly audioChords?: string;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly explanation: string;
}

export const THEORY_QUIZ_QUESTIONS: readonly TheoryQuizQuestion[] = [
  // =========================================================================
  // CHAPTER 1 — Hooktheory I Foundations & Functional Gravity
  // =========================================================================
  {
    id: "ch01-q1",
    chapterId: "ch01-foundations",
    prompt:
      "In the cadence C → F → G7 → C, what internal voice-leading engine gives V7 → I its magnetic sense of home?",
    audioChords: "C F G7 C",
    options: [
      "The tritone between scale degrees 4̂ (F) and 7̂ (B) resolves inward by half-step to 3̂ (E) and 1̂ (C).",
      "The bass leaps up a major third from G to B before dropping to C.",
      "The chordal 5th of G7 (D) stays frozen as a pedal tone across all four chords.",
      "G7 borrows a minor third from C minor to create a dark plagal pull.",
    ],
    correctIndex: 0,
    explanation:
      "V7 packs two simultaneous half-step tendency tones into a tritone: the leading tone 7̂ (B) pulls up by half-step to 1̂ (C), while the chordal 7th 4̂ (F) pulls down by half-step to 3̂ (E). That double half-step collapse is the core engine of tonal gravity.",
  },
  {
    id: "ch01-q2",
    chapterId: "ch01-foundations",
    prompt:
      "Listen to Am → F → C → G. It uses the exact same four chords as C → G → Am → F, yet feels darker and more urgent. Why?",
    audioChords: "Am F C G",
    options: [
      "It modulates to F Lydian on every second bar.",
      "Starting and resting on Am shifts tonal gravity to the relative minor rotation (i – bVI – bIII – bVII).",
      "The G chord becomes a diminished triad when placed at the end of a loop.",
      "C major loses its major third whenever it follows F major.",
    ],
    correctIndex: 1,
    explanation:
      "The four-chord Axis is dual-gravity: placing Am on bar 1 re-centers the ear around A minor (i – bVI – bIII – bVII) instead of C major (I – V – vi – IV). The chords are identical, but their functional meaning flips completely.",
  },
  {
    id: "ch01-q3",
    chapterId: "ch01-foundations",
    prompt:
      "Why does the classic rock retrogression C → G → F → C (I – V – IV – I) sound looser and more anthemic than C → F → G → C?",
    audioChords: "C G F C",
    options: [
      "It substitutes a secondary dominant for the tonic chord.",
      "It eliminates all common tones between adjacent chords.",
      "Moving V → IV sidesteps the formal V → I dominant resolution and softens the return home through a plagal IV → I.",
      "It forces the melody to stay on scale degree 7̂ throughout the entire phrase.",
    ],
    correctIndex: 2,
    explanation:
      "Standard classical gravity flows Tonic → Predominant → Dominant → Tonic (I → IV → V → I). Reversing V → IV relaxes dominant tension before gliding home via IV → I, giving rock and pop anthems an open, repeatable swagger.",
  },
  {
    id: "ch01-q4",
    chapterId: "ch01-foundations",
    prompt:
      "In C → F → G7 → Am, why does landing on vi (Am) instead of I (C) create a poignant 'plot twist' rather than a total crash?",
    audioChords: "C F G7 Am",
    options: [
      "Am contains the exact same tritone as G7.",
      "Am is a borrowed chord from C Phrygian.",
      "Am has no shared notes with C major, creating maximum shock.",
      "Am shares two tonic notes (C and E) with C major, satisfying the tritone's resolution while swapping 5̂ (G) for 6̂ (A).",
    ],
    correctIndex: 3,
    explanation:
      "In a deceptive cadence (V7 → vi), both tendency tones of G7 still resolve properly (B → C and F → E), so the ear gets real harmonic release—but the bass steps up to A instead of C, coloring the arrival bittersweet and extending the phrase.",
  },
  {
    id: "ch01-q5",
    chapterId: "ch01-foundations",
    prompt:
      "In Cmaj7 → Em7 → Fmaj7 → G7, what makes the mediant chord (iii7 / Em7) such a smooth 'chameleon' bridge?",
    audioChords: "Cmaj7 Em7 Fmaj7 G7",
    options: [
      "It shares two tones with Tonic (E, G) and two with Dominant (G, B), easing out of I while setting up a half-step root lift to IV.",
      "It contains a diminished fifth that forces an immediate key change to E minor.",
      "It introduces the flat seventh of the key (Bb) to tonicize Fmaj7.",
      "It removes the third of the scale so the harmony turns modal.",
    ],
    correctIndex: 0,
    explanation:
      "The mediant (iii) straddles Tonic and Dominant function: E and G keep the warmth of C major alive, while B hints at dominant energy before the bass glides up a half-step (E → F) into IVmaj7.",
  },

  // =========================================================================
  // CHAPTER 2 — Chord Inversions, Slash Chords & Bass-Line Counterpoint
  // =========================================================================
  {
    id: "ch02-q1",
    chapterId: "ch02-inversions",
    prompt:
      "Listen to C → G/B → Am → Em/G → F. What is the primary compositional reason to put G in first inversion (V6) here?",
    audioChords: "C G/B Am Em/G F",
    options: [
      "To convert G major into a minor triad.",
      "To turn a jumpy root-position bass into a smooth, stepwise descending scale line (C → B → A → G → F).",
      "To create an abrupt cadence that stops forward momentum.",
      "To eliminate the leading tone B from the chord.",
    ],
    correctIndex: 1,
    explanation:
      "First-inversion chords place the chord's 3rd in the bass. Using G/B and Em/G transforms angular fourth/fifth bass leaps into a lyrical, stepwise descending bass melody that carries the listener effortlessly from I down to IV.",
  },
  {
    id: "ch02-q2",
    chapterId: "ch02-inversions",
    prompt:
      "In the progression F → C/G → G7 → C, how does the second-inversion C/G (I6/4) actually function harmonically?",
    audioChords: "F C/G G7 C",
    options: [
      "As a final tonic arrival that makes G7 redundant.",
      "As a borrowed modal chord from G Dorian.",
      "As a cadential 6/4—a dominant-prolonging double suspension over bass 5̂ (G) that resolves down by step into G7.",
      "As a secondary dominant pointing toward F major.",
    ],
    correctIndex: 2,
    explanation:
      "Even though C/G spells a C triad, placing scale degree 5̂ (G) in the bass on a strong beat turns C and E into unstable upper suspensions (6th and 4th above G) that resolve downward to B and D (5th and 3rd) over the same dominant bass.",
  },
  {
    id: "ch02-q3",
    chapterId: "ch02-inversions",
    prompt:
      "When you invert a dominant seventh chord into third inversion (V4/2, putting the 7th in the bass, like G7/F), where does that bass note want to resolve?",
    audioChords: "C G7/F C/E F",
    options: [
      "Up a fifth to C in root position.",
      "Up a half-step to F# to form a diminished chord.",
      "It stays stationary as an F pedal.",
      "Down by half-step to E, landing smoothly on first-inversion tonic (I6, C/E).",
    ],
    correctIndex: 3,
    explanation:
      "A chordal 7th (F in G7) is a downward-pulling tendency tone. Putting F right in the bass (G7/F) makes its half-step descent to E (C/E) almost irresistible—a classic gospel, classical, and pop voice-leading magnet.",
  },
  {
    id: "ch02-q4",
    chapterId: "ch02-inversions",
    prompt:
      "Listen to Am → Am/G → F#m7b5 → Fmaj7 → E7. What makes this minor line cliché feel so dramatically cohesive?",
    audioChords: "Am Am/G F#m7b5 Fmaj7 E7",
    options: [
      "A stepwise descending bass line (A → G → F# → F → E) moves steadily beneath shared upper-voice tones.",
      "Every chord modulates into a brand-new key signature.",
      "All five chords are built exclusively on stacked fourths.",
      "It avoids the dominant chord E7 completely.",
    ],
    correctIndex: 0,
    explanation:
      "Line clichés anchor upper voices while a single inner or bass voice walks chromatically or diatonically downward (here A → G → F# → F → E), turning a static minor vamp into a cinematic, emotionally escalating arc.",
  },
  {
    id: "ch02-q5",
    chapterId: "ch02-inversions",
    prompt:
      "Why do modern pop, soul, and gospel writers frequently substitute the hybrid slash dominant F/G (IV/5) for a standard G7 before resolving to C?",
    audioChords: "C Am7 Dm7 F/G C",
    options: [
      "F/G adds a harsh tritone between B and F for maximum dissonance.",
      "F/G acts as a warm V9sus4—omitting the sharp leading tone B so the resolution feels plush, suspended, and modern.",
      "F/G is actually a tonic chord in first inversion.",
      "F/G forces the song into F major permanently.",
    ],
    correctIndex: 1,
    explanation:
      "Stacking an F triad (F–A–C) over a G bass yields the 7th (F), 9th (A), and suspended 4th (C) of G—a lush G9sus4 with no leading tone B. It softens dominant gravity into a soulful, radio-ready lift into C.",
  },

  // =========================================================================
  // CHAPTER 3 — Extended, Suspended, Added-Tone & Quartal Harmony
  // =========================================================================
  {
    id: "ch03-q1",
    chapterId: "ch03-extensions",
    prompt:
      "In the jazz cornerstone Dm7 → G7 → Cmaj7, which two chord tones are the 'guide tones' that carry the harmonic DNA and smooth voice leading?",
    audioChords: "Dm7 G7 Cmaj7",
    options: [
      "The root and the 5th of each chord.",
      "The 9th and the 13th of each chord.",
      "The 3rd and the 7th of each chord—where each 7th resolves down by step into the next chord's 3rd.",
      "The octave and the suspended 4th.",
    ],
    correctIndex: 2,
    explanation:
      "The 3rd defines major vs. minor and the 7th defines stability vs. dominant pull. In Dm7 → G7 → Cmaj7, C (7th of Dm7) drops a half-step to B (3rd of G7), while F (3rd of Dm7) holds as the 7th of G7 before dropping to E (3rd of Cmaj7).",
  },
  {
    id: "ch03-q2",
    chapterId: "ch03-extensions",
    prompt:
      "Why is the natural 11th (F) considered an 'avoid note' on a Cmaj7 chord, whereas the #11 (F#) sounds shimmering and stable?",
    audioChords: "Cmaj7 Cmaj9",
    options: [
      "F is not part of the C major scale.",
      "F duplicates the root of Cmaj7 an octave higher.",
      "F# lowers the chord into C minor.",
      "Natural F forms a dissonant minor 9th against the major 3rd (E) and implies a dominant pull, whereas F# clears the clash with a Lydian glow.",
    ],
    correctIndex: 3,
    explanation:
      "A natural 11th sits one semitone (a harsh minor 9th) above the major 3rd and forms a tritone with the major 7th (B), muddying tonic stability. Raising it to #11 (F#) removes the minor-9th rub and opens up luminous Lydian color.",
  },
  {
    id: "ch03-q3",
    chapterId: "ch03-extensions",
    prompt:
      "Listen to Csus4 → C → Cadd9. What is the structural difference between Csus4 and Cadd9?",
    audioChords: "Csus4 C Cadd9",
    options: [
      "Csus4 replaces the 3rd with the 4th to create tension that wants to resolve, while Cadd9 keeps the 3rd intact and adds a 9th for color.",
      "Csus4 includes a minor 7th, while Cadd9 includes a major 7th.",
      "Csus4 is a minor chord, while Cadd9 is a diminished chord.",
      "Both chords omit the 3rd and rely purely on stacked fifths.",
    ],
    correctIndex: 0,
    explanation:
      "Suspended chords (sus2, sus4) omit the 3rd, creating genderless harmonic suspension that leans toward resolution. Added-tone chords (add9) preserve the triad's 3rd, keeping clear major/minor identity while adding open shimmer.",
  },
  {
    id: "ch03-q4",
    chapterId: "ch03-extensions",
    prompt:
      "When comping Dm9 → G9 → Cmaj9 on piano or guitar, what three notes make up a clean 'shell voicing' that keeps the mix uncluttered?",
    audioChords: "Dm9 G9 Cmaj9",
    options: [
      "Root, 5th, and octave.",
      "Root, 3rd, and 7th (omitting the 5th so upper extensions and melody have room to breathe).",
      "3rd, 5th, and 11th.",
      "Root, 2nd, and 6th.",
    ],
    correctIndex: 1,
    explanation:
      "The 5th is acoustically reinforced by the root's overtone series and adds little harmonic color on standard 7th/9th chords. Stripping down to Root–3rd–7th delivers full harmonic clarity with zero mud.",
  },
  {
    id: "ch03-q5",
    chapterId: "ch03-extensions",
    prompt:
      "Why do quartal voicings (chords built in stacked fourths rather than thirds) sound so open, modern, and floating in modal jazz and film music?",
    audioChords: "Dm7 Em7 Fmaj7 Em7",
    options: [
      "They always contain two overlapping tritones.",
      "They force every progression into a strict V7 → I cadence.",
      "Stacking fourths obscures traditional root–3rd–5th tonal pointers, letting chords glide horizontally across a mode without strong functional pull.",
      "They can only be played in minor keys.",
    ],
    correctIndex: 2,
    explanation:
      "Tertian chords (stacked 3rds) broadcast strong functional gravity. Quartal stacks (like D–G–C–F–A) blur which note is the 'root', giving modal vamps (think Bill Evans on *So What*) an airy, weightless shimmer.",
  },

  // =========================================================================
  // CHAPTER 4 — Secondary Dominants, Tonicization & Dominant Chains
  // =========================================================================
  {
    id: "ch04-q1",
    chapterId: "ch04-secondary-dominants",
    prompt:
      "Listen to C → E7 → Am → F. In the key of C major, what is E7 doing and which chromatic note powers its bittersweet pull?",
    audioChords: "C E7 Am F",
    options: [
      "It is V/V, using F# to pull into G.",
      "It is a borrowed iv chord from C minor.",
      "It is a tritone substitution for C major.",
      "It is V7/vi, introducing G# as a temporary leading tone that pulls upward by half-step into A.",
    ],
    correctIndex: 3,
    explanation:
      "E7 (III7) is the dominant of A minor (V7/vi). Raising G to G# creates a fresh half-step leading tone into A, giving the progression that classic aching, Beatles-to-Radiohead surge into vi.",
  },
  {
    id: "ch04-q2",
    chapterId: "ch04-secondary-dominants",
    prompt:
      "In C → C7 → F → Fm → C, adding one single note transforms the stable tonic C into a secondary dominant (V7/IV) launching straight into F. Which note?",
    audioChords: "C C7 F Fm C",
    options: [
      "Bb (b7̂), which turns C into C7 and pulls downward by half-step to A, the 3rd of F.",
      "B♮ (7̂), which turns C into Cmaj7 and pulls up to C.",
      "F# (#4̂), which creates a Lydian cadence.",
      "Eb (b3̂), which turns C into C minor.",
    ],
    correctIndex: 0,
    explanation:
      "Lowering the scale's 7th from B to Bb converts tonic I (C) into V7/IV (C7). Suddenly E and Bb form a tritone that collapses directly onto F and A—making the arrival on IV feel warm, gospel-tinged, and inevitable.",
  },
  {
    id: "ch04-q3",
    chapterId: "ch04-secondary-dominants",
    prompt:
      "In C → D7 → G7 → C, how does D7 (V7/V) elevate the energy heading into the cadence?",
    audioChords: "C D7 G7 C",
    options: [
      "It lowers the 6th scale degree to create a minor plagal cadence.",
      "It replaces diatonic Dm with a major dominant containing F#, temporarily tonicizing V (G7) with a bright upward surge.",
      "It resolves deceptively to Em7.",
      "It acts as a static tonic pedal point.",
    ],
    correctIndex: 1,
    explanation:
      "Turning ii (Dm) into II7 (D7 = V7/V) raises F to F#, giving G7 its own leading tone. Because #4̂ brightens the harmonic palette, V/V feels like a triumphant lift before the final V7 → I landing.",
  },
  {
    id: "ch04-q4",
    chapterId: "ch04-secondary-dominants",
    prompt:
      "Listen to C → Bm7b5 → E7 → Am. Why does inserting Bm7b5 before E7 make the move to Am sound richer and more sophisticated than C → E7 → Am alone?",
    audioChords: "C Bm7b5 E7 Am",
    options: [
      "Bm7b5 is the tonic chord of C major in third inversion.",
      "Bm7b5 removes the need for E7 to resolve.",
      "Bm7b5 → E7 forms a secondary iiø7–V7 pair borrowed from A minor, smoothly preparing the dominant before resolving to vi.",
      "Bm7b5 modulates the song permanently into B major.",
    ],
    correctIndex: 2,
    explanation:
      "Interpolating a secondary predominant (iiø7/vi = Bm7b5) before V7/vi (E7) turns a sudden chromatic leap into a full mini-cadence inside A minor—one of the signature moves of jazz standards, R&B, and J-Pop.",
  },
  {
    id: "ch04-q5",
    chapterId: "ch04-secondary-dominants",
    prompt:
      "In the extended dominant chain E7 → A7 → D7 → G7 → C, what voice-leading trick keeps the chain gliding forward without ever stalling?",
    audioChords: "E7 A7 D7 G7 C",
    options: [
      "Every chord shares the exact same root note.",
      "All four dominant chords resolve upward by half-step.",
      "The chain omits all thirds and sevenths.",
      "Each dominant's major 3rd drops by a single half-step to become the minor 7th of the next dominant (G# → G → F# → F → E).",
    ],
    correctIndex: 3,
    explanation:
      "In a descending-fifths dominant chain, two interlocking chromatic guide-tone lines cascade downward: G# → G → F# → F → E alongside D → C# → C → B → C. That seamless chromatic inner motion creates unstoppable forward spin.",
  },

  // =========================================================================
  // CHAPTER 5 — Secondary Leading-Tone & Diminished Seventh Harmony
  // =========================================================================
  {
    id: "ch05-q1",
    chapterId: "ch05-diminished",
    prompt:
      "Why are there only THREE unique diminished seventh pitch-class sets across all 12 musical keys?",
    audioChords: "C#dim7 Edim7 Gdim7 Bbdim7",
    options: [
      "Stacking minor thirds (3 semitones each) divides the 12-semitone octave symmetrically into 4, so inverting every 3 semitones yields the exact same 4 notes.",
      "Diminished seventh chords only exist on white keys.",
      "Every diminished seventh chord shares 3 notes with C major.",
      "A diminished seventh chord only contains 3 distinct pitches.",
    ],
    correctIndex: 0,
    explanation:
      "Because 3 + 3 + 3 + 3 = 12, C#dim7, Edim7, Gdim7, and Bbdim7 all contain the exact same four pitch classes (C#/Db, E, G, Bb). That symmetry means just three diminished families cover all 12 roots!",
  },
  {
    id: "ch05-q2",
    chapterId: "ch05-diminished",
    prompt:
      "Listen to C → C#dim7 → Dm7 → G7. How does the ascending passing chord C#dim7 (#i°7) function harmonically?",
    audioChords: "C C#dim7 Dm7 G7",
    options: [
      "As a common-tone embellishment of C major.",
      "As a secondary leading-tone chord (vii°7/ii)—functionally a rootless A7b9—driving chromatic bass C → C# → D into Dm7.",
      "As a borrowed chord from C Mixolydian.",
      "As a deceptive cadence avoiding Dm7.",
    ],
    correctIndex: 1,
    explanation:
      "C#dim7 (C#–E–G–Bb) is the exact upper structure of A7b9 (V7b9/ii). Its C# acts as a leading tone up to D while Bb drops to A, connecting I to ii7 with silky chromatic bass tension.",
  },
  {
    id: "ch05-q3",
    chapterId: "ch05-diminished",
    prompt:
      "In Cmaj7 → Em7 → Ebdim7 → Dm7 → G7, what makes the descending passing chord Ebdim7 (biii°7) work so smoothly even though Eb is NOT a leading tone to D?",
    audioChords: "Cmaj7 Em7 Ebdim7 Dm7 G7",
    options: [
      "Ebdim7 is a standard V7/V in C major.",
      "Ebdim7 resolves upward by a major third to G7.",
      "Its bass steps chromatically downward (E → Eb → D) while holding common tones (C and A) that melt cleanly into Dm7.",
      "It forces a permanent modulation to Eb minor.",
    ],
    correctIndex: 2,
    explanation:
      "Descending passing diminished chords (like biii°7 between iii7 and ii7) don't rely on upward leading-tone pull; instead, they weave a slick chromatic bass line (E → Eb → D) anchored by shared upper-voice common tones.",
  },
  {
    id: "ch05-q4",
    chapterId: "ch05-diminished",
    prompt:
      "Listen to C → Cdim7 → C. What defines this Common-Tone Diminished Seventh (CT°7) compared to a secondary leading-tone diminished chord?",
    audioChords: "C Cdim7 C",
    options: [
      "It modulates the song up a minor third.",
      "It replaces the dominant chord at the end of a cadence.",
      "It omits the root C completely to create a rootless dominant.",
      "It shares the tonic root (C) while its upper voices step chromatically away and back as decorative neighbor tones, embellishing I without dominant pull.",
    ],
    correctIndex: 3,
    explanation:
      "In C → Cdim7 → C, the note C stays anchored while E dips to Eb and G rises/shifts via Gb/A (F#/A) before resolving right back to E and G—giving classic ballads, Disney scores, and jazz intros a lush, sighing bloom.",
  },
  {
    id: "ch05-q5",
    chapterId: "ch05-diminished",
    prompt:
      "In the '4-Way Diminished Portal,' what happens if you take any single dim7 chord (like Bdim7) and lower ANY ONE of its four notes by a single half-step?",
    audioChords: "Bdim7 C Bdim7 Eb Bdim7 F# Bdim7 A",
    options: [
      "It instantly transforms into a dominant 7th chord, opening four distinct key portals spaced a minor third apart.",
      "It turns into a major triad in root position.",
      "It becomes an augmented triad with no clear resolution.",
      "It always produces G7 regardless of which note you lower.",
    ],
    correctIndex: 0,
    explanation:
      "Drop B → Bb and Bdim7 becomes Bb7 (resolving to Eb); drop D → Db for Db7 (to Gb/F#); drop F → E for E7 (to A); drop Ab → G for G7 (to C). One dim7 chord is a 4-way harmonic wormhole.",
  },

  // =========================================================================
  // CHAPTER 6 — Modal Mixture, Borrowed Chords & Chromatic Mediants
  // =========================================================================
  {
    id: "ch06-q1",
    chapterId: "ch06-modal-mixture",
    prompt:
      "Listen to C → F → Fm → C. What exact chromatic voice-leading line creates the unmistakable bittersweet ache of the minor plagal cadence (IV → iv → I)?",
    audioChords: "C F Fm C",
    options: [
      "The ascending line F → F# → G.",
      "The chromatic sigh 6̂ → b6̂ → 5̂ (A → Ab → G), borrowed from the parallel minor (C Aeolian).",
      "The bass leaping from F to B♮.",
      "Raising 3̂ (E) up to F across the Fm chord.",
    ],
    correctIndex: 1,
    explanation:
      "Borrowing iv (Fm) from parallel C minor introduces b6̂ (Ab), creating a heart-tugging chromatic descent A → Ab → G while the tonic C holds steady above. It's one of the most beloved moves in pop, film, and rock.",
  },
  {
    id: "ch06-q2",
    chapterId: "ch06-modal-mixture",
    prompt:
      "Listen to Cmaj7 → Fm7 → Bb7 → Cmaj7. This is the 'Backdoor Progression' (iv7 → bVII7 → I). Why does bVII7 resolve to I so warmly without using V7?",
    audioChords: "Cmaj7 Fm7 Bb7 Cmaj7",
    options: [
      "Bb7 contains the leading tone B♮ resolving to C.",
      "Bb7 is a diatonic chord native to C major.",
      "Its borrowed minor-side tones (Bb and Ab) resolve by smooth step (Bb → C, Ab → G) while keeping D/F motion soft, delivering a soulful, unforced arrival.",
      "It shifts the key center permanently to Bb major.",
    ],
    correctIndex: 2,
    explanation:
      "Instead of V7's sharp leading-tone tritone, the Backdoor bVII7 approaches tonic from a whole step below (Bb → C) while carrying the minor-plagal Ab → G sigh—giving jazz, soul, and indie pop a velvety, nostalgic landing.",
  },
  {
    id: "ch06-q3",
    chapterId: "ch06-modal-mixture",
    prompt:
      "Listen to C → Ab → Bb → C. Known as the 'Mario' or Aeolian Cadence (bVI → bVII → I), why does it feel so triumphant and heroic?",
    audioChords: "C Ab Bb C",
    options: [
      "It uses three diminished chords in a row.",
      "It descends chromatically from C down to Ab.",
      "It hides the tonic chord until the next verse.",
      "Two dark, major-quality chords borrowed from parallel minor (bVI and bVII) march upward by whole steps and burst onto a bright major tonic.",
    ],
    correctIndex: 3,
    explanation:
      "Borrowing bVI (Ab) and bVII (Bb) from C minor builds dramatic shadow, then marching up by whole steps (Ab → Bb → C) and landing on bright major I (instead of minor i) delivers an instant heroic fanfare.",
  },
  {
    id: "ch06-q4",
    chapterId: "ch06-modal-mixture",
    prompt:
      "In C → D → F → C (I → II → IV → I), the major II chord (D) moves to IV instead of V. What modal color does it borrow, and why does it glide so smoothly into F?",
    audioChords: "C D F C",
    options: [
      "It borrows #4̂ (F#) from C Lydian for radiant brightness, then melts chromatically downward (F# → F♮) into IV.",
      "It borrows b2̂ (Db) from C Phrygian.",
      "It functions as a standard V/V cadencing on G.",
      "It is a tritone substitution for C major.",
    ],
    correctIndex: 0,
    explanation:
      "When major II skips V and drops straight to IV, it acts as a Lydian color chord rather than a secondary dominant. The inner voice F# → F♮ → E creates a soaring, Beatles-esque chromatic descent.",
  },
  {
    id: "ch06-q5",
    chapterId: "ch06-modal-mixture",
    prompt:
      "Listen to C → Eb → Ab → C. What defines a 'chromatic mediant' relationship like C → Eb or C → Ab in film scores?",
    audioChords: "C Eb Ab C",
    options: [
      "Two chords a half-step apart with no shared notes.",
      "Two chords of the same quality (e.g., both major) whose roots lie a major or minor third apart, linked by one common tone and a vivid chromatic shift.",
      "A diatonic move between I and V.",
      "A minor triad resolving to its own relative major.",
    ],
    correctIndex: 1,
    explanation:
      "C major (C–E–G) and Eb major (Eb–G–Bb) share one anchor note (G) while E drops to Eb and C shifts to Bb. That blend of one stable anchor plus sudden chromatic color is the secret sauce of epic cinema.",
  },

  // =========================================================================
  // CHAPTER 7 — Modes, Melodic/Harmonic Minor & Exotic Scales
  // =========================================================================
  {
    id: "ch07-q1",
    chapterId: "ch07-modes-scales",
    prompt:
      "Ordered strictly from BRIGHTEST to DARKEST (lowering one scale degree per step), which sequence of the 7 diatonic modes is correct?",
    options: [
      "Ionian → Lydian → Mixolydian → Dorian → Aeolian → Phrygian → Locrian",
      "Lydian → Mixolydian → Ionian → Aeolian → Dorian → Phrygian → Locrian",
      "Lydian → Ionian → Mixolydian → Dorian → Aeolian → Phrygian → Locrian",
      "Lydian → Ionian → Dorian → Mixolydian → Phrygian → Aeolian → Locrian",
    ],
    correctIndex: 2,
    explanation:
      "Starting from Lydian (#4̂), each step darkens one note in circle-of-fifths order: Lydian → Ionian (♮4) → Mixolydian (b7) → Dorian (b3) → Aeolian (b6) → Phrygian (b2) → Locrian (b5).",
  },
  {
    id: "ch07-q2",
    chapterId: "ch07-modes-scales",
    prompt:
      "Listen to the soulful vamp Dm7 → G7 → Dm7 → G7. Which single characteristic note separates D Dorian from D Natural Minor and creates that major IV7 lift?",
    audioChords: "Dm7 G7 Dm7 G7",
    options: [
      "The lowered b2̂ (Eb).",
      "The raised #4̂ (G#).",
      "The major 7̂ (C#).",
      "The natural raised 6̂ (B♮), which turns minor iv (Gm) into bright major IV / IV7 (G7).",
    ],
    correctIndex: 3,
    explanation:
      "Dorian is Natural Minor with a natural 6̂ (B♮ in D Dorian). That single raised 6th transforms the dark iv chord into a funky, hopeful IV or IV7—heard everywhere from Santana to Daft Punk.",
  },
  {
    id: "ch07-q3",
    chapterId: "ch07-modes-scales",
    prompt:
      "Listen to Cmaj7 → D/C → Cmaj7. Why is placing a major II triad over a tonic pedal (II/1) the cleanest way to lock in a Lydian sound?",
    audioChords: "Cmaj7 D/C Cmaj7",
    options: [
      "The pedal C anchors tonic gravity while the upper D triad spotlights the signature #4̂ (F#) without letting the ear slip into G major.",
      "It turns Cmaj7 into a dominant seventh chord.",
      "It introduces the flat 7th (Bb) to darken the mode.",
      "It forces a modulation to D minor.",
    ],
    correctIndex: 0,
    explanation:
      "Lydian is fragile: if you play C → D → G, the ear instantly hears G major (IV – V – I). Holding C in the bass under D (D/C) pins down C as home while bathing the harmony in shimmering #4̂ wonder.",
  },
  {
    id: "ch07-q4",
    chapterId: "ch07-modes-scales",
    prompt:
      "Listen to E → F → G → F → E. What interval gives Phrygian and Phrygian Dominant their unmistakable Spanish, flamenco, and metallic tension?",
    audioChords: "E F G F E",
    options: [
      "The raised #4̂ resolving up to 5̂.",
      "The tense half-step b2̂ → 1̂ (F → E), with Phrygian Dominant adding a major 3̂ (G#) that creates an exotic augmented second between b2̂ and 3̂.",
      "A major 7th resolving down to a minor 6th.",
      "A tritone between scale degrees 1̂ and 5̂.",
    ],
    correctIndex: 1,
    explanation:
      "The signature of Phrygian is the brooding b2̂ sitting a single semitone above tonic (F → E). Phrygian Dominant (5th mode of Harmonic Minor) keeps that b2̂ while making the tonic chord major (E), creating the iconic F–G# augmented second.",
  },
  {
    id: "ch07-q5",
    chapterId: "ch07-modes-scales",
    prompt:
      "Why do jazz improvisers and arrangers prize the 7th mode of Melodic Minor (the Altered / Super Locrian scale) over a resolving dominant chord like G7 → Cm?",
    audioChords: "Dm7b5 Gaug Cm9",
    options: [
      "It avoids all chromatic tensions and sticks to pure pentatonic notes.",
      "It turns the dominant chord into a stable major 7th chord.",
      "It contains the essential dominant guide tones (3̂ and b7̂) alongside EVERY altered tension (b9, #9, #11/b5, b13/#5) for maximum half-step resolution.",
      "It omits the major 3rd of the dominant chord.",
    ],
    correctIndex: 2,
    explanation:
      "G Altered (Ab melodic minor from G: G–Ab–Bb–B–Db–Eb–F) pairs G's tritone guide tones (B and F) with b9 (Ab), #9 (Bb/A#), b5/#11 (Db), and #5/b13 (Eb)—every single upper tension sits a half-step away from a target tone in C.",
  },

  // =========================================================================
  // CHAPTER 8 — Modulation, Key Changes & Pivot Mechanics
  // =========================================================================
  {
    id: "ch08-q1",
    chapterId: "ch08-modulation",
    prompt:
      "What separates a brief 'tonicization' (like a passing secondary dominant) from a TRUE 'modulation'?",
    audioChords: "C F Am D7 G",
    options: [
      "A modulation can only happen between major keys.",
      "A modulation never uses a dominant seventh chord.",
      "Tonicization always lasts at least 16 bars.",
      "A true modulation confirms the new key with a cadence (such as ii–V–I or IV–V–I) and remains settled in the new tonal center.",
    ],
    correctIndex: 3,
    explanation:
      "Tonicization briefly spotlights another chord (like D7 → G inside C major) before snapping back home. True modulation establishes a new gravitational center with a confirming cadence and stays there.",
  },
  {
    id: "ch08-q2",
    chapterId: "ch08-modulation",
    prompt:
      "Listen to C → F → Am → D7 → G. When modulating from C major to G major, how does Am serve as the 'diatonic pivot chord'?",
    audioChords: "C F Am D7 G",
    options: [
      "Am belongs to both keys—it enters as vi in C major and quietly pivots to become ii in G major, setting up D7 → G.",
      "Am is chromatic in both C major and G major.",
      "Am acts as V/V in C major and IV in G major.",
      "Am forces an abrupt direct key change with zero shared notes.",
    ],
    correctIndex: 0,
    explanation:
      "Diatonic pivot chords act like harmonic double agents. Because Am is diatonic in both C (vi) and G (ii), the listener crosses the key boundary without feeling any jolt until D7 confirms G as the new home.",
  },
  {
    id: "ch08-q3",
    chapterId: "ch08-modulation",
    prompt:
      "Listen to C → F → G → C → Db → Gb → Ab → Db. Why is the 'Direct' (Truck Driver) modulation up a half-step so effective for a final pop chorus?",
    audioChords: "C F G C Db Gb Ab Db",
    options: [
      "It relies on three shared pivot chords to hide the key change.",
      "Skipping pivot preparation delivers an instant jolt of vocal brightness and adrenaline on the chorus downbeat.",
      "It lowers the vocal range so the singer can rest.",
      "It resolves every note by descending fifths.",
    ],
    correctIndex: 1,
    explanation:
      "A direct modulation doesn't try to be subtle—that's the point! Lifting the entire chorus up a half-step (or whole-step) raises the singer's tessitura and overtone brilliance, giving the final hook an undeniable emotional surge.",
  },
  {
    id: "ch08-q4",
    chapterId: "ch08-modulation",
    prompt:
      "Listen to C → Eb → Ab → Bb → Eb. How does a 'common-tone modulation' effortlessly bridge two distant keys like C major and Eb major?",
    audioChords: "C Eb Ab Bb Eb",
    options: [
      "By playing a full circle-of-fifths sequence through 6 keys.",
      "By dropping all instruments to silence for 4 bars.",
      "By sustaining a single shared pitch (G: 5̂ of C reinterpreted as 3̂ of Eb) as an acoustic thread gluing the old key to the new one.",
      "By converting C major into C diminished.",
    ],
    correctIndex: 2,
    explanation:
      "When two keys share few diatonic chords, a single exposed common tone—like holding G in the melody as the harmony shifts from C to Eb—gives the ear an unmistakable anchor across the chromatic leap.",
  },
  {
    id: "ch08-q5",
    chapterId: "ch08-modulation",
    prompt:
      "Listen to Cmaj7 → Eb7 → Abmaj7 → B7 → Emaj7 → G7 → Cmaj7. What symmetrical geometry drives Coltrane Changes (as in 'Giant Steps')?",
    audioChords: "Cmaj7 Eb7 Abmaj7 B7 Emaj7 G7 Cmaj7",
    options: [
      "Modulating upward by whole steps through the whole-tone scale.",
      "Alternating exclusively between relative major and minor keys.",
      "Cycling through all 12 keys in chromatically descending half-steps.",
      "Dividing the octave into three equal tonal centers a major third apart (C, Ab, E), each targeted by its own V7.",
    ],
    correctIndex: 3,
    explanation:
      "John Coltrane partitioned the 12-semitone octave into three symmetric major-third poles (4 + 4 + 4 = 12: C, Ab, E). Approaching each pole via its own V7 creates exhilarating, rapid-fire harmonic kaleidoscope motion.",
  },

  // =========================================================================
  // CHAPTER 9 — Jazz Reharmonization, Substitutions & Chromatic Systems
  // =========================================================================
  {
    id: "ch09-q1",
    chapterId: "ch09-jazz-chromatic",
    prompt:
      "Listen to Dm7 → Db7 → Cmaj7. Why can Db7 (bII7) cleanly substitute for G7 (V7) in a jazz ii–V–I?",
    audioChords: "Dm7 Db7 Cmaj7",
    options: [
      "Db7 and G7 share the exact same tritone guide tones (B/Cb and F, swapped as 3rd and 7th), while transforming the bass into a silky chromatic walkdown (D → Db → C).",
      "Db7 contains the exact same root and 5th as G7.",
      "Db7 is diatonic to C major.",
      "Db7 removes the tritone entirely so the cadence turns plagal.",
    ],
    correctIndex: 0,
    explanation:
      "In G7, the tritone is B (3rd) and F (7th). In Db7 (a tritone away), the tritone is F (3rd) and Cb/B (7th)—the exact same two magnetic notes! You keep 100% of the dominant pull while upgrading the bass to chromatic steps.",
  },
  {
    id: "ch09-q2",
    chapterId: "ch09-jazz-chromatic",
    prompt:
      "Listen to Dm7 → Gaug → Cmaj9. Why do altered dominant tensions like #5 (D#/Eb) and b9 (Ab) supercharge a V7 → I resolution?",
    audioChords: "Dm7 Gaug Cmaj9",
    options: [
      "They make the dominant chord sound identical to the tonic.",
      "They surround the target tonic's chord tones (3̂, 5̂, and 9̂) with extra half-step magnetic pulls that resolve inward or outward on arrival.",
      "They prevent the chord from resolving to C major.",
      "They eliminate the need for a 3rd in the dominant chord.",
    ],
    correctIndex: 1,
    explanation:
      "Altered tensions act like extra leading tones: b9 (Ab) pulls down a half-step to 5̂ (G), while #5 (D#/Eb) pulls up to 3̂ (E) or down to 9̂ (D). More half-step friction means a sweeter, richer release.",
  },
  {
    id: "ch09-q3",
    chapterId: "ch09-jazz-chromatic",
    prompt:
      "Listen to Ab7 → G7 → C. How does the classical German Augmented Sixth (Ger+6) relate to jazz's tritone substitution?",
    audioChords: "Ab7 G7 C",
    options: [
      "It has no notes in common with any dominant 7th chord.",
      "It resolves directly from bII7 to I without touching V.",
      "It shares the exact same pitch classes as a bVI7 chord (Ab7), acting as a chromatic predominant whose augmented sixth (Ab–F#) expands outward by half-steps to V (G).",
      "It is simply a minor triad in first inversion.",
    ],
    correctIndex: 2,
    explanation:
      "Enharmonically, Ger+6 in C (Ab–C–Eb–F#) sounds identical to Ab7 (Ab–C–Eb–Gb)—essentially the tritone sub of V/V (D7)! Instead of resolving to Db, classical voice leading expands Ab → G and F# → G right onto the dominant.",
  },
  {
    id: "ch09-q4",
    chapterId: "ch09-jazz-chromatic",
    prompt:
      "Listen to C6 → Bdim7 → C6/E → Ddim7. What two chord families alternate on every step of Barry Harris's Major 6th-Diminished scale?",
    audioChords: "C6 Bdim7 C6/E Ddim7",
    options: [
      "Major 7th chords and augmented triads.",
      "Minor 7th chords and sus4 chords.",
      "Power chords and quartal stacks.",
      "Inversions of the tonic I6 chord alternating with vii°7 diminished passing chords (powered by adding b6̂ to the major scale).",
    ],
    correctIndex: 3,
    explanation:
      "Adding b6̂ (Ab) to C major creates an 8-note symmetrical scale where odd degrees spell C6 (C–E–G–A) and even degrees spell Bdim7 (B–D–F–Ab). Moving any voicing up the scale creates effortless, lush gospel and jazz harmony.",
  },
  {
    id: "ch09-q5",
    chapterId: "ch09-jazz-chromatic",
    prompt:
      "In Neo-Riemannian theory (P, L, R transforms), what does the 'L' (Leittonwechsel / Leading-Tone Exchange) transform do to a C major triad (C–E–G)?",
    audioChords: "C Em G Bm",
    options: [
      "Moves the root C down by half-step to B while holding E and G as common tones, producing Em with minimal single-voice motion.",
      "Lowers the 3rd E to Eb to produce C minor (that's the P transform).",
      "Raises the 5th G to A to produce A minor (that's the R transform).",
      "Transposes all three notes up a tritone to F# major.",
    ],
    correctIndex: 0,
    explanation:
      "P (Parallel) changes C → Cm; R (Relative) changes C → Am; L (Leittonwechsel) moves a major triad's root down by half-step (C → B) to yield Em—preserving two common tones while unlocking dreamy, non-functional film shifts.",
  },

  // =========================================================================
  // CHAPTER 10 — Advanced Melody, Non-Chord Tones & Counterpoint
  // =========================================================================
  {
    id: "ch10-q1",
    chapterId: "ch10-melody-counterpoint",
    prompt:
      "Why does an 'appoggiatura' (a non-chord tone approached by leap on a strong beat, then resolved by step) deliver so much more emotional punch than an unaccented passing tone?",
    audioChords: "Cmaj7 Dm7 G7 Cmaj7",
    options: [
      "It avoids resolving to a chord tone altogether.",
      "Placing a dissonant note right on the accented beat—especially after a leap—spotlights the tension before the stepwise exhale.",
      "It always stays inside the chord triad.",
      "It only occurs on weak sixteenth-note subdivisions.",
    ],
    correctIndex: 1,
    explanation:
      "Strong beats amplify harmonic friction. Leaping directly onto an accented non-chord tone (like singing A over Cmaj7 or F over C before stepping down to E) creates an instant heart-tugging 'leaning' sigh—the hallmark of unforgettable vocal hooks.",
  },
  {
    id: "ch10-q2",
    chapterId: "ch10-melody-counterpoint",
    prompt:
      "According to melodic 'Gap-Fill' psychology, what naturally makes a melody feel balanced and memorable right after a dramatic upward leap (such as a 6th or octave)?",
    audioChords: "C Am F G",
    options: [
      "Immediately leaping another octave in the same upward direction.",
      "Staying on the peak note without moving for four full bars.",
      "Stepping back down in the opposite direction to gradually 'fill in' the intervallic space left by the leap.",
      "Dropping abruptly into spoken-word rhythm.",
    ],
    correctIndex: 2,
    explanation:
      "Big upward leaps create exhilarating melodic energy (think 'Somewhere Over the Rainbow'). Following that leap with stepwise descent in the opposite direction satisfies the ear's gravity and makes the hook effortless to sing.",
  },
  {
    id: "ch10-q3",
    chapterId: "ch10-melody-counterpoint",
    prompt:
      "When shaping a chorus melody's contour, why do veteran songwriters reserve the single highest pitch (the 'focal point') for just ONE climactic moment?",
    audioChords: "F G Em Am",
    options: [
      "Because singers cannot hit the same note twice in a song.",
      "Because the highest note must always be a non-chord tone.",
      "Because hitting the peak note on bar 1 is illegal in functional harmony.",
      "Repeating the highest note too often flattens its impact; saving one clear apex gives the phrase an unmistakable emotional summit.",
    ],
    correctIndex: 3,
    explanation:
      "Contour is about contrast. When a melody climbs toward a single highest note (often aligned with the lyric's title or key emotional word), the listener perceives a real narrative arc rather than a flat ceiling.",
  },
  {
    id: "ch10-q4",
    chapterId: "ch10-melody-counterpoint",
    prompt:
      "Listen to Dm7 → G7 → Cmaj7 → A7. How can a producer write a lush string or synth countermelody that never fights the lead vocal?",
    audioChords: "Dm7 G7 Cmaj7 A7",
    options: [
      "Trace the chords' guide tones (3rds and 7ths) in smooth stepwise or common-tone motion, leaving rhythmic space whenever the lead vocal is busy.",
      "Double the lead vocal in exact unison at the same volume.",
      "Jump randomly between chord roots on every sixteenth note.",
      "Play rapid chromatic clusters during every vocal syllable.",
    ],
    correctIndex: 0,
    explanation:
      "Guide-tone countermelodies (e.g., F → F → E → E or C → B → B → C#) naturally outline the harmonic changes with silky voice leading. Pairing smooth motion with complementary rhythm ('call and response') keeps the vocal crystal clear.",
  },
  {
    id: "ch10-q5",
    chapterId: "ch10-melody-counterpoint",
    prompt:
      "Listen to C → G/B → Am → F/A → G. In outer-voice counterpoint, why is 'contrary motion' (melody rising while bass descends, or vice versa) considered the gold standard?",
    audioChords: "C G/B Am F/A G",
    options: [
      "It forces the melody and bass to play the exact same notes.",
      "Moving in opposite directions maximizes independence between the two outer voices, making even simple triads sound wide, regal, and purposeful.",
      "It eliminates the need for any chord changes.",
      "It guarantees parallel fifths on every beat.",
    ],
    correctIndex: 1,
    explanation:
      "When the bass walks down (C → B → A → G) while the melody climbs upward, the sonic frame physically expands—giving the listener a visceral sense of lift and polyphonic polish without adding complex chords.",
  },

  // =========================================================================
  // CHAPTER 11 — Rhythm, Harmonic Rhythm, Odd Meters & Polyrhythm
  // =========================================================================
  {
    id: "ch11-q1",
    chapterId: "ch11-rhythm-meter",
    prompt:
      "What happens to a song's perceived momentum when the 'harmonic rhythm' accelerates from 1 chord per bar in the verse to 2 chords per bar in the pre-chorus?",
    audioChords: "C G Am F",
    options: [
      "The tempo BPM automatically doubles.",
      "The groove feels slower and more ambient.",
      "Faster chord turnover compresses harmonic tension, creating an urgent sense of lift that propels the listener into the chorus downbeat.",
      "The song modulates into a compound meter.",
    ],
    correctIndex: 2,
    explanation:
      "Harmonic rhythm is the speed at which chords change—independent of BPM. Accelerating from whole-note to half-note chord changes tightens the spring right before a chorus explodes back into wider, confident bars.",
  },
  {
    id: "ch11-q2",
    chapterId: "ch11-rhythm-meter",
    prompt:
      "Why do countless pop, funk, and rock hooks anticipate chord changes on the 'and of 4' (an eighth-note before beat 1) instead of landing squarely on every downbeat?",
    audioChords: "C G Am F",
    options: [
      "Because landing on beat 1 is out of tune.",
      "To erase the sense of a 4/4 backbeat.",
      "To convert the progression into 7/8 time.",
      "Syncopating across the barline gives the chord change forward lean and rhythmic bounce, preventing the loop from feeling stiff or square.",
    ],
    correctIndex: 3,
    explanation:
      "The 'and of 4' harmonic push lets the new chord kiss the air right before the kick drum lands on beat 1. That tiny eighth-note anticipation creates instant groove momentum and vocal lift.",
  },
  {
    id: "ch11-q3",
    chapterId: "ch11-rhythm-meter",
    prompt:
      "Modern pop, dancehall, Afrobeats, and reggaeton are built on the 'tresillo' (3 + 3 + 2) rhythm. How does it subdivide a standard 4/4 bar?",
    audioChords: "Am Dm F G",
    options: [
      "Eight eighth-notes (or sixteen sixteenths) grouped as 3 + 3 + 2—two dotted pulses followed by a shorter snap—creating an infectious off-kilter bounce inside 4/4.",
      "Three equal triplets spread across two bars.",
      "Five quarter-notes grouped as 3 + 2.",
      "Strictly unaccented straight quarter notes on beats 1, 2, 3, and 4.",
    ],
    correctIndex: 0,
    explanation:
      "Count 1-2-3, 1-2-3, 1-2 (beats 1, the 'and of 2', and beat 4). Because 3 + 3 + 2 = 8, tresillo fits seamlessly inside 4/4 while injecting irresistible syncopated sway.",
  },
  {
    id: "ch11-q4",
    chapterId: "ch11-rhythm-meter",
    prompt:
      "Listen to the vamp Ebm → Bbm7. How do iconic 5/4 tracks like Dave Brubeck's 'Take Five' make an odd meter feel effortless and danceable?",
    audioChords: "Ebm Bbm7 Ebm Bbm7",
    options: [
      "By treating all 5 beats as completely flat with no recurring accent pattern.",
      "By grouping the 5 beats into a consistent additive pulse—typically 3 + 2 (long–short)—so the listener feels a natural, swaying groove.",
      "By speeding up on beat 5 to hide the extra beat.",
      "By switching to 4/4 on every other measure.",
    ],
    correctIndex: 1,
    explanation:
      "Odd meters groove when they are felt additively, not counted clinically. Grouping 5/4 as 3 + 2 (ONE-two-three, ONE-two) turns an asymmetric bar into a hypnotic, repeatable physical sway.",
  },
  {
    id: "ch11-q5",
    chapterId: "ch11-rhythm-meter",
    prompt:
      "In a 6/8 or 3/4 groove, what rhythmic device is a 'hemiola'?",
    audioChords: "C F G C",
    options: [
      "Playing a melody strictly on the downbeat of every bar.",
      "Cutting the tempo in half for the bridge.",
      "Superimposing a 3:2 cross-rhythm—temporarily regrouping two bars of 3 beats into three pulses of 2 (or 6/8 into three quarter-notes) for dramatic rhythmic lift.",
      "Adding a silent bar of 2/4 before the final chord.",
    ],
    correctIndex: 2,
    explanation:
      "A hemiola shifts the felt pulse without changing the underlying subdivision (e.g., shifting 1-2-3 4-5-6 into 1-2 3-4 5-6). That sudden 3-against-2 suspension creates exhilarating rhythmic tension right before a cadence.",
  },

  // =========================================================================
  // CHAPTER 12 — Song Form, Tension Architecture & Genre Harmonic Playbooks
  // =========================================================================
  {
    id: "ch12-q1",
    chapterId: "ch12-form-playbooks",
    prompt:
      "Listen to the Verse (Am → F → C → G) transitioning into the Chorus (C → G → Am → F). Why does withholding root-position I on bar 1 of the verse make the chorus explode?",
    audioChords: "Am F C G C G Am F",
    options: [
      "Because Am and C have no notes in common.",
      "Because the chorus modulates up a tritone.",
      "Because the verse eliminates all dominant chords.",
      "Starting the verse on vi builds unsettled minor yearning, so hitting bright root-position tonic I on the chorus downbeat delivers instant harmonic release.",
    ],
    correctIndex: 3,
    explanation:
      "Macro tension architecture isn't just about louder drums—it's about harmonic arrival. Delaying a strong downbeat I during the verse and pre-chorus makes the chorus's I chord feel like stepping out into sunlight.",
  },
  {
    id: "ch12-q2",
    chapterId: "ch12-form-playbooks",
    prompt:
      "Listen to Fmaj7 → G7 → Em7 → Am7. What is this signature J-Pop and Anime 'Royal Road' (Ōdō Shinkō) progression doing functionally?",
    audioChords: "Fmaj7 G7 Em7 Am7",
    options: [
      "IVmaj7 → V7 → iii7 → vi7: it builds bright upward momentum (IV → V) then sidesteps I via a bittersweet mediant drop into vi.",
      "I → IV → V → I: a standard classical authentic cadence.",
      "ii7 → V7 → Imaj7 → VI7: a classic jazz rhythm-changes turnaround.",
      "i → bVI → bIII → bVII: a natural minor rock loop.",
    ],
    correctIndex: 0,
    explanation:
      "The Royal Road (IVmaj7 – V7 – iii7 – vi7) pairs soaring nostalgic lift with perpetual forward motion: because it dodges root-position I, the loop feels simultaneously hopeful, yearning, and endlessly replayable.",
  },
  {
    id: "ch12-q3",
    chapterId: "ch12-form-playbooks",
    prompt:
      "Listen to Cmaj9 → E7 → Am9 → Gm7 → C7 → Fmaj9. Which pair of harmonic moves gives this Neo-Soul / R&B progression its lush, liquid momentum?",
    audioChords: "Cmaj9 E7 Am9 Gm7 C7 Fmaj9",
    options: [
      "Pure root-position power chords and whole-tone scales.",
      "Extended 9th voicings combined with secondary dominants (E7 → Am9) and an interpolated secondary ii–V (Gm7 → C7 → Fmaj9).",
      "Strict parallel fifths over a single static pedal tone.",
      "Alternating exclusively between I and V triads.",
    ],
    correctIndex: 1,
    explanation:
      "Neo-Soul and Gospel harmony thrives on plush 9th/11th extensions linked by smooth secondary ii–V bridges. Turning Am9 → Fmaj9 into Am9 → Gm7 → C7 → Fmaj9 creates an intoxicating chromatic descent right into IVmaj9.",
  },
  {
    id: "ch12-q4",
    chapterId: "ch12-form-playbooks",
    prompt:
      "Listen to C → Bb → F → C (I → bVII → IV → I). Why does this Mixolydian 'double-plagal' loop feel so open, triumphant, and unforced in rock and indie anthems?",
    audioChords: "C Bb F C",
    options: [
      "It relies on a tense harmonic-minor leading tone into C.",
      "It uses a diminished seventh chord on beat 3.",
      "Replacing V with Mixolydian bVII removes formal leading-tone finality, letting two consecutive fifth-falls (Bb → F → C) cycle endlessly with swagger.",
      "It modulates to Bb major on every repeat.",
    ],
    correctIndex: 2,
    explanation:
      "Bb → F is a plagal fall (IV → I in F), and F → C is a plagal fall (IV → I in C). That 'double-plagal' cascade skips classical V → I stiffness, making anthems like 'Hey Jude' and 'Sweet Child o' Mine' feel timeless.",
  },
  {
    id: "ch12-q5",
    chapterId: "ch12-form-playbooks",
    prompt:
      "Listen to C → Ab/C → C → E/C. Why does holding a tonic pedal bass while shifting upper triads by chromatic thirds immediately evoke cinematic wonder?",
    audioChords: "C Ab/C C E/C",
    options: [
      "The pedal bass forces a standard jazz ii–V–I cadence.",
      "Every triad is diatonic to C major.",
      "The upper triads eliminate all common tones with C.",
      "The stationary C bass anchors tonal gravity while the chromatic mediant triads (Ab and E) flash surreal, non-diatonic color shifts overhead.",
    ],
    correctIndex: 3,
    explanation:
      "Combining a tonic pedal with chromatic mediants (I → bVI/1 → I → III/1) is a cornerstone of modern film scoring: the bass guarantees the listener never feels lost, while the shifting major thirds paint vast, otherworldly scale.",
  },
];

const CHOICE_LETTERS = ["A", "B", "C", "D"] as const;

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Return the 5 mastery quiz questions belonging to a specific chapter. */
export function getChapterQuiz(chapterId: string): readonly TheoryQuizQuestion[] {
  return THEORY_QUIZ_QUESTIONS.filter((q) => q.chapterId === chapterId);
}

/** Compute mastery progress across all 60 questions or within a single chapter. */
export function getQuizProgressSummary(
  answers: Record<string, number>,
  chapterId?: string,
): {
  readonly answered: number;
  readonly correct: number;
  readonly total: number;
  readonly percent: number;
} {
  const pool = chapterId ? getChapterQuiz(chapterId) : THEORY_QUIZ_QUESTIONS;
  let answered = 0;
  let correct = 0;
  for (const q of pool) {
    if (!Object.hasOwn(answers, q.id)) continue;
    const choice = answers[q.id];
    if (typeof choice !== "number" || !Number.isInteger(choice) || choice < 0 || choice > 3) {
      continue;
    }
    answered += 1;
    if (choice === q.correctIndex) correct += 1;
  }
  const total = pool.length;
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  return { answered, correct, total, percent };
}

/** Render the interactive Hooktheory-style mastery quiz panel for a chapter. */
export function renderChapterQuizPanel(
  chapterId: string,
  chapterNumber: number,
  answers: Record<string, number>,
): string {
  const questions = getChapterQuiz(chapterId);
  if (questions.length === 0) return "";
  const summary = getQuizProgressSummary(answers, chapterId);
  const allMastered = summary.total > 0 && summary.correct === summary.total;

  return (
    `<section class="tr-quiz" aria-label="Chapter ${chapterNumber} mastery quiz">` +
    `<header class="tr-quiz-head">` +
    `<div class="tr-quiz-title-wrap">` +
    `<h3>Chapter ${chapterNumber} Mastery Quiz</h3>` +
    `<span class="tr-quiz-score${allMastered ? " is-complete" : ""}">${summary.correct} / ${summary.total} mastered</span>` +
    `</div>` +
    `<button type="button" class="tr-btn tr-quiz-reset" data-act="tr-quiz-reset" data-chapter="${esc(chapterId)}"${summary.answered === 0 ? " disabled" : ""}>` +
    `Reset Chapter Quiz` +
    `</button>` +
    `</header>` +
    `<div class="tr-quiz-list">` +
    questions
      .map((q, qIdx) => {
        const hasAnswer =
          Object.hasOwn(answers, q.id) &&
          typeof answers[q.id] === "number" &&
          Number.isInteger(answers[q.id]) &&
          answers[q.id] >= 0 &&
          answers[q.id] <= 3;
        const chosen = hasAnswer ? answers[q.id] : -1;
        const isRight = hasAnswer && chosen === q.correctIndex;

        return (
          `<article class="tr-quiz-card${hasAnswer ? (isRight ? " is-correct" : " is-wrong") : ""}" data-qid="${esc(q.id)}">` +
          `<div class="tr-quiz-qhead">` +
          `<span class="tr-quiz-num">Q${qIdx + 1}</span>` +
          (q.audioChords
            ? `<button type="button" class="tr-btn tr-btn-play tr-quiz-audio" data-act="tr-play-raw" data-chords="${esc(q.audioChords)}" data-title="Quiz Audio">▶ Hear Example</button>`
            : "") +
          `</div>` +
          `<p class="tr-quiz-prompt">${esc(q.prompt)}</p>` +
          `<div class="tr-quiz-options" role="group" aria-label="Answer choices for question ${qIdx + 1}">` +
          q.options
            .map((opt, optIdx) => {
              const classes = ["tr-quiz-opt"];
              if (hasAnswer) {
                if (optIdx === q.correctIndex) classes.push("is-correct");
                else if (optIdx === chosen) classes.push("is-wrong");
                if (optIdx === chosen) classes.push("is-selected");
              }
              return (
                `<button type="button" class="${classes.join(" ")}" ` +
                `data-act="tr-quiz-answer" data-qid="${esc(q.id)}" data-choice="${optIdx}" ` +
                `aria-pressed="${chosen === optIdx}">` +
                `<span class="tr-quiz-letter">${CHOICE_LETTERS[optIdx]}</span>` +
                `<span class="tr-quiz-opt-text">${esc(opt)}</span>` +
                `</button>`
              );
            })
            .join("") +
          `</div>` +
          (hasAnswer
            ? `<div class="tr-quiz-feedback ${isRight ? "is-correct" : "is-wrong"}">` +
              `<strong>${isRight ? "✓ Correct!" : `✗ Not quite — ${CHOICE_LETTERS[q.correctIndex]} is correct.`}</strong> ` +
              `${esc(q.explanation)}` +
              `</div>`
            : "") +
          `</article>`
        );
      })
      .join("") +
    `</div>` +
    `</section>`
  );
}
