// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/app-text.tsx'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'JSXOpeningElement:has(JSXAttribute[name.name="accessibilityRole"][value.value="header"]) > JSXAttribute[name.name="numberOfLines"]',
        message: 'Let headings wrap instead of applying a line limit.',
      }],
      'no-restricted-imports': ['error', {
        paths: [{
          name: 'react-native',
          importNames: ['Text'],
          message: 'Use AppText for visible text so Android line breaking and flexible text bounds apply consistently.',
        }],
      }],
    },
  },
]);
