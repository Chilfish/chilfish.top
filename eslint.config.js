import antfu from '@antfu/eslint-config'

export default antfu({
  react: true,
  astro: true,
  markdown: false,
  ignores: ['.commandcode/**', 'temp/**'],
  formatters: {
    css: false,
    markdown: true,
    astro: false,
  },
  rules: {
    'no-console': 'off',
    'no-alert': 'off',
    'no-confirm': 'off',
    'node/prefer-global/process': 'off',
    'antfu/no-top-level-await': 'off',
    'unused-imports/no-unused-vars': 'warn',
  },
}, {
  // coss-ui 组件同时导出变体定义与组件，属于 vendored 代码
  files: ['src/components/ui/**/*.tsx'],
  rules: {
    'react-refresh/only-export-components': 'off',
  },
})
