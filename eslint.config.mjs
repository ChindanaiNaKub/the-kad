import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores(['.next/**', 'out/**', 'next-env.d.ts']),
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: 'JSXAttribute[name.name="style"]', message: 'Use Tailwind or a stylesheet for styling.' },
        { selector: 'MemberExpression[property.name="style"]', message: 'Use classes instead of inline styles.' },
        { selector: 'JSXOpeningElement[name.name="style"]', message: 'Use a stylesheet instead of an inline style block.' },
        { selector: 'CallExpression[callee.property.name="setAttribute"][arguments.0.value="style"]', message: 'Use classes instead of inline styles.' }
      ]
    }
  },
]);
