import type { ReactNode } from 'react';
import { CheckCircle2, ExternalLink, Search } from 'lucide-react';
import type { DsaLinks, ResolvedLink } from '@/data/schema';
import { cn } from '@/lib/utils';

export type LinkSlot = 'solve' | 'practice' | 'tutorial' | 'article' | 'docs' | 'one-shot';

const VERIFIED_LABEL: Record<LinkSlot, string> = {
  solve: 'LeetCode',
  practice: 'Practice',
  tutorial: 'Video',
  article: 'Article',
  docs: 'Docs',
  'one-shot': 'One-shot video',
};

const SEARCH_LABEL: Record<LinkSlot, string> = {
  solve: 'Search Google',
  practice: 'Practice',
  tutorial: 'Search YouTube',
  article: 'Search Google',
  docs: 'Search Google',
  'one-shot': 'Search YouTube',
};

/**
 * Strip source-site branding from link titles/channels before they are shown
 * as tooltips or labels. The links are still used, they are just never named.
 */
export function cleanLinkText(text?: string): string {
  if (!text) return '';
  return text
    .replace(/\s*[|—–-]\s*take\s*u\s*forward(?:\.org)?\s*$/gi, '')
    .replace(/\s*[|—–-]\s*(?:strivers?\s+)?a2z(?:\s+dsa)?(?:\s+(?:course|sheet))?\s*$/gi, '')
    .replace(/\btake\s*u\s*forward(?:\.org)?\b/gi, '')
    .replace(/\bstrivers?\s+a2z(?:\s+dsa)?(?:\s+(?:course|sheet))?\b/gi, '')
    .replace(/\s*[|—–-]\s*$/g, '')
    .replace(/^\s*[|—–-]\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\s*([|—–-])\s*([|—–-])\s*/g, ' $1 ')
    .trim();
}

export function cleanChannel(channel?: string): string {
  if (!channel) return '';
  return /take\s*u\s*forward|takeuforward/i.test(channel) ? '' : channel;
}

/**
 * One practice link per problem: LeetCode when it is verified and not premium,
 * otherwise the alternate verified practice page, otherwise a search fallback.
 * Callers label the result simply "Practice" — the source is never shown.
 */
export function primaryPracticeLink(links: DsaLinks): ResolvedLink | null {
  const solve = links.solve;
  const practice = links.practice;
  if (solve?.type === 'verified' && !solve.premium) return solve;
  if (practice?.type === 'verified') return practice;
  if (practice?.type === 'search') return practice;
  if (solve?.type === 'search') return solve;
  if (solve) return solve;
  return null;
}

/**
 * Renders one outbound link. A verified link is a normal primary-tinted chip
 * showing what it really is (LeetCode, Video, Article…). A search fallback is
 * deliberately different: dashed outline, search icon and plain wording, so it
 * is never mistaken for a verified link.
 */
export function LinkChip({
  link,
  slot,
  className,
  label,
  size = 'sm',
}: {
  link: ResolvedLink;
  slot: LinkSlot;
  className?: string;
  label?: string;
  size?: 'sm' | 'md';
}) {
  const isPractice = slot === 'practice';
  if (link.type === 'verified') {
    const text = label ?? VERIFIED_LABEL[slot];
    const title = cleanLinkText(link.title);
    const channel = cleanChannel(link.channel);
    const detail = isPractice ? '' : `${title || text}${channel ? ` — ${channel}` : ''}${link.premium ? ' (Premium)' : ''}`;
    const tooltip = isPractice ? `${text}${link.premium ? ' (Premium)' : ''} — opens in a new tab` : detail;
    const aria = isPractice
      ? `${text}${link.premium ? ' (Premium)' : ''} — opens in a new tab`
      : `${text}: ${title}${channel ? ` (${channel})` : ''}${link.premium ? ' (Premium)' : ''} — opens in a new tab`;
    return (
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        title={tooltip}
        aria-label={aria}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/15 dark:border-[#8FE9D6]/40 dark:bg-[#8FE9D6]/10 dark:text-[#A9F3E4] dark:hover:border-[#8FE9D6]/75 dark:hover:bg-[#8FE9D6]/20 dark:hover:text-[#E9FFFB]',
          size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
          className,
        )}
      >
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{text}</span>
        {link.premium ? <span className="rounded bg-primary/15 px-1 text-[10px] font-semibold">Premium</span> : null}
      </a>
    );
  }

  const text = label ?? SEARCH_LABEL[slot];
  const tooltip = isPractice
    ? 'No verified practice link available — opens a Google search'
    : `No verified link available — opens a ${link.engine === 'youtube' ? 'YouTube' : 'Google'} search`;
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      title={tooltip}
      aria-label={`${text} — no verified link available, opens a ${link.engine === 'youtube' ? 'YouTube' : 'Google'} search in a new tab`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-dashed border-muted-foreground/50 bg-transparent font-medium text-muted-foreground transition-colors hover:border-muted-foreground hover:text-foreground',
        size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
        className,
      )}
    >
      <Search className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </a>
  );
}

/**
 * Link chips for one DSA item: exactly one "Practice" link (LeetCode when
 * verified and free, otherwise the alternate practice page, otherwise search)
 * plus optional Video and Article chips.
 */
export function DsaLinkChips({ links, className }: { links: DsaLinks; className?: string }) {
  const practice = primaryPracticeLink(links);
  const extras: { slot: LinkSlot; link?: ResolvedLink }[] = [
    { slot: 'tutorial', link: links.tutorial },
    { slot: 'article', link: links.article },
  ];
  if (!practice && !extras.some((s) => s.link)) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {practice ? <LinkChip link={practice} slot="practice" label="Practice" /> : null}
      {extras.map((s) => (s.link ? <LinkChip key={s.slot} link={s.link} slot={s.slot} /> : null))}
    </div>
  );
}

/** Small legend explaining the two link styles; used on pages that show many links. */
export function LinkLegend({ className }: { className?: string }) {
  return (
    <p className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground', className)}>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary dark:border-[#8FE9D6]/40 dark:bg-[#8FE9D6]/10 dark:text-[#A9F3E4]">
          <ExternalLink className="h-3 w-3" aria-hidden="true" /> Video
        </span>
        verified link — opened and title-checked
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-muted-foreground/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          <Search className="h-3 w-3" aria-hidden="true" /> Search Google
        </span>
        no verified link exists — opens a search instead
      </span>
    </p>
  );
}

/** Answer that stays hidden until the reader clicks "Show answer". */
export function RevealQA({
  id,
  q,
  a,
  revealed,
  onToggle,
  index,
}: {
  id?: string;
  q: string;
  a: string;
  revealed: boolean;
  onToggle: () => void;
  index?: ReactNode;
}) {
  const answerId = `${id ?? 'qa'}-answer`;
  return (
    <div className="rounded-lg border border-border/70 bg-background/40">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={revealed}
        aria-controls={answerId}
        className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-secondary/60"
      >
        {index !== undefined ? <span className="mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-semibold text-muted-foreground">{index}</span> : null}
        <span className="flex-1">{q}</span>
        {revealed ? (
          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Hide
          </span>
        ) : (
          <span className="mt-0.5 shrink-0 rounded-full border border-dashed border-muted-foreground/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Show answer</span>
        )}
      </button>
      {revealed ? (
        <div id={answerId} className="border-t border-border/60 px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">
          {a}
        </div>
      ) : (
        <div id={answerId} hidden />
      )}
    </div>
  );
}
