import type { Project, ProjectTask } from '@/data/schema';

const HARDENING_SECTIONS: { key: keyof NonNullable<Project['hardening']>; title: string }[] = [
  { key: 'promptInjection', title: 'Prompt injection & untrusted content' },
  { key: 'rateLimits', title: 'Rate limits, retries & batching' },
  { key: 'auth', title: 'Auth, secrets & abuse controls' },
  { key: 'failures', title: 'Failures, timeouts & graceful degradation' },
];

function taskLine(task: ProjectTask): string[] {
  return [
    `- [ ] **Day ${task.day} — ${task.title}** (${task.minutes} min)`,
    `  - What to do: ${task.detail}`,
    `  - Deliverable: ${task.deliverable}`,
  ];
}

/**
 * A detailed, copy-ready prompt that asks an AI coding assistant to build the
 * project phase by phase from the same authored content shown on the page.
 */
export function buildProjectAiPrompt(project: Project): string {
  const lines: string[] = [];
  const push = (...xs: string[]) => lines.push(...xs);
  const tasks = project.tasks ?? [];
  const phases = project.phases ?? [];
  const arch = project.architecture;

  push(
    `# Build this project with AI: ${project.title}`,
    '',
    `You are my senior AI engineer and pair-programmer. Help me build **${project.title}** end to end, one phase and one task at a time, so that I finish with a working, evaluated and explainable portfolio project.`,
    '',
    '## How to work with me',
    '',
    '1. Start by restating the goal in three sentences, then list any assumptions or missing details as questions. Wait for my answer before writing code if something is ambiguous.',
    '2. Work through the phases and tasks below in order. For each task give me: the goal in one line, the exact files to create or edit, complete runnable code or precise diffs, the commands to run, and the expected output.',
    '3. Stop after each task and wait for me to confirm it works before moving on. Do not jump ahead to later phases.',
    '4. Prefer simple, readable, well-structured code. Pin dependency versions and flag any API that may have changed since your training data.',
    '5. Never hard-code secrets or invent results. Use environment variables and real free-tier services; if a step needs a key I do not have, tell me exactly what to create and where to put it.',
    '6. Never fake evaluation numbers. After every phase run the relevant tests or evaluation and show the measured output. The resume bullet is filled only with numbers I actually measured.',
    '7. When I paste an error, explain the likely cause, fix it minimally, and tell me what to verify.',
    '8. Even if I ask for speed, tell me what I must understand in each task so I can explain, debug and extend the code in an interview.',
    '9. At the end, check every item in the definition of done, report anything still missing, and give me a concise README outline.',
    '',
    '## Project brief',
    '',
    `- **Track:** ${project.accentLabel ?? project.title}`,
    `- **Timeline:** Days ${project.startDay}–${project.endDay} · ${tasks.length} tasks across ${phases.length} phases`,
    `- **One-line pitch:** ${project.tagline}`,
    '',
  );

  if (project.problemStatement) {
    push('### The problem', '', project.problemStatement, '');
  }

  if (arch) {
    push('### Architecture', '', arch.summary, '', '**Components**', '', '| Component | Responsibility |', '| --- | --- |');
    for (const c of arch.components) push(`| **${c.name}** | ${c.role.replace(/\|/g, '\\|')} |`);
    push('', '**Data flow**', '');
    arch.dataFlow.forEach((step, i) => push(`${i + 1}. ${step}`));
    push('');
  }

  if (project.stack?.length) {
    push('### Stack', '', ...project.stack.map((s) => `- ${s}`), '');
  }

  if (project.realData) {
    push('### Real data', '', project.realData, '');
  }

  if (phases.length) {
    push('## Phases and tasks', '');
    for (const phase of phases) {
      const phaseTasks = tasks.filter((t) => t.phaseId === phase.id);
      if (!phaseTasks.length) continue;
      push(`### ${phase.title} (Days ${phase.startDay}–${phase.endDay})`, '', `**Phase goal:** ${phase.goal}`, '');
      for (const task of phaseTasks) push(...taskLine(task), '');
    }
  } else if (tasks.length) {
    push('## Tasks', '');
    for (const task of tasks) push(...taskLine(task), '');
  }

  if (project.doneCriteria?.length) {
    push('## Definition of done', '', ...project.doneCriteria.map((c) => `- [ ] ${c}`), '');
  }

  if (project.evaluation) {
    push('## Evaluation', '', `**Eval set:** ${project.evaluation.evalSet}`, '', '| Metric | Target | How to measure |', '| --- | --- | --- |');
    for (const m of project.evaluation.metrics) push(`| **${m.name}** | ${m.target.replace(/\|/g, '\\|')} | ${m.how.replace(/\|/g, '\\|')} |`);
    push('');
  }

  const hardening = project.hardening;
  if (hardening) {
    const blocks = HARDENING_SECTIONS.filter(({ key }) => (hardening[key]?.length ?? 0) > 0);
    if (blocks.length) {
      push('## Production hardening', '');
      for (const { key, title } of blocks) {
        push(`### ${title}`, '', ...(hardening[key] ?? []).map((item) => `- ${item}`), '');
      }
    }
  }

  if (project.feedback) {
    push('## Real user feedback', '', `- **Who to test with:** ${project.feedback.target}`, `- **How to run it:** ${project.feedback.how}`, '');
  }

  if (project.costs?.length) {
    push('## Free tiers and costs', '', '| Item | Free tier | Paid / notes |', '| --- | --- | --- |');
    for (const c of project.costs) push(`| **${c.item}** | ${c.freeTier.replace(/\|/g, '\\|')} | ${c.paidNote.replace(/\|/g, '\\|')} |`);
    push('');
  }

  push(
    '## Start now',
    '',
    'Begin with the first task of the first phase. Restate the plan, list anything you need from me, then walk me through that task step by step and stop for my confirmation.',
  );

  return lines.join('\n');
}
