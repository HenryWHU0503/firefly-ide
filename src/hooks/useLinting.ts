import { useMemo } from 'react';
import { linter } from '@codemirror/lint';
import { LanguageType } from '@/utils/fileHelpers';
import { lintContent } from '@/utils/diagnostics';

export function useLinting(language: LanguageType) {
  return useMemo(
    () => [linter((view) => lintContent(language, view.state.doc.toString()), { delay: 500 })],
    [language],
  );
}
