import { useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Download, ListTree } from 'lucide-react';
import html2pdf from 'html2pdf.js';
import { collectHeadings, createMarkdownComponents, createSlugger, DEFAULT_MANUAL_CONTENT } from '../../utils/markdown.jsx';
import { useTranslation } from '../../context/PreferencesContext.jsx';

const ManualPage = () => {
  const manualRef = useRef(null);
  const { t } = useTranslation();
  const content = DEFAULT_MANUAL_CONTENT;

  const slugger = useMemo(() => createSlugger(content), [content]);
  const markdownComponents = useMemo(() => createMarkdownComponents(slugger), [slugger]);
  const toc = useMemo(() => collectHeadings(content, [2]), [content]);

  const exportPdf = () => {
    if (!manualRef.current) return;
    html2pdf()
      .set({
        margin: 12,
        filename: `manual-${Date.now()}.pdf`,
        html2canvas: { scale: 2 }
      })
      .from(manualRef.current)
      .save();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">{t('manual.title')}</h1>
          <p className="text-xs text-slate-400">{t('manual.description')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportPdf}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            {t('manual.actions.export')}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-[28px] border border-white/10 bg-slate-900/70 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ListTree className="h-4 w-4 text-[var(--accent)]" />
            {t('manual.contents')}
          </div>
          <nav className="mt-4 space-y-2 text-sm text-slate-300">
            {toc.length ? (
              toc.map((item) => (
                <a key={item.id} href={`#${item.id}`} className="block rounded-xl px-3 py-1 transition hover:bg-white/5">
                  {item.text}
                </a>
              ))
            ) : (
              <span className="block rounded-xl px-3 py-2 text-xs text-slate-500">{t('manual.emptyToc')}</span>
            )}
          </nav>
        </aside>

        <article
          ref={manualRef}
          className="rounded-[32px] border border-white/10 bg-slate-900/70 p-8 leading-relaxed text-slate-200"
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {content}
          </ReactMarkdown>
        </article>
      </div>
    </div>
  );
};

export default ManualPage;
