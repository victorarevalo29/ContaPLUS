export default {
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]sx?$': ['babel-jest', { configFile: './babel.config.cjs' }]
  },
  roots: ['<rootDir>/src/tests'],
  testTimeout: 30000,
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/server.js'
  ]
};
