import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import type { Extension } from '@codemirror/state';

/**
 * Warm editor themes following the Cursor DESIGN.md palette (see /DESIGN.md):
 * cream canvas + warm ink in light mode, warm charcoal in dark mode,
 * orange as the single accent, pastel timeline hues for syntax.
 */
const lightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#cf2d56' },
  { tag: [tags.string, tags.special(tags.string)], color: '#1f8a65' },
  { tag: [tags.number, tags.bool, tags.null], color: '#c08532' },
  { tag: tags.comment, color: '#a09c92', fontStyle: 'italic' },
  { tag: [tags.tagName, tags.angleBracket], color: '#d04200' },
  { tag: tags.attributeName, color: '#8a6d1f' },
  { tag: [tags.propertyName, tags.definition(tags.propertyName)], color: '#3f6d9e' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#6d4fa1' },
  { tag: [tags.typeName, tags.className], color: '#9a5b13' },
  { tag: [tags.operator, tags.punctuation], color: '#807d72' },
  { tag: tags.heading, color: '#26251e', fontWeight: 'bold' },
  { tag: tags.link, color: '#d04200', textDecoration: 'underline' },
]);

const darkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#e58bb1' },
  { tag: [tags.string, tags.special(tags.string)], color: '#9fc9a2' },
  { tag: [tags.number, tags.bool, tags.null], color: '#dfa88f' },
  { tag: tags.comment, color: '#807d72', fontStyle: 'italic' },
  { tag: [tags.tagName, tags.angleBracket], color: '#ff7a3c' },
  { tag: tags.attributeName, color: '#e3c878' },
  { tag: [tags.propertyName, tags.definition(tags.propertyName)], color: '#9fbbe0' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#c0a8dd' },
  { tag: [tags.typeName, tags.className], color: '#e0b184' },
  { tag: [tags.operator, tags.punctuation], color: '#a09c92' },
  { tag: tags.heading, color: '#eceade', fontWeight: 'bold' },
  { tag: tags.link, color: '#ff7a3c', textDecoration: 'underline' },
]);

export const warmLightTheme: Extension = [
  EditorView.theme(
    {
      '&': { backgroundColor: '#fafaf7', color: '#26251e' },
      '.cm-content': { caretColor: '#f54e00' },
      '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#f54e00' },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: 'rgba(245, 78, 0, 0.14)',
      },
      '.cm-gutters': { backgroundColor: '#fafaf7', color: '#a09c92', borderRight: '1px solid #efeee8' },
      '.cm-activeLine': { backgroundColor: 'rgba(38, 37, 30, 0.035)' },
      '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#26251e' },
      '.cm-matchingBracket': { backgroundColor: 'rgba(245, 78, 0, 0.18)', outline: 'none' },
      '.cm-tooltip': {
        backgroundColor: '#ffffff',
        border: '1px solid #e6e5e0',
        borderRadius: '12px',
        boxShadow: '0 8px 30px rgba(38, 37, 30, 0.10)',
        color: '#26251e',
      },
      '.cm-tooltip-autocomplete ul li[aria-selected]': {
        backgroundColor: '#efeee8',
        color: '#26251e',
      },
    },
    { dark: false },
  ),
  syntaxHighlighting(lightHighlight),
];

export const warmDarkTheme: Extension = [
  EditorView.theme(
    {
      '&': { backgroundColor: '#1e1d18', color: '#eceade' },
      '.cm-content': { caretColor: '#ff7a3c' },
      '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ff7a3c' },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: 'rgba(255, 122, 60, 0.20)',
      },
      '.cm-gutters': { backgroundColor: '#1e1d18', color: '#6f6c60', borderRight: '1px solid #2c2b24' },
      '.cm-activeLine': { backgroundColor: 'rgba(236, 234, 222, 0.04)' },
      '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#eceade' },
      '.cm-matchingBracket': { backgroundColor: 'rgba(255, 122, 60, 0.25)', outline: 'none' },
      '.cm-tooltip': {
        backgroundColor: '#26251e',
        border: '1px solid #35342c',
        borderRadius: '12px',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
        color: '#eceade',
      },
      '.cm-tooltip-autocomplete ul li[aria-selected]': {
        backgroundColor: 'rgba(236, 234, 222, 0.10)',
        color: '#eceade',
      },
    },
    { dark: true },
  ),
  syntaxHighlighting(darkHighlight),
];
