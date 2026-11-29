import { readFileSync } from 'node:fs'

// The published roles are the source of truth; don't maintain a second list here.
const globals = readFileSync(new URL('./styles/globals.css', import.meta.url), 'utf8')
const roles = (pattern) => Array.from(globals.matchAll(pattern), ([, name]) => `var(${name})`)
const typeSizes = roles(/^\s*(--type-[a-z-]+):/gm)
const textColors = roles(/^\s*(--text(?:-[a-z-]+)?):/gm)

/** @type {import('stylelint').Config} */
export default {
  overrides: [
    { files: ['styles/globals.css'], rules: { 'property-disallowed-list': null } },
    {
      files: ['**/*.module.css'],
      rules: {
        'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
        'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
      },
    },
  ],
  extends: ['stylelint-config-recommended'],
  rules: {
    'declaration-property-value-allowed-list': [
      {
        'font-size': ['inherit', ...typeSizes],
        font: ['inherit'],
        // Other namespaces belong to contextual palettes, e.g. a project's --project-accent.
        color: ['inherit', /^currentcolor$/i, ...textColors, /^var\(--(?!text\b)[\w-]+\)$/],
      },
      { message: 'Inherit typography or use a published role from styles/globals.css; keep contextual ink local.' },
    ],
    'property-disallowed-list': ['/^--type-/', '/^--text(?:-|$)/'],
    'at-rule-no-unknown': [true, { ignoreAtRules: ['extends'] }],
    'font-family-no-duplicate-names': true,
    'font-family-no-missing-generic-family-keyword': true,
    'function-calc-no-unspaced-operator': true,
    'function-linear-gradient-no-nonstandard-direction': true,
    'keyframe-declaration-no-important': true,
    'media-feature-name-no-unknown': true,
    'no-descending-specificity': true,
    'no-duplicate-at-import-rules': true,
    'no-duplicate-selectors': true,
    'no-empty-source': null,
    'no-invalid-double-slash-comments': true,
    'property-no-unknown': true,
    'color-no-invalid-hex': true,
    'color-named': 'never',
    'color-hex-length': 'long',
    'color-no-hex': null,
    'selector-pseudo-class-no-unknown': true,
    'selector-pseudo-element-no-unknown': true,
    'selector-type-no-unknown': true,
    'string-no-newline': true,
    'unit-no-unknown': true,
    'block-no-empty': null,
    'font-weight-notation': 'named-where-possible',
    'font-family-name-quotes': 'always-unless-keyword',
    'value-no-vendor-prefix': true,
    'shorthand-property-no-redundant-values': true,
    'number-max-precision': 3,
    'unit-allowed-list': ['px', '%', 's', 'ms', 'fr', 'rem', 'em', 'ch', 'vw', 'vh', 'cqw', 'deg'],
    'nesting-selector-no-missing-scoping-root': null,
  },
}
