import { X, Type } from 'lucide-react';
import { useThemeStore } from '@/hooks/useThemeStore';
import type { ThemeMode } from '@/utils/storage';
import { CODE_FONTS, fontStack, loadCodeFont } from '@/utils/fonts';
import { Check } from 'lucide-react';
import Switch from './Switch';
import { useT, type Lang } from '@/utils/i18n';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const {
    themeMode, setThemeMode, fontSize, setFontSize,
    tabSize, setTabSize, wordWrap, setWordWrap, autoPreview, setAutoPreview, minimap, setMinimap,
    fontFamily, setFontFamily, fontWeight, setFontWeight,
    githubToken, githubRepo, aiEndpoint, aiKey, aiModel, setSetting, ligatures, lineHeight,
    language, animations,
  } = useThemeStore();
  const t = useT();

  if (!isOpen) return null;

  const segBtn = (active: boolean) =>
    [
      'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      active
        ? 'bg-[#26251e] text-[#f7f7f4] dark:bg-[#eceade] dark:text-[#26251e]'
        : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-white/5 dark:text-stone-300 dark:hover:bg-white/10',
    ].join(' ');

  const toggleRow = (label: string, desc: string, value: boolean, onChange: (v: boolean) => void) => (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-stone-400">{desc}</p>
      </div>
      <Switch checked={value} onChange={onChange} label={label} />
    </div>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t('settings')}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('settings')}</h2>
          <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-white/5" aria-label={t('closeSettings')}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <p className="mb-2 text-sm font-medium">{t('appearance')}</p>
            <div className="flex gap-2">
              {([['system', t('system')], ['light', t('light')], ['dark', t('dark')]] as [ThemeMode, string][]).map(([mode, label]) => (
                <button key={mode} onClick={() => setThemeMode(mode)} className={segBtn(themeMode === mode)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">{t('language')}</p>
            <div className="flex gap-2">
              {([['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['en', 'English']] as [Lang, string][]).map(([lang, label]) => (
                <button key={lang} onClick={() => setSetting({ language: lang })} className={segBtn(language === lang)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2">
              <Type size={16} className="text-[var(--volc-blue)] dark:text-[var(--volc-cyan)]" />
              <span className="text-sm font-medium">{t('fontSize')}</span>
              <span className="ml-auto text-xs text-stone-400">{fontSize}px</span>
            </div>
            <input
              type="range" min={12} max={22} step={1} value={fontSize}
              onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-stone-200 accent-[var(--volc-blue)] dark:bg-stone-700 dark:accent-[var(--volc-cyan)]"
              aria-label={t('fontSize')}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2">
              <Type size={16} className="text-[var(--volc-blue)] dark:text-[var(--volc-cyan)]" />
              <span className="text-sm font-medium">{t('codeFont')}</span>
              <span className="ml-auto text-xs text-stone-400">{t('fontNote')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CODE_FONTS.map((font) => (
                <button
                  key={font.id}
                  onClick={() => setFontFamily(font.id)}
                  onMouseEnter={() => loadCodeFont(font.id)}
                  className={[
                    'rounded-xl border p-3 text-left transition active:scale-[0.98]',
                    fontFamily === font.id
                      ? 'border-[var(--volc-blue)] bg-[#fff4ec] dark:border-[var(--volc-cyan)] dark:bg-white/10'
                      : 'border-[var(--volc-border-light)] hover:border-[#cfcdc4] dark:border-[var(--volc-border-dark)] dark:hover:bg-white/5',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-1 text-[13px] font-medium">
                    {font.id === 'system' ? (language === 'en' ? 'System Mono' : language === 'zh-Hant' ? '系統等寬' : font.name) : font.name}
                    {fontFamily === font.id && <Check size={13} className="text-[var(--volc-blue)]" />}
                  </span>
                  <span
                    className="mt-1 block truncate text-[13px] text-stone-500 dark:text-stone-400"
                    style={{ fontFamily: fontStack(font.id), fontWeight }}
                  >
                    {'const 萤火 = () => 0O1lI;'}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-stone-400">{language === 'en' ? font.noteEn : language === 'zh-Hant' ? font.noteHant : font.note}</span>
                </button>
              ))}
            </div>
            <div
              className="mt-3 rounded-xl bg-[#26251e] px-4 py-3 text-[13px] leading-relaxed text-[#eceade]"
              style={{ fontFamily: fontStack(fontFamily), fontWeight, fontSize }}
            >
              <span className="text-[#e58bb1]">function</span>{' '}
              <span className="text-[#c0a8dd]">萤火</span>() {'{'}
              <br />{'  '}<span className="text-[#e58bb1]">return</span>{' '}
              <span className="text-[#9fc9a2]">'手机里的一点光'</span>; {'// '}{fontWeight}
              <br />{'}'}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-sm font-medium">{t('fontWeight')}</span>
              <span className="ml-auto text-xs text-stone-400">{fontWeight}</span>
            </div>
            <input
              type="range" min={300} max={700} step={100} value={fontWeight}
              onChange={(e) => setFontWeight(parseInt(e.target.value, 10))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-stone-200 accent-[var(--volc-blue)] dark:bg-stone-700 dark:accent-[var(--volc-cyan)]"
              aria-label={t('fontWeight')}
            />
            <div className="mt-1 flex justify-between text-[11px] text-stone-400">
              <span>300 {t('thin')}</span><span>400 {t('regular')}</span><span>500 {t('medium')}</span><span>600 {t('semibold')}</span><span>700 {t('bold')}</span>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">{t('indent')}</p>
            <div className="flex gap-2">
              {[2, 4].map((n) => (
                <button key={n} onClick={() => setTabSize(n)} className={segBtn(tabSize === n)}>{n} {t('spaces')}</button>
              ))}
            </div>
          </div>

          {toggleRow(t('wordWrap'), t('wordWrapDesc'), wordWrap, setWordWrap)}
          {toggleRow(t('autoPreview'), t('autoPreviewDesc'), autoPreview, setAutoPreview)}
          {toggleRow(t('minimap'), t('minimapDesc'), minimap, setMinimap)}
          {toggleRow(t('ligatures'), t('ligaturesDesc'), ligatures, (v) => setSetting({ ligatures: v }))}
          {toggleRow(t('animations'), t('animationsDesc'), animations, (v) => setSetting({ animations: v }))}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-sm font-medium">{t('lineHeight')}</span>
              <span className="ml-auto text-xs text-stone-400">{lineHeight.toFixed(2)}</span>
            </div>
            <input
              type="range" min={1.3} max={2} step={0.05} value={lineHeight}
              onChange={(e) => setSetting({ lineHeight: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-stone-200 accent-[var(--volc-blue)] dark:bg-stone-700 dark:accent-[var(--volc-cyan)]"
              aria-label={t('lineHeight')}
            />
          </div>

          <div className="space-y-3 border-t border-[var(--volc-border-light)] pt-5 dark:border-[var(--volc-border-dark)]">
            <p className="text-sm font-medium">{t('githubPush')}</p>
            <p className="text-xs text-stone-400">{t('githubPushDesc')}</p>
            <input
              value={githubRepo}
              onChange={(e) => setSetting({ githubRepo: e.target.value })}
              placeholder="owner/repo，如 HenryWHU0503/firefly-ide"
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)]"
            />
            <input
              type="password"
              value={githubToken}
              onChange={(e) => setSetting({ githubToken: e.target.value })}
              placeholder="GitHub token（github_pat_…）"
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)]"
            />
          </div>

          <div className="space-y-3 border-t border-[var(--volc-border-light)] pt-5 dark:border-[var(--volc-border-dark)]">
            <p className="text-sm font-medium">{t('aiComplete')}</p>
            <p className="text-xs text-stone-400">{t('aiCompleteDesc')}</p>
            <input
              value={aiEndpoint}
              onChange={(e) => setSetting({ aiEndpoint: e.target.value })}
              placeholder={t('aiEndpointPh')}
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)]"
            />
            <input
              type="password"
              value={aiKey}
              onChange={(e) => setSetting({ aiKey: e.target.value })}
              placeholder="API key"
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)]"
            />
            <input
              value={aiModel}
              onChange={(e) => setSetting({ aiModel: e.target.value })}
              placeholder={t('aiModelPh')}
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)]"
            />
          </div>

        </div>

        <div className="mt-8 border-t border-[var(--volc-border-light)] pt-6 dark:border-[var(--volc-border-dark)]">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#26251e] dark:bg-[#eceade]">
              <span className="firefly-dot h-2.5 w-2.5 rounded-full bg-[#ff7a3c]" />
            </span>
            <div>
              <p className="text-base font-semibold">{t('about')}</p>
              <p className="text-xs text-stone-400">{t('tagline')} · {t('version')} 1.0.0</p>
            </div>
          </div>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
            <p>{t('aboutP1')}</p>
            <p>{t('aboutP2')}</p>
            <p className="font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">{t('aboutCan')}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t('aboutF1')}</li>
              <li>{t('aboutF2')}</li>
              <li>{t('aboutF3')}</li>
              <li>{t('aboutF4')}</li>
              <li>{t('aboutF5')}</li>
              <li>{t('aboutF6')}</li>
            </ul>
            <p className="font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">{t('aboutData')}</p>
            <p>{t('aboutDataP')}</p>
            <p className="font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">{t('aboutTech')}</p>
            <p>{t('aboutTechP')}</p>
            <p>
              GitHub：{' '}
              <a href="https://github.com/HenryWHU0503/firefly-ide" target="_blank" rel="noopener noreferrer" className="font-mono text-[13px] text-[var(--volc-blue)] underline-offset-2 hover:underline dark:text-[var(--volc-cyan)]">
                HenryWHU0503/firefly-ide
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
