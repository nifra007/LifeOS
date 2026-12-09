/**
 * Starter-Bibliothek: wird bei der Registrierung angelegt.
 * Schwerpunkt: Prinzipien nach Ray Dalio ("Principles: Life and Work"),
 * in eigenen Worten zusammengefasst, ergänzt um einige weitere Klassiker.
 */

export const DALIO = "Ray Dalio – Principles";

export const STARTER_PRINCIPLES: {
  title: string;
  description: string;
  category: string;
  tags: string[];
  source?: string;
}[] = [
  {
    title: "Embrace Reality and Deal with It",
    description:
      "Akzeptiere die Realität so, wie sie ist – nicht so, wie du sie gerne hättest. Nur wer die Welt klar sieht, kann gute Entscheidungen treffen. Wahrheit ist die Grundlage jedes guten Ergebnisses.",
    category: "Leben",
    tags: ["Realität", "Wahrheit", "Dalio"],
    source: DALIO,
  },
  {
    title: "Pain + Reflection = Progress",
    description:
      "Schmerz ist ein Signal, dass es etwas zu lernen gibt. Weiche ihm nicht aus, sondern reflektiere bewusst darüber – daraus entsteht Fortschritt.",
    category: "Mindset",
    tags: ["Reflexion", "Wachstum", "Dalio"],
    source: DALIO,
  },
  {
    title: "Use the 5-Step Process to Get What You Want",
    description:
      "1) Klare Ziele setzen. 2) Probleme erkennen und nicht tolerieren. 3) Probleme diagnostizieren, um die Grundursachen zu finden. 4) Einen Plan entwerfen. 5) Den Plan diszipliniert umsetzen.",
    category: "Leben",
    tags: ["Ziele", "Prozess", "Dalio"],
    source: DALIO,
  },
  {
    title: "Be Radically Open-Minded",
    description:
      "Erkenne deine blinden Flecken an. Frage dich ernsthaft, ob du falsch liegen könntest, und suche aktiv nach Perspektiven von Menschen, die anderer Meinung sind.",
    category: "Entscheidungen",
    tags: ["Offenheit", "Ego", "Dalio"],
    source: DALIO,
  },
  {
    title: "Radical Truth and Radical Transparency",
    description:
      "Sei radikal ehrlich zu dir selbst und anderen. Transparenz schafft Vertrauen und ermöglicht bessere gemeinsame Entscheidungen.",
    category: "Arbeit",
    tags: ["Ehrlichkeit", "Transparenz", "Dalio"],
    source: DALIO,
  },
  {
    title: "Own Your Outcomes",
    description:
      "Du bist verantwortlich für deine Ergebnisse. Es zählt nicht, wie die Umstände sind, sondern wie du mit ihnen umgehst. Beschwerden ändern nichts – Handlungen schon.",
    category: "Leben",
    tags: ["Verantwortung", "Dalio"],
    source: DALIO,
  },
  {
    title: "Look to Nature to Learn How Reality Works",
    description:
      "Die Realität folgt Gesetzen. Statt zu urteilen, was gut oder schlecht sein sollte, beobachte, wie die Dinge tatsächlich funktionieren, und arbeite mit ihnen.",
    category: "Leben",
    tags: ["Realität", "Systeme", "Dalio"],
    source: DALIO,
  },
  {
    title: "Evolving Is Life's Greatest Accomplishment",
    description:
      "Persönliche Weiterentwicklung ist das größte Ziel und die größte Belohnung. Durch ständiges Lernen, Scheitern und Verbessern bewegst du dich nach oben.",
    category: "Mindset",
    tags: ["Wachstum", "Evolution", "Dalio"],
    source: DALIO,
  },
  {
    title: "Understand That People Are Wired Very Differently",
    description:
      "Menschen denken, fühlen und entscheiden unterschiedlich. Verstehe deine eigene Art und die der anderen, um Stärken richtig einzusetzen.",
    category: "Beziehungen",
    tags: ["Menschen", "Persönlichkeit", "Dalio"],
    source: DALIO,
  },
  {
    title: "Learn How to Make Decisions Effectively",
    description:
      "Trenne Lernen von Entscheiden. Gewichte Optionen nach Erwartungswert, berücksichtige Wahrscheinlichkeiten und frage: Was ist das Beste für das Gesamtsystem?",
    category: "Entscheidungen",
    tags: ["Entscheidungen", "Dalio"],
    source: DALIO,
  },
  {
    title: "Believability-Weighted Decision Making",
    description:
      "Gewichte Meinungen nach Glaubwürdigkeit: Wer hat etwas mindestens dreimal erfolgreich getan und kann die Ursache-Wirkungs-Logik erklären?",
    category: "Entscheidungen",
    tags: ["Glaubwürdigkeit", "Team", "Dalio"],
    source: DALIO,
  },
  {
    title: "Don't Confuse What You Wish Were True with What Is True",
    description:
      "Wunschdenken ist einer der größten Fehler. Prüfe deine Annahmen nüchtern und lass dich nicht von Hoffnung oder Angst leiten.",
    category: "Entscheidungen",
    tags: ["Realität", "Bias", "Dalio"],
    source: DALIO,
  },
  {
    title: "Distinguish Between Primary and Secondary Consequences",
    description:
      "Erste Konsequenzen sind oft verlockend, zweite und dritte Ordnung aber entscheidend. Kurzfristiger Schmerz kann langfristigen Gewinn bedeuten – und umgekehrt.",
    category: "Entscheidungen",
    tags: ["Second-Order Thinking", "Dalio"],
    source: DALIO,
  },
  {
    title: "Make Your Passion and Your Work One and the Same",
    description:
      "Arbeite an Dingen, die dir wichtig sind, mit Menschen, die du schätzt. Sinnvolle Arbeit und sinnvolle Beziehungen verstärken sich gegenseitig.",
    category: "Arbeit",
    tags: ["Sinn", "Arbeit", "Dalio"],
    source: DALIO,
  },
  {
    title: "Systemize Your Decision Making",
    description:
      "Schreibe Entscheidungskriterien als Prinzipien auf. Wiederkehrende Situationen sind 'another one of those' – behandle sie mit einem bewährten System.",
    category: "Arbeit",
    tags: ["Systeme", "Prinzipien", "Dalio"],
    source: DALIO,
  },
  {
    title: "Mistakes Are Learning Opportunities",
    description:
      "Fehler sind unvermeidbar und wertvoll, wenn man aus ihnen lernt. Dokumentiere sie, analysiere die Ursache und passe dein Verhalten an.",
    category: "Mindset",
    tags: ["Fehlerkultur", "Lernen", "Dalio"],
    source: DALIO,
  },
  {
    title: "Recognize Your Two Barriers: Ego and Blind Spots",
    description:
      "Das Ego will Recht haben, blinde Flecken verhindern, dass du Dinge siehst. Beide zu erkennen ist der erste Schritt zu besseren Entscheidungen.",
    category: "Mindset",
    tags: ["Ego", "Blinde Flecken", "Dalio"],
    source: DALIO,
  },
  {
    title: "Go to the Pain Rather Than Avoid It",
    description:
      "Die schwierigsten Gespräche und Aufgaben enthalten oft den größten Hebel. Wer sich dem Unangenehmen stellt, wächst am schnellsten.",
    category: "Mindset",
    tags: ["Mut", "Wachstum", "Dalio"],
    source: DALIO,
  },
  {
    title: "Extreme Ownership",
    description:
      "Übernimm volle Verantwortung für alles in deiner Welt – auch für Fehler anderer, die dich betreffen. Keine Ausreden, keine Schuldzuweisungen.",
    category: "Leben",
    tags: ["Verantwortung", "Führung"],
    source: "Jocko Willink",
  },
  {
    title: "Deep Work",
    description:
      "Konzentrierte, ablenkungsfreie Arbeit erzeugt den größten Wert. Plane feste Fokusblöcke und schütze sie konsequent.",
    category: "Arbeit",
    tags: ["Fokus", "Produktivität"],
    source: "Cal Newport",
  },
  {
    title: "Consistency Beats Intensity",
    description:
      "Kleine, tägliche Handlungen schlagen seltene Kraftakte. Baue Systeme, die du auch an schlechten Tagen durchhältst.",
    category: "Gesundheit",
    tags: ["Gewohnheiten", "Disziplin"],
  },
];

export const STARTER_QUOTES: { text: string; author: string; source?: string; tags: string[] }[] = [
  { text: "Pain + Reflection = Progress.", author: "Ray Dalio", source: "Principles", tags: ["Wachstum"] },
  {
    text: "Principles are fundamental truths that serve as the foundations for behavior that gets you what you want out of life.",
    author: "Ray Dalio",
    source: "Principles",
    tags: ["Prinzipien"],
  },
  {
    text: "Truth — or, more precisely, an accurate understanding of reality — is the essential foundation for any good outcome.",
    author: "Ray Dalio",
    source: "Principles",
    tags: ["Realität"],
  },
  {
    text: "If you're not failing, you're not pushing your limits, and if you're not pushing your limits, you're not maximizing your potential.",
    author: "Ray Dalio",
    source: "Principles",
    tags: ["Scheitern", "Potenzial"],
  },
  {
    text: "Don't worry about looking good — worry about achieving your goals.",
    author: "Ray Dalio",
    source: "Principles",
    tags: ["Ego", "Ziele"],
  },
  {
    text: "He who lives by the crystal ball will eat shattered glass.",
    author: "Ray Dalio",
    source: "Principles",
    tags: ["Demut", "Entscheidungen"],
  },
  {
    text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
    author: "Will Durant",
    source: "The Story of Philosophy",
    tags: ["Gewohnheiten"],
  },
  { text: "The obstacle is the way.", author: "Marcus Aurelius", source: "Meditations (sinngemäß)", tags: ["Stoizismus"] },
  {
    text: "You have power over your mind — not outside events. Realize this, and you will find strength.",
    author: "Marcus Aurelius",
    source: "Meditations",
    tags: ["Stoizismus", "Mindset"],
  },
  {
    text: "We suffer more often in imagination than in reality.",
    author: "Seneca",
    source: "Letters from a Stoic",
    tags: ["Stoizismus", "Angst"],
  },
  { text: "Discipline equals freedom.", author: "Jocko Willink", tags: ["Disziplin"] },
  {
    text: "You do not rise to the level of your goals. You fall to the level of your systems.",
    author: "James Clear",
    source: "Atomic Habits",
    tags: ["Systeme", "Gewohnheiten"],
  },
  {
    text: "The best time to plant a tree was 20 years ago. The second best time is now.",
    author: "Sprichwort",
    tags: ["Handeln"],
  },
  { text: "What gets measured gets managed.", author: "Peter Drucker (zugeschrieben)", tags: ["Tracking"] },
  {
    text: "Wer immer tut, was er schon kann, bleibt immer das, was er schon ist.",
    author: "Henry Ford (zugeschrieben)",
    tags: ["Wachstum"],
  },
];
