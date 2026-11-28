import tseslint from 'typescript-eslint';

// Sim folders must stay free of three.js, the DOM, the render/ui/input layers and non-deterministic
// time/randomness (ARCHITECTURE §4, ADR-002). content/ is authored data the sim imports, so it gets the same bans.
const simBans = {
  'no-restricted-imports': ['error', {
    patterns: [
      { group: ['three', 'three/*'], message: 'Sim code must not import three.js' },
      { group: ['**/render/**', '**/render', '**/ui/**', '**/ui', '**/input/**', '**/input', '**/debug/**', '**/debug'], message: 'Sim code must not import render, ui, input or debug (they pull in three.js / the DOM)' },
    ],
  }],
  'no-restricted-globals': ['error', 'window', 'document', 'performance', 'crypto', 'navigator', 'requestAnimationFrame', 'setTimeout', 'setInterval'],
  'no-restricted-properties': ['error',
    { object: 'Math', property: 'random', message: 'Use the seeded RNG in core/rng' },
    { object: 'Date', property: 'now', message: 'The sim must not read the wall clock' },
    { object: 'globalThis', property: 'performance', message: 'The sim must not read the wall clock' },
    { object: 'globalThis', property: 'crypto', message: 'Use the seeded RNG in core/rng' },
    { object: 'globalThis', property: 'Date', message: 'The sim must not read the wall clock' }],
  'no-restricted-syntax': ['error',
    { selector: "NewExpression[callee.name='Date']", message: 'The sim must not read the wall clock' },
    { selector: "CallExpression[callee.name='Date']", message: 'The sim must not read the wall clock' }],
};

export default tseslint.config(
  ...tseslint.configs.recommended,
  { files: ['src/core/**', 'src/world/**', 'src/systems/**', 'src/save/**', 'src/data/**', 'content/**/*.ts'], rules: simBans },
);
