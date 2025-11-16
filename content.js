// Web-for-All Content Script
// Performs accessibility audits on web pages

console.log('[Web-for-All] Content script loaded');

const CONSTANTS = {
  HIGHLIGHT_ELEMENT_ID: '__webforall_highlight_overlay__',
  HIGHLIGHT_DURATION: 2500,
  MAX_SAMPLES: 500
};

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, respond) => {
  (async () => {
    try {
      console.log('[Web-for-All Content] Received message:', request.type);
      
      switch (request.type) {
        case 'RUN_ACCESSIBILITY_AUDIT':
          const auditResults = performAccessibilityAudit();
          respond(auditResults);
          break;
        
        case 'HIGHLIGHT_ELEMENT':
          highlightElement(request.selector);
          respond({ success: true });
          break;
        
        case 'FOCUS_ELEMENT':
          const targetElement = findElementBySelector(request.selector);
          if (targetElement && typeof targetElement.focus === 'function') {
            targetElement.focus();
          }
          respond({ success: true });
          break;
        
        case 'APPLY_AI_FIX':
          const fixResult = await applyAIFix(request.violation, request.aiSuggestion);
          respond(fixResult);
          break;
        
        case 'GET_IMAGE_CONTEXT':
          const contextResult = await getImageContext(request.selector);
          respond(contextResult);
          break;
        
        case 'APPLY_GENERATED_ALT':
          const altResult = applyGeneratedAltText(request.selector, request.altText);
          respond(altResult);
          break;
        
        case 'TOGGLE_HIGH_CONTRAST':
          toggleHighContrast();
          respond({ success: true });
          break;
        
        case 'TOGGLE_SIMPLIFIED_TYPOGRAPHY':
          toggleSimplifiedTypography();
          respond({ success: true });
          break;
        
        case 'SHOW_JUMP_MENU':
          showJumpMenu();
          respond({ success: true });
          break;
        
        default:
          respond({ error: 'Unknown request type' });
      }
    } catch (error) {
      respond({ error: error.message || 'Unknown error occurred' });
    }
  })();
  
  return true; // Keep message channel open for async response
});

// Main accessibility audit function
function performAccessibilityAudit() {
  const violations = [];
  let totalChecks = 0;
  let passedChecks = 0;

  try {
    // Audit 1: Image alternative text
    const imageAudit = auditImages();
    totalChecks += imageAudit.total;
    passedChecks += imageAudit.passed;
    violations.push(...imageAudit.violations);

    // Audit 2: Color contrast
  const contrastAudit = auditColorContrast();
  totalChecks += contrastAudit.total;
  passedChecks += contrastAudit.passed;
  violations.push(...contrastAudit.violations);

  // Audit 3: Keyboard navigation
  const keyboardAudit = auditKeyboardAccessibility();
  totalChecks += keyboardAudit.total;
  passedChecks += keyboardAudit.passed;
  violations.push(...keyboardAudit.violations);

  // Audit 4: Form accessibility
  const formAudit = auditForms();
  totalChecks += formAudit.total;
  passedChecks += formAudit.passed;
  violations.push(...formAudit.violations);

  // Audit 5: Semantic structure
  const semanticAudit = auditSemanticStructure();
  totalChecks += semanticAudit.total;
  passedChecks += semanticAudit.passed;
  violations.push(...semanticAudit.violations);

  // Audit 6: Media content
  const mediaAudit = auditMediaContent();
  totalChecks += mediaAudit.total;
  passedChecks += mediaAudit.passed;
  violations.push(...mediaAudit.violations);

  // Audit 7: Viewport and zoom
  const viewportAudit = auditViewport();
  totalChecks += viewportAudit.total;
  passedChecks += viewportAudit.passed;
  violations.push(...viewportAudit.violations);

  } catch (error) {
    console.error('[Web-for-All] Audit error:', error);
    if (totalChecks === 0) totalChecks = 1;
  }

  // Calculate compliance score
  const complianceScore = totalChecks > 0 
    ? Math.min(100, Math.max(0, (passedChecks / totalChecks) * 100))
    : 0;

  return {
    totalChecks,
    passedChecks,
    complianceScore,
    violations
  };
}

// Audit Functions
function auditImages() {
  const images = Array.from(document.querySelectorAll('img'));
  let total = images.length || 1;
  let passed = 0;
  const violations = [];

  images.forEach(img => {
    const isHiddenFromAT = img.getAttribute('aria-hidden') === 'true';
    const altText = img.getAttribute('alt');
    const hasValidAlt = altText !== null && altText.trim().length > 0;

    if (!isHiddenFromAT && !hasValidAlt) {
      violations.push(createViolation({
        category: 'Images',
        severityLevel: 'critical',
        description: 'Image lacks descriptive alternative text for screen readers.',
        codeSnippet: getElementSnippet(img),
        fixSuggestion: `Add descriptive alt text: <img src="${extractAttribute(img, 'src')}" alt="Description of image content">`,
        elementSelector: buildElementSelector(img),
        canAutoFix: true
      }));
    } else {
      passed++;
    }
  });

  return { total, passed, violations };
}

function auditColorContrast() {
  const textElements = sampleTextElements();
  let total = textElements.length || 1;
  let passed = 0;
  const violations = [];

  textElements.forEach(element => {
    if (!isElementVisible(element)) return;

    const contrastData = calculateContrast(element);
    if (!contrastData.foreground || !contrastData.background || isNaN(contrastData.ratio)) {
      return;
    }

    const minimumRatio = contrastData.isLargeText ? 3.0 : 4.5;
    
    if (contrastData.ratio < minimumRatio) {
      violations.push(createViolation({
        category: 'Color Contrast',
        severityLevel: 'critical',
        description: `Insufficient contrast ratio ${contrastData.ratio.toFixed(2)}:1 (minimum: ${minimumRatio}:1)`,
        codeSnippet: getTextSnippet(element),
        fixSuggestion: 'Adjust text or background color to achieve minimum 4.5:1 contrast ratio (3:1 for large text).',
        elementSelector: buildElementSelector(element),
        canAutoFix: false
      }));
    } else {
      passed++;
    }
  });

  return { total, passed, violations };
}

function auditKeyboardAccessibility() {
  const interactiveElements = findInteractiveElements();
  let total = interactiveElements.length || 1;
  let passed = 0;
  const violations = [];

  interactiveElements.forEach(element => {
    const isKeyboardAccessible = checkKeyboardAccessibility(element);
    const isNativeControl = isNativeInteractiveElement(element);

    if (!isKeyboardAccessible && !isNativeControl) {
      violations.push(createViolation({
        category: 'Keyboard Navigation',
        severityLevel: 'moderate',
        description: 'Interactive element cannot be accessed via keyboard.',
        codeSnippet: getElementSnippet(element),
        fixSuggestion: 'Add tabindex="0" and appropriate role attribute, or use semantic HTML like <button>.',
        elementSelector: buildElementSelector(element),
        canAutoFix: true
      }));
    } else {
      passed++;
    }
  });

  return { total, passed, violations };
}

function auditForms() {
  const formControls = Array.from(document.querySelectorAll('input, textarea, select'));
  const visibleControls = formControls.filter(control => 
    control.type !== 'hidden' && isElementVisible(control)
  );
  
  let total = visibleControls.length || 1;
  let passed = 0;
  const violations = [];

  visibleControls.forEach(control => {
    const hasLabel = checkFormLabel(control);
    
    if (!hasLabel) {
      violations.push(createViolation({
        category: 'Form Controls',
        severityLevel: 'critical',
        description: 'Form input missing accessible label.',
        codeSnippet: getElementSnippet(control),
        fixSuggestion: 'Associate with <label> element or add aria-label/aria-labelledby attribute.',
        elementSelector: buildElementSelector(control),
        canAutoFix: true
      }));
    } else {
      passed++;
    }
  });

  return { total, passed, violations };
}

function auditSemanticStructure() {
  let total = 0;
  let passed = 0;
  const violations = [];

  // Check for landmark elements
  const landmarks = ['main', 'nav', 'header', 'footer'];
  total += landmarks.length;

  landmarks.forEach(landmark => {
    const exists = document.querySelector(landmark) !== null;
    if (!exists) {
      violations.push(createViolation({
        category: 'Semantic HTML',
        severityLevel: 'minor',
        description: `Missing <${landmark}> landmark element.`,
        codeSnippet: '',
        fixSuggestion: `Add <${landmark}> element to improve document structure and navigation.`,
        elementSelector: null,
        canAutoFix: false
      }));
    } else {
      passed++;
    }
  });

  // Check heading hierarchy
  const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  if (headings.length > 0) {
    total++;
    let previousLevel = 0;
    let hierarchyValid = true;

    for (const heading of headings) {
      const currentLevel = parseInt(heading.tagName.charAt(1));
      if (previousLevel > 0 && currentLevel > previousLevel + 1) {
        hierarchyValid = false;
        break;
      }
      previousLevel = currentLevel;
    }

    if (!hierarchyValid) {
      violations.push(createViolation({
        category: 'Semantic HTML',
        severityLevel: 'minor',
        description: 'Heading hierarchy has gaps (e.g., H1 to H3 without H2).',
        codeSnippet: '',
        fixSuggestion: 'Ensure headings follow sequential order without skipping levels.',
        elementSelector: null,
        canAutoFix: false
      }));
    } else {
      passed++;
    }
  }

  return { total, passed, violations };
}

function auditMediaContent() {
  const videos = Array.from(document.querySelectorAll('video'));
  let total = videos.length || 1;
  let passed = 0;
  const violations = [];

  videos.forEach(video => {
    const hasCaptions = video.querySelector('track[kind="captions"], track[kind="subtitles"]') !== null;
    
    if (!hasCaptions) {
      violations.push(createViolation({
        category: 'Media',
        severityLevel: 'critical',
        description: 'Video element missing captions or subtitles.',
        codeSnippet: getElementSnippet(video),
        fixSuggestion: 'Add <track kind="captions" src="captions.vtt" srclang="en" label="English"> element.',
        elementSelector: buildElementSelector(video),
        canAutoFix: false
      }));
    } else {
      passed++;
    }
  });

  return { total, passed, violations };
}

function auditViewport() {
  let total = 1;
  let passed = 0;
  const violations = [];

  const viewportMeta = document.querySelector('meta[name="viewport"]');
  const hasZoomRestrictions = viewportMeta && 
    /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0+)?(\b|,|;)/i.test(viewportMeta.content || '');

  if (hasZoomRestrictions) {
    violations.push(createViolation({
      category: 'Viewport',
      severityLevel: 'critical',
      description: 'Viewport settings prevent user zoom (accessibility barrier).',
      codeSnippet: viewportMeta.outerHTML,
      fixSuggestion: 'Remove user-scalable=no and allow users to zoom to 200%.',
      elementSelector: null,
      canAutoFix: false
    }));
  } else {
    passed++;
  }

  return { total, passed, violations };
}

// Helper Functions
function createViolation({ category, severityLevel, description, codeSnippet, fixSuggestion, elementSelector, canAutoFix }) {
  return {
    id: generateUniqueId(),
    category,
    severityLevel,
    description,
    codeSnippet,
    fixSuggestion,
    elementSelector,
    canAutoFix
  };
}

function generateUniqueId() {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  } catch {
    return Math.random().toString(36).substring(2);
  }
}

function isElementVisible(element) {
  const styles = window.getComputedStyle(element);
  const bounds = element.getBoundingClientRect();
  return styles.display !== 'none' 
    && styles.visibility !== 'hidden' 
    && bounds.width > 0 
    && bounds.height > 0;
}

function sampleTextElements() {
  const selectors = 'p, li, span, div, h1, h2, h3, h4, h5, h6, a, button, label';
  const elements = Array.from(document.querySelectorAll(selectors));
  
  return elements
    .filter(el => {
      const text = (el.textContent || '').trim();
      return text.length >= 5 && isElementVisible(el);
    })
    .slice(0, CONSTANTS.MAX_SAMPLES);
}

function calculateContrast(element) {
  const styles = window.getComputedStyle(element);
  const foreground = parseColorValue(styles.color);
  const background = findEffectiveBackground(element);
  const ratio = (foreground && background) ? computeContrastRatio(foreground, background) : NaN;
  
  const fontSize = parseFloat(styles.fontSize) || 16;
  const fontWeight = parseInt(styles.fontWeight, 10) || 400;
  const isLargeText = fontSize >= 24 || (fontSize >= 19 && fontWeight >= 700);

  return { foreground, background, ratio, isLargeText };
}

function parseColorValue(colorString) {
  if (!colorString) return null;
  
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colorString;
  const normalizedColor = ctx.fillStyle;

  if (normalizedColor.startsWith('#')) {
    const r = parseInt(normalizedColor.slice(1, 3), 16);
    const g = parseInt(normalizedColor.slice(3, 5), 16);
    const b = parseInt(normalizedColor.slice(5, 7), 16);
    return { r, g, b, a: 1 };
  }

  const rgbaMatch = normalizedColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgbaMatch) {
    return {
      r: parseInt(rgbaMatch[1]),
      g: parseInt(rgbaMatch[2]),
      b: parseInt(rgbaMatch[3]),
      a: rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1
    };
  }

  return null;
}

function findEffectiveBackground(element) {
  let current = element;
  
  while (current && current !== document.body.parentElement) {
    const styles = window.getComputedStyle(current);
    const bgColor = parseColorValue(styles.backgroundColor);
    
    if (bgColor && bgColor.a > 0.05) {
      return { r: bgColor.r, g: bgColor.g, b: bgColor.b, a: 1 };
    }
    
    current = current.parentElement;
  }
  
  return { r: 255, g: 255, b: 255, a: 1 }; // Default white background
}

function calculateRelativeLuminance({ r, g, b }) {
  const components = [r, g, b].map(value => {
    const normalized = value / 255;
    return normalized <= 0.03928 
      ? normalized / 12.92 
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });
  
  return 0.2126 * components[0] + 0.7152 * components[1] + 0.0722 * components[2];
}

function computeContrastRatio(color1, color2) {
  const lum1 = calculateRelativeLuminance(color1) + 0.05;
  const lum2 = calculateRelativeLuminance(color2) + 0.05;
  const [lighter, darker] = lum1 > lum2 ? [lum1, lum2] : [lum2, lum1];
  return lighter / darker;
}

function findInteractiveElements() {
  const elements = Array.from(document.querySelectorAll('div, span, li, svg, i'));
  
  return elements
    .filter(el => {
      const styles = window.getComputedStyle(el);
      const hasPointerCursor = styles.cursor === 'pointer';
      const hasClickHandler = el.hasAttribute('onclick');
      const hasButtonRole = el.getAttribute('role') === 'button';
      
      return (hasPointerCursor || hasClickHandler || hasButtonRole) && isElementVisible(el);
    })
    .slice(0, 250);
}

function checkKeyboardAccessibility(element) {
  if (element.tabIndex >= 0) return true;
  if (element.tagName === 'A' && element.hasAttribute('href')) return true;
  return false;
}

function isNativeInteractiveElement(element) {
  const interactiveTags = ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'DETAILS', 'SUMMARY'];
  return interactiveTags.includes(element.tagName);
}

function checkFormLabel(control) {
  // Check for associated label element
  if (control.id && document.querySelector(`label[for="${CSS.escape(control.id)}"]`)) {
    return true;
  }
  
  // Check if wrapped in label
  if (control.closest('label')) {
    return true;
  }
  
  // Check for ARIA labels
  if (control.getAttribute('aria-label')) {
    return true;
  }
  
  const labelledBy = control.getAttribute('aria-labelledby');
  if (labelledBy && labelledBy.split(/\s+/).some(id => document.getElementById(id))) {
    return true;
  }
  
  return false;
}

function getElementSnippet(element) {
  const html = element.outerHTML || '';
  return html.length > 240 ? html.substring(0, 240) + '...' : html;
}

function getTextSnippet(element) {
  const text = (element.textContent || '').trim().substring(0, 150);
  return text.length ? text : getElementSnippet(element);
}

function extractAttribute(element, attributeName) {
  const value = element.getAttribute(attributeName) || '';
  return value.split('?')[0]; // Remove query parameters
}

function buildElementSelector(element) {
  if (!element || !element.parentElement) return null;
  
  const path = [];
  let current = element;
  
  while (current && current.nodeType === Node.ELEMENT_NODE && path.length < 12) {
    let selector = current.tagName.toLowerCase();
    
    if (current.id) {
      selector += `#${CSS.escape(current.id)}`;
      path.unshift(selector);
      break;
    }
    
    // Safety check for parentElement
    if (!current.parentElement || !current.parentElement.children) {
      path.unshift(selector);
      break;
    }
    
    const siblings = Array.from(current.parentElement.children)
      .filter(sibling => sibling.tagName === current.tagName);
    
    if (siblings.length > 1) {
      const index = siblings.indexOf(current) + 1;
      selector += `:nth-of-type(${index})`;
    }
    
    path.unshift(selector);
    current = current.parentElement;
  }
  
  return path.join(' > ');
}

function findElementBySelector(selector) {
  if (!selector) return null;
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

function highlightElement(selector) {
  removeHighlight();
  
  const element = findElementBySelector(selector);
  if (!element) return;
  
  const overlay = document.createElement('div');
  overlay.id = CONSTANTS.HIGHLIGHT_ELEMENT_ID;
  
  const rect = element.getBoundingClientRect();
  Object.assign(overlay.style, {
    position: 'fixed',
    left: `${rect.left - 5}px`,
    top: `${rect.top - 5}px`,
    width: `${rect.width + 10}px`,
    height: `${rect.height + 10}px`,
    border: '3px solid #ff4757',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    pointerEvents: 'none',
    zIndex: '2147483647',
    boxShadow: '0 0 0 9999px rgba(255, 71, 87, 0.05)'
  });
  
  document.body.appendChild(overlay);
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  
  setTimeout(removeHighlight, CONSTANTS.HIGHLIGHT_DURATION);
}

function removeHighlight() {
  const existing = document.getElementById(CONSTANTS.HIGHLIGHT_ELEMENT_ID);
  if (existing) {
    existing.remove();
  }
}

// Get image context for AI alt text generation
async function getImageContext(selector) {
  try {
    const element = findElementBySelector(selector);
    if (!element || element.tagName !== 'IMG') {
      return { success: false, error: 'Image element not found' };
    }
    
    const imageData = {
      src: element.src || element.getAttribute('src') || '',
      currentAlt: element.getAttribute('alt') || '',
      surroundingText: getSurroundingText(element),
      parentText: element.parentElement?.textContent?.trim().substring(0, 150) || '',
      nearbyHeading: getNearbyHeading(element),
      pageTitle: document.title || ''
    };
    
    return { success: true, data: imageData };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Apply AI-generated alt text directly
function applyGeneratedAltText(selector, altText) {
  try {
    const element = findElementBySelector(selector);
    if (!element || element.tagName !== 'IMG') {
      return { success: false, error: 'Image element not found' };
    }
    
    element.setAttribute('alt', altText);
    
    // Visual feedback
    element.style.outline = '2px solid #10b981';
    element.style.outlineOffset = '2px';
    setTimeout(() => {
      element.style.outline = '';
      element.style.outlineOffset = '';
    }, 2000);
    
    return { 
      success: true, 
      description: `Applied alt text: "${altText}"` 
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// AI Fix Application
async function applyAIFix(violation, aiSuggestion) {
  try {
    console.log('[Web-for-All] Applying fix for:', violation);
    
    const element = findElementBySelector(violation.elementSelector);
    if (!element) {
      console.error('[Web-for-All] Element not found:', violation.elementSelector);
      return { success: false, error: 'Element not found on page' };
    }
    
    console.log('[Web-for-All] Element found:', element);
    
    let fixApplied = false;
    let fixDescription = '';
    
    // Match both 'category' and 'type' fields for flexibility
    const category = violation.category || violation.type;
    console.log('[Web-for-All] Category:', category);
    
    switch (category) {
      case 'Images':
        // Use AI to generate contextual alt text!
        console.log('[Web-for-All] Generating AI-powered alt text...');
        const altText = await extractAltTextFromContext(element);
        element.setAttribute('alt', altText);
        fixApplied = true;
        fixDescription = `Added AI-generated alt text: "${altText}"`;
        break;
      
      case 'Color Contrast':
        // Apply high contrast colors
        const currentBg = window.getComputedStyle(element.parentElement).backgroundColor;
        const isDark = isColorDark(currentBg);
        element.style.color = isDark ? '#FFFFFF' : '#000000';
        element.style.setProperty('color', isDark ? '#FFFFFF' : '#000000', 'important');
        fixApplied = true;
        fixDescription = 'Applied high-contrast color';
        break;
      
      case 'Keyboard Navigation':
        // Add tabindex and role
        element.setAttribute('tabindex', '0');
        if (!element.getAttribute('role')) {
          element.setAttribute('role', 'button');
        }
        // Add keyboard event listeners
        element.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            element.click();
          }
        });
        fixApplied = true;
        fixDescription = 'Added keyboard accessibility';
        break;
      
      case 'Form Controls':
      case 'Forms':
        // Create and associate a label
        if (element.id) {
          let label = document.querySelector(`label[for="${element.id}"]`);
          if (!label) {
            label = document.createElement('label');
            label.setAttribute('for', element.id);
            label.textContent = generateLabelText(element);
            element.parentNode.insertBefore(label, element);
            fixApplied = true;
            fixDescription = `Added label: "${label.textContent}"`;
          }
        } else {
          // Add aria-label as fallback
          const labelText = generateLabelText(element);
          element.setAttribute('aria-label', labelText);
          fixApplied = true;
          fixDescription = `Added aria-label: "${labelText}"`;
        }
        break;
      
      case 'Media':
        // Add caption track placeholder
        const track = document.createElement('track');
        track.setAttribute('kind', 'captions');
        track.setAttribute('label', 'English');
        track.setAttribute('srclang', 'en');
        element.appendChild(track);
        fixApplied = true;
        fixDescription = 'Added caption track (VTT file needed)';
        break;
      
      default:
        console.warn('[Web-for-All] Auto-fix not supported for category:', category);
        return { 
          success: false, 
          error: `Auto-fix not available for category: ${category}` 
        };
    }
    
    if (fixApplied) {
      console.log('[Web-for-All] Fix applied successfully:', fixDescription);
      
      // Add visual indicator (green outline)
      element.style.outline = '2px solid #10b981';
      element.style.outlineOffset = '2px';
      setTimeout(() => {
        element.style.outline = '';
        element.style.outlineOffset = '';
      }, 2000);
      
      return { 
        success: true, 
        description: fixDescription,
        element: violation.elementSelector 
      };
    }
    
    return { success: false, error: 'Fix could not be applied' };
    
  } catch (error) {
    console.error('[Web-for-All] Error applying fix:', error);
    return { success: false, error: error.message };
  }
}

// Helper functions for AI fixes
async function extractAltTextFromContext(img) {
  // Gather rich contextual information for AI
  const imageData = {
    src: img.src || img.getAttribute('src') || '',
    currentAlt: img.getAttribute('alt') || '',
    surroundingText: getSurroundingText(img),
    parentText: img.parentElement?.textContent?.trim().substring(0, 150) || '',
    nearbyHeading: getNearbyHeading(img),
    pageTitle: document.title || ''
  };
  
  try {
    // Request AI-generated alt text from background script
    const response = await chrome.runtime.sendMessage({
      type: 'GENERATE_ALT_TEXT',
      imageData: imageData
    });
    
    if (response?.success && response.altText) {
      console.log('[Web-for-All] AI generated alt text:', response.altText);
      return response.altText;
    }
  } catch (error) {
    console.warn('[Web-for-All] AI alt text generation failed, using fallback:', error);
  }
  
  // Fallback to simple extraction
  return extractSimpleAltText(img);
}

// Fallback: Simple alt text extraction (when AI fails)
function extractSimpleAltText(img) {
  // Try to get context from surrounding text
  const parent = img.parentElement;
  const nearbyText = parent ? parent.textContent.trim().substring(0, 100) : '';
  
  // Try to get from image filename
  const src = img.src || '';
  const filename = src.split('/').pop().split('?')[0].replace(/\.[^.]+$/, '');
  const cleanFilename = filename.replace(/[-_]/g, ' ');
  
  return nearbyText || cleanFilename || 'Image';
}

// Get surrounding text context (within 2 parent levels)
function getSurroundingText(element) {
  let context = '';
  let current = element.parentElement;
  let levels = 0;
  
  while (current && levels < 2) {
    const text = Array.from(current.childNodes)
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent.trim())
      .filter(text => text.length > 0)
      .join(' ');
    
    if (text) {
      context = text + ' ' + context;
    }
    
    current = current.parentElement;
    levels++;
  }
  
  return context.trim().substring(0, 200);
}

// Find nearest heading (h1-h6) before the image
function getNearbyHeading(element) {
  let current = element;
  
  // Look backwards in DOM for a heading
  while (current) {
    if (current.previousElementSibling) {
      current = current.previousElementSibling;
      const heading = current.querySelector('h1, h2, h3, h4, h5, h6') || 
                     (current.tagName?.match(/^H[1-6]$/) ? current : null);
      if (heading) {
        return heading.textContent.trim().substring(0, 100);
      }
    } else {
      current = current.parentElement;
    }
    
    // Don't go too far up
    if (current === document.body) break;
  }
  
  return '';
}

function isColorDark(color) {
  const rgb = parseColorValue(color);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance < 0.5;
}

function generateLabelText(input) {
  // Try to find nearby text or placeholder
  const placeholder = input.getAttribute('placeholder');
  const name = input.getAttribute('name');
  const type = input.getAttribute('type');
  
  if (placeholder) return placeholder;
  if (name) return name.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  if (type) return type.charAt(0).toUpperCase() + type.slice(1);
  
  return 'Input field';
}

// User Overlay Features
function toggleHighContrast() {
  const styleId = 'webforall-high-contrast';
  const existing = document.getElementById(styleId);
  
  if (existing) {
    existing.remove();
  } else {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      * {
        background-color: #000000 !important;
        background-image: none !important;
        color: #FFFF00 !important;
        border-color: #FFFF00 !important;
        text-shadow: none !important;
        box-shadow: none !important;
      }
      img, video, canvas {
        filter: contrast(1.2) brightness(1.1) !important;
        border: 2px solid #FFFF00 !important;
      }
      a {
        color: #00FFFF !important;
        text-decoration: underline !important;
      }
    `;
    document.head.appendChild(style);
  }
}

function toggleSimplifiedTypography() {
  const styleId = 'webforall-simple-typography';
  const existing = document.getElementById(styleId);
  
  if (existing) {
    existing.remove();
  } else {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      * {
        font-family: Arial, Helvetica, sans-serif !important;
        font-weight: 400 !important;
        font-style: normal !important;
        text-transform: none !important;
      }
      p, li, span, div, a, button, label, input, textarea {
        font-size: 16px !important;
        line-height: 1.8 !important;
        letter-spacing: 0.05em !important;
      }
      h1 { font-size: 32px !important; line-height: 1.4 !important; }
      h2 { font-size: 28px !important; line-height: 1.4 !important; }
      h3 { font-size: 24px !important; line-height: 1.4 !important; }
      h4 { font-size: 20px !important; line-height: 1.4 !important; }
    `;
    document.head.appendChild(style);
  }
}

function showJumpMenu() {
  const menuId = 'webforall-jump-menu';
  let menu = document.getElementById(menuId);
  
  if (menu) {
    // Toggle visibility
    menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    return;
  }
  
  // Create jump menu
  const landmarks = [];
  
  // Collect headings
  document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading, index) => {
    landmarks.push({
      type: heading.tagName,
      text: heading.textContent.trim().substring(0, 60),
      element: heading,
      index: index
    });
  });
  
  // Collect landmark elements
  document.querySelectorAll('main, nav, header, footer, aside').forEach((landmark, index) => {
    landmarks.push({
      type: landmark.tagName.toUpperCase(),
      text: landmark.textContent.trim().substring(0, 60) || `<${landmark.tagName}>`,
      element: landmark,
      index: landmarks.length + index
    });
  });
  
  if (landmarks.length === 0) {
    return;
  }
  
  menu = document.createElement('div');
  menu.id = menuId;
  menu.style.cssText = `
    position: fixed;
    top: 60px;
    right: 20px;
    max-width: 320px;
    max-height: 80vh;
    overflow-y: auto;
    background: #1a1d24;
    border: 2px solid #3b82f6;
    border-radius: 12px;
    padding: 16px;
    z-index: 2147483646;
    box-shadow: 0 12px 48px rgba(0, 0, 0, 0.5);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  `;
  
  menu.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
      <h3 style="margin: 0; color: #f9fafb; font-size: 16px; font-weight: 700;">Quick Navigation</h3>
      <button id="webforall-jump-close" style="background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 20px; padding: 0; width: 24px; height: 24px;">×</button>
    </div>
    <div style="font-size: 12px; color: #9ca3af; margin-bottom: 12px;">Press Alt+J to toggle</div>
    <div style="display: flex; flex-direction: column; gap: 8px;">
      ${landmarks.map((landmark, i) => `
        <button 
          class="webforall-jump-item" 
          data-index="${i}"
          style="
            text-align: left;
            padding: 10px 12px;
            background: #252933;
            border: 1px solid #3a3d48;
            border-radius: 8px;
            color: #f9fafb;
            cursor: pointer;
            transition: all 0.2s;
            font-size: 13px;
            line-height: 1.4;
          "
          onmouseover="this.style.background='#2d3139'; this.style.borderColor='#3b82f6';"
          onmouseout="this.style.background='#252933'; this.style.borderColor='#3a3d48';"
        >
          <div style="font-weight: 600; color: #3b82f6; font-size: 11px; margin-bottom: 4px;">${landmark.type}</div>
          <div style="color: #e5e7eb;">${landmark.text || 'Section'}</div>
        </button>
      `).join('')}
    </div>
  `;
  
  document.body.appendChild(menu);
  
  // Add click handlers
  document.getElementById('webforall-jump-close').addEventListener('click', () => {
    menu.style.display = 'none';
  });
  
  menu.querySelectorAll('.webforall-jump-item').forEach((button, i) => {
    button.addEventListener('click', () => {
      landmarks[i].element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      landmarks[i].element.focus();
      menu.style.display = 'none';
    });
  });
  
  // Add keyboard shortcut listener
  if (!window.webforallJumpMenuListener) {
    window.webforallJumpMenuListener = true;
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        showJumpMenu();
      }
    });
  }
}
