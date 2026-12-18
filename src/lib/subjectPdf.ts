import type { Subject } from '@/data/schema';

/**
 * jsPDF's built-in fonts cover Latin-1 only. Subject content uses typographic
 * dashes, arrows, math symbols and a few Greek letters, so fold everything to
 * plain ASCII/printable equivalents before drawing.
 */
const SYMBOLS: Record<string, string> = {
  '\u2014': '-',
  '\u2013': '-',
  '\u2212': '-',
  '\u2018': "'",
  '\u2019': "'",
  '\u201C': '"',
  '\u201D': '"',
  '\u2026': '...',
  '\u2192': '->',
  '\u2190': '<-',
  '\u2194': '<->',
  '\u21E0': '<-',
  '\u21E2': '->',
  '\u0394': 'Delta',
  '\u0398': 'Theta',
  '\u03B1': 'alpha',
  '\u03B2': 'beta',
  '\u03BB': 'lambda',
  '\u03BC': 'mu',
  '\u00B5': 'u',
  '\u2286': 'subset of',
  '\u2282': 'subset of',
  '\u2229': 'intersect',
  '\u222A': 'union',
  '\u2208': 'in',
  '\u2264': '<=',
  '\u2265': '>=',
  '\u2260': '!=',
  '\u2248': '~',
  '\u00D7': 'x',
  '\u00B7': '-',
  '\u25C6': '-',
  '\u25C7': '-',
  '\u221E': 'infinity',
  '\u221A': 'sqrt',
  '\u2191': '^',
  '\u2193': 'v',
};

export function foldPdfText(text: string): string {
  return Array.from(text.normalize('NFKD'))
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code < 128) return ch;
      const mapped = SYMBOLS[ch];
      if (mapped !== undefined) return mapped;
      // Combining diacritical marks left over from NFKD (e.g. ç → c + mark).
      if (code >= 0x300 && code <= 0x36f) return '';
      return '?';
    })
    .join('')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
}

export function subjectPdfFilename(subject: Pick<Subject, 'id'>): string {
  return `roadmap30-${subject.id}-questions-answers.pdf`;
}

/**
 * Builds and downloads a PDF containing every topic, summary, question and
 * answer for one subject. jsPDF is imported lazily so it stays out of the
 * initial bundle.
 */
export async function downloadSubjectPdf(subject: Subject): Promise<void> {
  const { jsPDF } = await import('jspdf');

  const topics = [...(subject.topics ?? [])].sort((a, b) => a.order - b.order);
  const totalQuestions = topics.reduce((n, t) => n + t.questions.length, 0);

  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 46;
  const topY = 60;
  const bottomY = pageH - 54;
  const contentW = pageW - marginX * 2;

  // Palette: #774D78 plum (accent) with a plum-tinted ink and warm paper rules.
  const ink: [number, number, number] = [42, 30, 44];
  const muted: [number, number, number] = [112, 94, 112];
  const accent: [number, number, number] = [119, 77, 120];
  const rule: [number, number, number] = [216, 202, 212];

  const docTitle = `${subject.name} - Interview Questions & Answers`;
  doc.setProperties({
    title: docTitle,
    subject: subject.tagline ?? `${subject.name} interview questions and answers`,
    author: '6-Month Roadmap to Crack 30+ LPA',
    creator: 'roadmap30',
  });

  let y = topY;

  const newPage = () => {
    doc.addPage();
    y = topY;
  };

  const ensure = (height: number) => {
    if (y + height > bottomY) newPage();
  };

  interface ParaOpts {
    x?: number;
    width?: number;
    size?: number;
    style?: 'normal' | 'bold' | 'italic' | 'bolditalic';
    color?: [number, number, number];
    leading?: number;
    gapAfter?: number;
  }

  const paragraph = (text: string, opts: ParaOpts = {}) => {
    const { x = marginX, width = contentW, size = 10.5, style = 'normal', color = ink, gapAfter = 0 } = opts;
    const leading = opts.leading ?? size * 1.42;
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const clean = foldPdfText(text).replace(/\s+/g, ' ').trim();
    if (!clean) {
      y += gapAfter;
      return;
    }
    const lines = doc.splitTextToSize(clean, width) as string[];
    for (const line of lines) {
      ensure(leading);
      doc.text(line, x, y);
      y += leading;
    }
    y += gapAfter;
  };

  const divider = (gapBefore = 0, gapAfter = 0) => {
    y += gapBefore;
    ensure(1);
    doc.setDrawColor(rule[0], rule[1], rule[2]);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, pageW - marginX, y);
    y += gapAfter;
  };

  /* ------------------------------- Cover head ------------------------------- */
  doc.setFillColor(119, 77, 120);
  doc.rect(0, 0, pageW, 6, 'F');

  paragraph(subject.name, { size: 22, style: 'bold', gapAfter: 3 });
  paragraph(`${subject.short} · Interview questions & answers`, { size: 11.5, style: 'bold', color: accent, gapAfter: 5 });
  const generated = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  paragraph(
    `${topics.length} topics · ${totalQuestions} questions with full answers · Plan days ${subject.startDay}-${subject.endDay} · Generated ${generated}`,
    { size: 9, color: muted, gapAfter: 4 },
  );
  if (subject.tagline) {
    paragraph(subject.tagline, { size: 10, style: 'italic', color: muted, gapAfter: 4 });
  }
  paragraph('Every question is followed by its complete answer so you can revise offline. Say your answer out loud first, then check it against the model answer.', {
    size: 9.5,
    color: muted,
    gapAfter: 2,
  });

  /* --------------------------------- Topics --------------------------------- */
  topics.forEach((topic, topicIdx) => {
    divider(12, 18);
    // Keep the heading, summary and the first question together.
    ensure(96);
    paragraph(`${String(topicIdx + 1).padStart(2, '0')}  ${topic.title}`, { size: 14, style: 'bold', color: ink, gapAfter: 2 });
    const days = topic.scheduledDays.length ? ` · Plan day${topic.scheduledDays.length > 1 ? 's' : ''} ${topic.scheduledDays.join(', ')}` : '';
    paragraph(`Topic ${topicIdx + 1} of ${topics.length} · ${topic.questions.length} question${topic.questions.length === 1 ? '' : 's'}${days}`, {
      size: 8.5,
      color: muted,
      gapAfter: 4,
    });
    paragraph(topic.summary, { size: 9.8, style: 'italic', color: muted, gapAfter: 10 });

    topic.questions.forEach((q, qIdx) => {
      // Avoid stranding a question at the bottom of a page.
      ensure(58);
      paragraph(`Q${qIdx + 1}. ${q.q}`, { size: 10.5, style: 'bold', color: ink, gapAfter: 3 });
      paragraph(q.a, { size: 10, color: ink, gapAfter: 11 });
    });
  });

  /* --------------------------------- Footers -------------------------------- */
  const pages = doc.getNumberOfPages();
  const footerLeft = foldPdfText(`${subject.short} · Interview questions & answers · 6-Month Roadmap to Crack 30+ LPA`);
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(rule[0], rule[1], rule[2]);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageH - 40, pageW - marginX, pageH - 40);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 140);
    doc.text(footerLeft, marginX, pageH - 27);
    doc.text(`Page ${p} of ${pages}`, pageW - marginX, pageH - 27, { align: 'right' });
  }

  doc.save(subjectPdfFilename(subject));
}
