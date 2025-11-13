module.exports = {
  root: true,
  env: {
    node: true,
    es2023: true,
    jest: true
  },
  extends: [
    'standard',
    'plugin:import/errors',
    'plugin:import/warnings',
    'plugin:n/recommended',
    'plugin:promise/recommended',
    'prettier'
  ],
  parser: '@babel/eslint-parser',
  parserOptions: {
    requireConfigFile: false,
    babelOptions: {
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }]
      ]
    }
  },
  rules: {
    'no-console': 'off',
    'import/extensions': ['error', 'ignorePackages', { js: 'always' }],
    'n/no-process-exit': 'off'
  },
  overrides: [
    {
      files: ['src/tests/**/*.js'],
      rules: {
        'n/no-unpublished-import': 'off'
      }
    }
  ],
  ignorePatterns: ['dist', 'coverage', 'node_modules']
};
