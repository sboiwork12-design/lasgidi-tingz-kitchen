require('esbuild').build({
  entryPoints: ['mount.tsx'],
  bundle: true,
  outfile: 'react-bundle.js',
  format: 'iife',
  alias: {
    '@': '.'
  }
}).catch(() => process.exit(1))
