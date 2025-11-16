# # Web-for-All

**Advanced Accessibility Scanner for Chrome**

Web-for-All is a Chrome extension that helps developers build more accessible websites by providing real-time, actionable insights on accessibility issues. It scans web pages for compliance with ADA and WCAG 2.1 standards and highlights problematic elements directly in the browser.

## ✨ Features

- **Comprehensive Accessibility Audits** - Scans for issues across 7 key categories:
  - 🖼️ Image alternative text
  - 🎨 Color contrast ratios
  - ⌨️ Keyboard navigation
  - 📝 Form accessibility
  - 🏗️ Semantic HTML structure
  - 🎥 Media captions
  - 📱 Viewport and zoom settings

- **Real-Time Visual Feedback** - Highlights accessibility violations directly on the page

- **AI-Powered Explanations** - Get detailed fix recommendations powered by OpenAI

- **Compliance Scoring** - Instant WCAG compliance ratings (A, AA, AAA)

- **Smart Filtering** - Filter by category, severity, or auto-fixable issues

- **Export Reports** - Generate PDF reports for documentation and team collaboration

## 🚀 Installation

### From Source

1. Clone this repository:
   ```bash
   git clone https://github.com/Mitanshcodes/-Web-for-All.git
   cd -Web-for-All
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load in Chrome:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the extension directory

## 🛠️ Development

### Prerequisites

- Node.js 16+ and npm
- Chrome browser

### Build Commands

```bash
# Build once
npm run build

# Watch mode (auto-rebuild on changes)
npm run watch
```

### Project Structure

```
Web-for-All/
├── manifest.json           # Extension manifest
├── background.js          # Service worker with AI integration
├── content.js             # Page accessibility scanner
├── popup.html             # Extension popup UI
├── popup.js               # Popup logic and state management
├── animations.js          # Motion.js animation utilities
├── styles.css             # Extension styles
├── build.js               # ESBuild configuration
├── package.json           # Dependencies
└── assets/
    └── icons/             # Extension icons
```

## 🔧 Configuration

### OpenAI API Key (Optional)

To enable AI-powered explanations, create an `api_key.json` file in the root directory:

```json
{
  "OPENAI_API_KEY": "sk-your-api-key-here"
}
```

**Note:** The extension works without an API key, but AI explanations will not be available.

## 📊 How It Works

1. **Click the extension icon** to open the popup
2. **Run a scan** on the current page
3. **Review violations** with filtering and sorting
4. **Highlight issues** directly on the page
5. **Get AI explanations** for specific fixes
6. **Export reports** for documentation

## 🎯 Accessibility Categories

### Images
- Missing alt text
- Decorative images without aria-hidden

### Color Contrast
- WCAG AA/AAA compliance (4.5:1 / 7:1 ratios)
- Large text contrast (3:1)

### Keyboard Navigation
- Missing tabindex on interactive elements
- Non-focusable clickable elements

### Forms
- Missing labels
- Improper ARIA attributes

### Semantic HTML
- Missing landmarks (main, nav, header, footer)
- Incorrect heading hierarchy

### Media
- Videos without captions or subtitles

### Viewport
- Zoom prevention
- Maximum scale restrictions

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Built with [Motion.js](https://motion.dev/) for smooth animations
- Powered by [ESBuild](https://esbuild.github.io/) for fast bundling
- AI insights from [OpenAI](https://openai.com/)

## 📮 Support

If you encounter any issues or have suggestions, please [open an issue](https://github.com/Mitanshcodes/-Web-for-All/issues).

---

**Made with ❤️ for a more accessible web**