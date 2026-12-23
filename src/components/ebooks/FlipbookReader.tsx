import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, X } from "lucide-react";
import { FlipbookPage, FlipbookPageData, ContactPageData } from "./FlipbookPage";
import { FlipbookToolbar } from "./FlipbookToolbar";
import { PageFlipBook, PageFlipHandle } from "./PageFlip";
import { EbookNotesPanel } from "./EbookNotesPanel";
import { FlipbookWatermark } from "./FlipbookWatermark";
import { FlipbookHighlightPopover } from "./FlipbookHighlightPopover";
import { AnimatedHandCursor } from "./AnimatedHandCursor";
import { useEbookNotes } from "@/hooks/useEbookNotes";
import { EbookReadTracker } from "./EbookReadTracker";
import { FlipbookZoomLens } from "./FlipbookZoomLens";
import { EbookCtaOverlay } from "./EbookCtaOverlay";
import type { EbookCta } from "@/hooks/useEbookCtas";

interface EbookChapter {
  id: string;
  title: string;
  content: string;
  cover_image?: string | undefined;
  layout_key?: string | undefined;
}

interface FlipbookReaderProps {
  title: string;
  subtitle?: string | undefined;
  author?: string | undefined;
  coverUrl?: string | undefined;
  chapters: EbookChapter[];
  compact?: boolean | undefined;
  headerText?: string | undefined;
  footerText?: string | undefined;
  contactPage?: ContactPageData | undefined;
  styleTokens?: Record<string, unknown> | undefined;
  ebookId?: string | undefined;
  workspaceId?: string | undefined;
  protectionEnabled?: boolean | undefined;
  watermarkText?: string | undefined;
  trackingViewId?: string | undefined;
  ctas?: EbookCta[] | undefined;
  contactId?: string | undefined;
  leadId?: string | undefined;
  onPageChange?: ((page: number) => void) | undefined;
}

function buildStyleVars(tokens?: Record<string, unknown>): React.CSSProperties {
  if (!tokens) return {};
  const vars: Record<string, string> = {};
  if (tokens["primaryColor"]) vars["--ebook-primary"] = String(tokens["primaryColor"]);
  if (tokens["secondaryColor"]) vars["--ebook-secondary"] = String(tokens["secondaryColor"]);
  if (tokens["accentColor"]) vars["--ebook-accent"] = String(tokens["accentColor"]);
  if (tokens["backgroundColor"]) vars["--ebook-bg"] = String(tokens["backgroundColor"]);
  if (tokens["headingFont"]) vars["--ebook-heading-font"] = String(tokens["headingFont"]);
  if (tokens["bodyFont"]) vars["--ebook-body-font"] = String(tokens["bodyFont"]);
  return vars as React.CSSProperties;
}

const CHARS_PER_PAGE = 900;
const IMAGE_CHAR_EQUIVALENT = 600;
/** Minimum chars a heading's companion block must contribute to justify keeping them together */
const MIN_COMPANION_CHARS = 80;

function isHtmlContent(content: string): boolean {
  return /<(p|h[1-6]|div|ul|ol|blockquote|table|figure|img|br|hr)\b/i.test(content);
}

/** Extract individual top-level block elements from a concatenated HTML string */
function extractBlocks(html: string): string[] {
  const blockTagNames = 'p|h[1-6]|div|ul|ol|blockquote|table|figure|section|article|aside|header|footer|nav|main|details|summary|pre';
  const selfClosingNames = 'hr|br|img';
  const pattern = new RegExp(
    `(<(?:${blockTagNames})\\b[^>]*>[\\s\\S]*?<\\/(?:${blockTagNames})>|<(?:${selfClosingNames})\\b[^>]*\\/?>)`,
    'gi'
  );
  const result: string[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(html)) !== null) {
    if (m.index > lastIndex) {
      const between = html.slice(lastIndex, m.index).trim();
      if (between) result.push(`<p>${between}</p>`);
    }
    result.push(m[0]);
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < html.length) {
    const trailing = html.slice(lastIndex).trim();
    if (trailing) result.push(`<p>${trailing}</p>`);
  }
  return result;
}

const isHeading = (block: string) => /^<h[1-6]\b/i.test(block.trim());
const blockWeight = (block: string) => {
  if (/<img\b/i.test(block)) return IMAGE_CHAR_EQUIVALENT;
  return block.replace(/<[^>]+>/g, "").length;
};

function splitHtmlIntoPages(html: string): string[] {
  const segments = extractBlocks(html.trim());
  if (segments.length === 0) return ["<p><em>Conteúdo em preparação</em></p>"];

  // ── Premium editorial pagination ──
  // Rule 1: A heading must NEVER be the last element on a page
  // Rule 2: A heading must always be followed by at least one content block on the same page
  // Rule 3: Avoid very short "widow" pages (< 20% capacity)

  const pages: string[] = [];
  let pageBlocks: string[] = [];
  let pageWeight = 0;

  const flushPage = () => {
    if (pageBlocks.length === 0) return;
    pages.push(pageBlocks.join(""));
    pageBlocks = [];
    pageWeight = 0;
  };

  for (let i = 0; i < segments.length; i++) {
    const block = segments[i];
    const bw = blockWeight(block!);
    const wouldBe = pageWeight + bw;

    // Case 1: Block fits on the current page
    if (wouldBe <= CHARS_PER_PAGE || pageBlocks.length === 0) {
      pageBlocks.push(block!);
      pageWeight = wouldBe;
      continue;
    }

    // Case 2: Block overflows — allow 15% overflow to avoid near-empty next pages
    if (wouldBe <= CHARS_PER_PAGE * 1.15) {
      pageBlocks.push(block!);
      pageWeight = wouldBe;
      continue;
    }

    // Case 3: Must break — but first, pull back any trailing headings from current page
    // A heading at the end of a page is an "orphan heading" — move it to the next page
    const pulledHeadings: string[] = [];
    while (
      pageBlocks.length > 1 &&
      isHeading(pageBlocks[pageBlocks.length - 1]!)
    ) {
      pulledHeadings.unshift(pageBlocks.pop()!);
    }

    flushPage();

    // Start new page with pulled headings + current block
    for (const ph of pulledHeadings) {
      pageBlocks.push(ph);
      pageWeight += blockWeight(ph);
    }
    pageBlocks.push(block!);
    pageWeight += bw;
  }

  // Final pass: if the last page ends with only headings (no content after), merge back
  if (pageBlocks.length > 0) {
    const allHeadings = pageBlocks.every(b => isHeading(b));
    if (allHeadings && pages.length > 0) {
      // Append orphan headings to the previous page
      pages[pages.length - 1] += pageBlocks.join("");
      pageBlocks = [];
    }
  }
  if (pageBlocks.length > 0) flushPage();

  // Final widow check: if last page is < 15% capacity, merge with previous
  if (pages.length >= 2) {
    const lastPageWeight = blockWeight(pages[pages.length - 1]!);
    if (lastPageWeight < CHARS_PER_PAGE * 0.15) {
      const merged = pages[pages.length - 2]! + pages[pages.length - 1]!;
      pages.splice(pages.length - 2, 2, merged);
    }
  }

  return pages.length ? pages : ["<p><em>Conteúdo em preparação</em></p>"];
}

function splitMarkdownIntoPages(content: string): string[] {
  const paragraphs = content.split(/\n\n+/);
  const pages: string[] = [];
  const pageParas: string[] = [];
  let pageWeight = 0;

  const isMdHeading = (p: string) => /^#{1,6}\s/.test(p.trim());
  const paraWeight = (p: string) => /!\[.*?\]\(.*?\)/.test(p) ? IMAGE_CHAR_EQUIVALENT : p.length;

  const flushPage = () => {
    if (pageParas.length === 0) return;
    pages.push(pageParas.join("\n\n"));
    pageParas.length = 0;
    pageWeight = 0;
  };

  for (const para of paragraphs) {
    const pw = paraWeight(para);
    const wouldBe = pageWeight + (pageParas.length ? 2 : 0) + pw;

    if (wouldBe <= CHARS_PER_PAGE || pageParas.length === 0) {
      pageParas.push(para);
      pageWeight = wouldBe;
      continue;
    }

    if (wouldBe <= CHARS_PER_PAGE * 1.15) {
      pageParas.push(para);
      pageWeight = wouldBe;
      continue;
    }

    // Pull orphan headings
    const pulled: string[] = [];
    while (pageParas.length > 1 && isMdHeading(pageParas[pageParas.length - 1]!)) {
      pulled.unshift(pageParas.pop()!);
    }
    flushPage();

    for (const ph of pulled) {
      pageParas.push(ph);
      pageWeight += ph.length;
    }
    pageParas.push(para);
    pageWeight += pw;
  }

  if (pageParas.length > 0) flushPage();
  return pages.length ? pages : ["*Conteúdo em preparação*"];
}

function splitContentIntoPages(content: string): string[] {
  if (!content || content.trim().length === 0) return ["<p><em>Conteúdo em preparação</em></p>"];
  return isHtmlContent(content) ? splitHtmlIntoPages(content) : splitMarkdownIntoPages(content);
}

function buildPages(
  title: string,
  subtitle?: string,
  author?: string,
  coverUrl?: string,
  chapters: EbookChapter[] = [],
  headerText?: string,
  footerText?: string,
  contactPage?: ContactPageData
): FlipbookPageData[] {
  const pages: FlipbookPageData[] = [];

  // Check if template already provides a cover page
  const hasCoverFromTemplate = chapters.length > 0 && chapters[0]!.layout_key &&
    (chapters[0]!.layout_key === "cover_hero_image" || chapters[0]!.layout_key === "cover_split");

  // Only add default cover if template doesn't provide one
  if (!hasCoverFromTemplate) {
    pages.push({ type: "cover", title, subtitle, author, coverUrl });
  }

  // Build chapter pages first to know page numbers for TOC
  const chapterPages: FlipbookPageData[] = [];
  const tocEntries: { title: string; pageStart: number }[] = [];

  // Structural layout keys that are full-page content (no separate chapter-title page)
  const STRUCTURAL_LAYOUTS = new Set([
    "cover_hero_image", "cover_split", "copyright_simple", "disclaimer_clean",
    "table_of_contents_split", "welcome_letter", "quote_fullpage", "stats_highlight",
    "testimonial_block", "timeline_block", "cta_page", "author_section", "thank_you_page",
  ]);

  let pageOffset = 2; // cover + toc
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const isStructural = ch!.layout_key && STRUCTURAL_LAYOUTS.has(ch!.layout_key);

    // Skip structural pages in TOC and don't give them a chapter-title page
    if (!isStructural) {
      tocEntries.push({ title: ch!.title, pageStart: pageOffset + 1 });
      chapterPages.push({ type: "chapter-title", chapterIndex: i, title: ch!.title, coverImage: ch!.cover_image });
      pageOffset++;
    }

    // Content pages
    const contentPages = splitContentIntoPages(ch!.content);
    for (const content of contentPages) {
      chapterPages.push({
        type: "content",
        chapterIndex: i,
        chapterTitle: ch!.title,
        content,
        pageNumber: 0,
        totalPages: 0,
        headerText: isStructural ? undefined : headerText,
        footerText: isStructural ? undefined : footerText,
      });
      pageOffset++;
    }
  }

  // TOC
  if (chapters.length > 0) {
    pages.push({ type: "toc", chapters: tocEntries });
  }

  // Add chapter pages and set page numbers
  const hasContact = contactPage && (contactPage.email || contactPage.phone || contactPage.website || contactPage.slogan);
  const totalPages = pages.length + chapterPages.length + (hasContact ? 1 : 0);
  for (const p of chapterPages) {
    if (p.type === "content") {
      p.pageNumber = pages.length + 1;
      p.totalPages = totalPages;
    }
    pages.push(p);
  }

  // Contact page at the end
  if (hasContact) {
    pages.push({ type: "contact", contactData: contactPage!, title });
  }

  return pages;
}

function CompactReader({ pages }: { pages: FlipbookPageData[] }) {
  const [compactPage, setCompactPage] = useState(0);
  const next = () => { if (compactPage < pages.length - 1) setCompactPage(compactPage + 1); };
  const prev = () => { if (compactPage > 0) setCompactPage(compactPage - 1); };

  return (
    <div className="flex flex-col">
      <div className="w-[360px] h-[480px] relative">
        <FlipbookPage page={pages[compactPage]!} />
      </div>
      <div className="flex items-center justify-between px-3 py-2 bg-muted/50 rounded-b-lg">
        <button onClick={prev} disabled={compactPage <= 0} className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-30">
          ← Anterior
        </button>
        <span className="text-[10px] tabular-nums text-muted-foreground">{compactPage + 1}/{pages.length}</span>
        <button onClick={next} disabled={compactPage >= pages.length - 1} className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-30">
          Seguinte →
        </button>
      </div>
    </div>
  );
}

export function FlipbookReader({ title, subtitle, author, coverUrl, chapters, compact, headerText, footerText, contactPage, styleTokens, ebookId, workspaceId, protectionEnabled, watermarkText, trackingViewId, ctas = [], contactId, leadId, onPageChange }: FlipbookReaderProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const [magnifyMode, setMagnifyMode] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [highlightPopover, setHighlightPopover] = useState<{
    text: string;
    position: { x: number; y: number };
  } | null>(null);
  const [deletePopover, setDeletePopover] = useState<{
    noteId: string;
    text: string;
    note: string;
    color: string;
    position: { x: number; y: number };
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const flipBookRef = useRef<PageFlipHandle>(null);
  const bookContainerRef = useRef<HTMLDivElement>(null);

  const pages = buildPages(title, subtitle, author, coverUrl, chapters, headerText, footerText, contactPage);

  const { notes, addNote, deleteNote, pagesWithNotes } = useEbookNotes(ebookId, workspaceId);
  const hasNotesFeature = !!ebookId && !!workspaceId;

  // Build highlights map by page number
  const highlightsMap = useMemo(() => {
    const map = new Map<number, { id: string; text: string; color: string; note?: string | undefined }[]>();
    for (const note of notes) {
      if (note.note_type === "highlight" && note.highlight_text && note.highlight_color) {
        const arr = map.get(note.page_number) || [];
        arr.push({ id: note.id, text: note.highlight_text, color: note.highlight_color, note: note.note_text || "" });
        map.set(note.page_number, arr);
      }
    }
    return map;
  }, [notes]);

  // Text selection handler for highlights
  const handleMouseUp = useCallback(() => {
    if (!hasNotesFeature || !highlightMode) return;
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (!text || text.length < 3) return;

    const range = selection?.getRangeAt(0);
    if (!range) return;
    const rect = range.getBoundingClientRect();
    const containerRect = bookContainerRef.current?.getBoundingClientRect();
    if (!containerRect) return;

    setHighlightPopover({
      text,
      position: {
        x: rect.left + rect.width / 2 - containerRect.left,
        y: rect.bottom - containerRect.top,
      },
    });
  }, [hasNotesFeature, highlightMode]);

  const handleCreateHighlight = useCallback(
    (params: { highlightText: string; highlightColor: string; noteText: string }) => {
      addNote.mutate({
        pageNumber: currentPage,
        noteText: params.noteText || `Sublinhado: "${params.highlightText.substring(0, 80)}${params.highlightText.length > 80 ? "…" : ""}"`,
        noteType: "highlight",
        highlightText: params.highlightText,
        highlightColor: params.highlightColor,
      });
      window.getSelection()?.removeAllRanges();
      setHighlightPopover(null);
      setHighlightMode(false);
      setShowNotes(true);
    },
    [addNote, currentPage]
  );

  // Handle clicking an existing highlight to show delete popover
  const handleHighlightClick = useCallback((highlightId: string, position: { x: number; y: number }) => {
    const note = notes.find(n => n.id === highlightId);
    if (!note) return;
    const containerRect = bookContainerRef.current?.getBoundingClientRect();
    if (!containerRect) return;
    setDeletePopover({
      noteId: note.id,
      text: note.highlight_text || "",
      note: note.note_text || "",
      color: note.highlight_color || "#fde68a",
      position: {
        x: position.x - containerRect.left,
        y: position.y - containerRect.top,
      },
    });
  }, [notes]);

  const handleFlip = useCallback((pageIndex: number) => {
    setCurrentPage(pageIndex);
    setDeletePopover(null);
    onPageChange?.(pageIndex);
  }, [onPageChange]);

  const goToPage = useCallback((page: number) => {
    flipBookRef.current?.turnToPage(page);
  }, []);

  const flipNext = useCallback(() => {
    flipBookRef.current?.flipNext();
  }, []);

  const flipPrev = useCallback(() => {
    flipBookRef.current?.flipPrev();
  }, []);

  // Zoom handlers
  const ZOOM_MIN = 0.5;
  const ZOOM_MAX = 2.5;
  const ZOOM_STEP = 0.25;
  const handleZoomIn = useCallback(() => setZoomLevel(z => Math.min(z + ZOOM_STEP, ZOOM_MAX)), []);
  const handleZoomOut = useCallback(() => setZoomLevel(z => Math.max(z - ZOOM_STEP, ZOOM_MIN)), []);
  const handleZoomReset = useCallback(() => setZoomLevel(1), []);

  // Keyboard nav
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isEditable = (e.target as HTMLElement)?.isContentEditable;
      if (tag === "INPUT" || tag === "TEXTAREA" || isEditable) return;
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); flipNext(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); flipPrev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [flipNext, flipPrev]);

  // Ctrl+wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (e.deltaY < 0) handleZoomIn();
      else handleZoomOut();
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [handleZoomIn, handleZoomOut]);

  // Fullscreen
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Anti-print CSS injection for protected public ebooks
  useEffect(() => {
    if (!protectionEnabled) return;
    const style = document.createElement("style");
    style.id = "ebook-print-protection";
    style.textContent = `@media print { .ebook-protected-container, .ebook-protected-container * { display: none !important; visibility: hidden !important; } }`;
    document.head.appendChild(style);
    return () => { style.remove(); };
  }, [protectionEnabled]);

  // Anti-keyboard shortcuts (PrintScreen, Ctrl+P) for protected ebooks
  useEffect(() => {
    if (!protectionEnabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") { e.preventDefault(); }
      if ((e.ctrlKey || e.metaKey) && e.key === "p") { e.preventDefault(); }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [protectionEnabled]);

  if (compact) {
    return <CompactReader pages={pages} />;
  }

  // Determine spread display for toolbar
  const rightPage = Math.min(currentPage + 1, pages.length - 1);

  const pageHeight = isFullscreen ? "h-[calc(100vh-48px)]" : "h-[85vh] max-h-[780px]";

  // Protection event handlers
  const protectionHandlers = protectionEnabled ? {
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
  } : {};


  return (
    <div
      ref={containerRef}
      className={`flex flex-col group ${highlightMode ? "highlight-mode-active" : ""} ${protectionEnabled ? "ebook-protected-container" : ""} ${isFullscreen ? "bg-slate-950 h-screen" : "bg-slate-900/95 rounded-xl overflow-hidden shadow-2xl h-[92vh]"}`}
      style={{
        ...buildStyleVars(styleTokens),
        ...(protectionEnabled && !highlightMode ? { userSelect: "none", WebkitUserSelect: "none" } as React.CSSProperties : {}),
        ...(highlightMode ? { userSelect: "text", WebkitUserSelect: "text" } as React.CSSProperties : {}),
      }}
      {...protectionHandlers}
    >
      {/* Main viewer */}
      <div className={`flex-1 flex overflow-hidden ${isFullscreen ? "p-2" : "p-4"}`}>
        <div className={`flex-1 flex items-center justify-center ${zoomLevel > 1 ? "overflow-auto" : "overflow-hidden"}`}>
          <div
            className="relative flex gap-1"
            ref={bookContainerRef}
            style={{
              cursor: magnifyMode ? 'crosshair' : highlightMode ? 'text' : 'none',
              transform: zoomLevel !== 1 ? `scale(${zoomLevel})` : undefined,
              transformOrigin: 'center center',
              transition: 'transform 0.2s ease',
            }}
            onMouseUp={handleMouseUp}
          >
            {/* Animated hand cursor — hidden in highlight/magnify mode */}
            {!highlightMode && !magnifyMode && <AnimatedHandCursor containerRef={bookContainerRef as never} />}

            {/* Zoom lens */}
            <FlipbookZoomLens containerRef={bookContainerRef as never} active={magnifyMode} />
            {/* Watermark overlay */}
            {protectionEnabled && (
              <FlipbookWatermark text={watermarkText} />
            )}

            {/* Highlight popover */}
            {highlightPopover && (
              <FlipbookHighlightPopover
                selectedText={highlightPopover.text}
                position={highlightPopover.position}
                onHighlight={handleCreateHighlight}
                onClose={() => {
                  setHighlightPopover(null);
                  window.getSelection()?.removeAllRanges();
                }}
              />
            )}

            {showThumbnails && (
              <div className="w-24 mr-4 overflow-y-auto max-h-[780px] space-y-2 scrollbar-thin pr-1">
                {pages.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => goToPage(i)}
                    className={`relative w-full aspect-[3/4] rounded-xs border-2 transition-all text-[6px] flex items-center justify-center overflow-hidden ${
                      i === currentPage || i === rightPage
                        ? "shadow-lg bg-white"
                        : "border-white/10 bg-white/5 hover:border-white/30"
                    }`}
                    style={i === currentPage || i === rightPage ? { borderColor: 'var(--ebook-accent, #d4a574)', boxShadow: `0 10px 15px -3px color-mix(in srgb, var(--ebook-accent, #d4a574) 20%, transparent)` } : undefined}
                  >
                    <span className={`font-mono ${i === currentPage || i === rightPage ? "text-slate-800" : "text-white/40"}`}>
                      {i + 1}
                    </span>
                    {pagesWithNotes.has(i) && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Page Flip Book */}
            <PageFlipBook
              ref={flipBookRef}
              pages={pages}
              onFlip={handleFlip}
              pageHeight={pageHeight}
              isFullscreen={isFullscreen}
              onGoToPage={goToPage}
              highlightMode={highlightMode}
              highlightsMap={highlightsMap}
              onHighlightClick={handleHighlightClick}
            />

            {/* Delete highlight popover */}
            {deletePopover && (
              <div
                className="absolute z-50 bg-slate-800 border border-white/20 rounded-lg shadow-2xl p-3 min-w-[220px] max-w-[300px]"
                style={{
                  left: `${deletePopover.position.x}px`,
                  top: `${deletePopover.position.y}px`,
                  transform: "translate(-50%, 8px)",
                  pointerEvents: "auto",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-white/80">Sublinhado</span>
                  <Button variant="ghost" size="icon" className="h-5 w-5 text-white/40 hover:text-white" onClick={() => setDeletePopover(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                <div className="text-[11px] bg-white/5 rounded-xs px-2 py-1.5 mb-2 line-clamp-2 italic" style={{ color: deletePopover.color, borderLeft: `3px solid ${deletePopover.color}` }}>
                  "{deletePopover.text}"
                </div>
                {deletePopover.note && !deletePopover.note.startsWith("Sublinhado:") && (
                  <div className="text-[10px] text-white/50 mb-2 line-clamp-2">
                    📝 {deletePopover.note}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="flex-1 h-7 text-xs text-white/60 hover:text-white"
                    onClick={() => setDeletePopover(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 h-7 text-xs bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/20"
                    onClick={() => {
                      deleteNote.mutate(deletePopover.noteId);
                      setDeletePopover(null);
                    }}
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Eliminar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Notes Panel */}
        {hasNotesFeature && showNotes && (
          <EbookNotesPanel
            notes={notes}
            currentPage={currentPage}
            totalPages={pages.length}
            onAddNote={(params) => addNote.mutate(params)}
            onDeleteNote={(id) => deleteNote.mutate(id)}
            onGoToPage={goToPage}
            onClose={() => setShowNotes(false)}
            isAdding={addNote.isPending}
          />
        )}


        {/* CTA Overlay — end position, shown near last pages */}
        {ctas.length > 0 && ebookId && workspaceId && currentPage >= pages.length - 3 && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 w-full max-w-md">
            <EbookCtaOverlay
              ctas={ctas}
              position="end"
              ebookId={ebookId}
              workspaceId={workspaceId}
              viewId={trackingViewId}
              contactId={contactId}
            />
          </div>
        )}

        {/* Read tracking */}
        {trackingViewId && ebookId && workspaceId && (
          <EbookReadTracker
            ebookId={ebookId}
            workspaceId={workspaceId}
            viewId={trackingViewId}
            currentPage={currentPage}
            totalPages={pages.length}
            contactId={contactId}
            leadId={leadId}
          />
        )}
      </div>

      {/* Toolbar */}
      <FlipbookToolbar
        currentPage={currentPage}
        totalPages={pages.length}
        onPrev={flipPrev}
        onNext={flipNext}
        onGoTo={goToPage}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onToggleThumbnails={() => setShowThumbnails(s => !s)}
        showThumbnails={showThumbnails}
        spreadMode
        rightPage={rightPage}
        onPrint={protectionEnabled ? undefined : () => window.print()}
        onToggleNotes={hasNotesFeature ? () => setShowNotes(s => !s) : undefined}
        showNotes={showNotes}
        notesCount={notes.length}
        highlightMode={highlightMode}
        onToggleHighlightMode={hasNotesFeature ? () => { setHighlightMode(m => !m); setMagnifyMode(false); } : undefined}
        magnifyMode={magnifyMode}
        onToggleMagnify={() => { setMagnifyMode(m => !m); setHighlightMode(false); }}
        zoomLevel={zoomLevel}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
      />
    </div>
  );
}
