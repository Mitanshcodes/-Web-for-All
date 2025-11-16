// Web-for-All Build Script
// Uses ESBuild to bundle popup.js and animations.js for Manifest v3 compatibility

const esbuild = require('esbuild');
const path = require('path');

const isWatchMode = process.argv.includes('--watch');

// Build configuration for popup script
const popupConfig = {
  entryPoints: [path.join(__dirname, 'popup.js')],
  bundle: true,
  outfile: path.join(__dirname, 'popup.bundle.js'),
  format: 'iife',
  platform: 'browser',
  target: ['chrome100'],
  minify: false,
  sourcemap: false,
  logLevel: 'info'
};

// Build configuration for animations
const animationsConfig = {
  entryPoints: [path.join(__dirname, 'animations.js')],
  bundle: true,
  outfile: path.join(__dirname, 'animations.bundle.js'),
  format: 'iife',
  platform: 'browser',
  target: ['chrome100'],
  minify: false,
  sourcemap: false,
  logLevel: 'info'
};

async function build() {
  try {
    console.log('🔨 Building Web-for-All extension...\n');
    
    // Build popup script
    console.log('📦 Bundling popup.js...');
    await esbuild.build(popupConfig);
    console.log('✅ popup.bundle.js created\n');
    
    // Build animations
    console.log('📦 Bundling animations.js...');
    await esbuild.build(animationsConfig);
    console.log('✅ animations.bundle.js created\n');
    
    console.log('🎉 Build completed successfully!');
  } catch (error) {
    console.error('❌ Build failed:', error);
    process.exit(1);
  }
}

async function watch() {
  try {
    console.log('👀 Starting watch mode...\n');
    
    // Watch popup script
    const popupContext = await esbuild.context(popupConfig);
    await popupContext.watch();
    console.log('👁️  Watching popup.js for changes...');
    
    // Watch animations
    const animationsContext = await esbuild.context(animationsConfig);
    await animationsContext.watch();
    console.log('👁️  Watching animations.js for changes...');
    
    console.log('\n✨ Watch mode active. Press Ctrl+C to stop.\n');
  } catch (error) {
    console.error('❌ Watch mode failed:', error);
    process.exit(1);
  }
}

// Run build or watch based on arguments
if (isWatchMode) {
  watch();
} else {
  build();
}
