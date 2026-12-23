const babel = require('rollup-plugin-babel');
const { minifySync } = require('@swc/core');

module.exports = config => {
  const { input, fileName, name } = config;
  return {
    input: {
      input,
      external: [
        'dateio',
      ],
      plugins: [
        babel({
          exclude: 'node_modules/**',
        }),
        {
          name: 'swc',
          renderChunk(code) {
            return { code: minifySync(code, { compress: true, mangle: true }).code };
          },
        },
      ],
    },
    output: {
      file: fileName,
      format: 'umd',
      name: name || 'dateio',
      globals: {
        dateio: 'dateio',
      },
    },
  };
};
