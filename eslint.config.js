import tseslint from 'typescript-eslint';

// Sim folders must stay free of three.js, the DOM and non-deterministic time/randomness (ARCHITECTURE §4).
const simBans = {
  'no-restricted-imports': ['error', { patterns: [{ group: ['three', 'three/*'], message: 'Sim code must not import three.js' }] }],
  'no-restricted-globals': ['error', 'window', 'document', 'performance'],
  'no-restricted-properties': ['error',
    { object: 'Math', property: 'random', message: 'Use the seeded RNG in core/rng' },
    { object: 'Date', property: 'now', message: 'The sim must not read the wall clock' }],
};

export default tseslint.config(
  ...tseslint.configs.recommended,
  { files: ['src/core/**', 'src/world/**', 'src/systems/**', 'src/save/**', 'src/data/**'], rules: simBans },
);
