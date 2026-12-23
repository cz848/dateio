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
        {
          name: 'swc',
          renderChunk(code) {
            return { code: minifySync(code, { compress: true, mangle: true, module: true }).code };
          },
        },
      ],
    },
    output: {
      file: fileName,
      format: 'es',
      name: name || 'dateio',
      globals: {
        dateio: 'dateio',
      },
    },
  };
};
