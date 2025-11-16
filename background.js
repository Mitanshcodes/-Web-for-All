// Web-for-All Background Service Worker
// Handles AI-powered accessibility insights via OpenAI API

console.log('[Web-for-All] Background service initialized');

// Configuration
const CONFIG = {
  apiEndpoint: 'https://api.openai.com/v1/chat/completions',
  model: 'gpt-4o-mini',
  maxTokens: 250,
  temperature: 0.3
};

let apiKey = null;

// Load API key from storage or config file
async function loadApiKey() {
  try {
    const response = await fetch('./api_key.json');
    const data = await response.json();
    apiKey = data.OPENAI_API_KEY;
    console.log('[Web-for-All] API key loaded successfully');
  } catch (error) {
    console.warn('[Web-for-All] Failed to load API key:', error.message);
  }
}

// Initialize on startup
loadApiKey();

// HTTP request helper
async function makeRequest(url, payload, additionalHeaders = {}) {
  console.log('[Web-for-All] Making API request to:', url);
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...additionalHeaders
    },
    body: JSON.stringify(payload)
  });

  const responseText = await response.text().catch(() => '');
  
  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const errorData = JSON.parse(responseText);
      if (errorData?.error?.message) {
        errorMessage += `: ${errorData.error.message}`;
      }
    } catch (parseError) {
      // Ignore parse errors
    }
    throw new Error(errorMessage);
  }

  return responseText ? JSON.parse(responseText) : {};
}

// Generate AI explanation for accessibility issues
async function generateExplanation(issueData) {
  if (!apiKey || !apiKey.startsWith('sk-')) {
    throw new Error('Valid API key not configured');
  }

  const systemPrompt = `You are an expert web accessibility consultant specializing in WCAG and ADA compliance. 
Provide clear, actionable guidance on fixing accessibility issues. 
Format your response as a concise markdown bullet list (3-6 items) with specific steps and code examples where applicable. 
IMPORTANT: Start with ONE sentence explaining why this matters to users with disabilities.
Keep it practical and developer-friendly. No preamble or extra text.`;

  const userPrompt = `Accessibility Issue Details:
${JSON.stringify({
  category: issueData.type,
  severity: issueData.severity,
  description: issueData.message,
  codeSnippet: (issueData.snippet || '').substring(0, 280),
  hint: (issueData.tip || '').substring(0, 220)
}, null, 2)}

First, explain in ONE sentence why this matters to users with disabilities.
Then provide a markdown bullet list with fix instructions.`;

  const requestPayload = {
    model: CONFIG.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: CONFIG.temperature,
    max_tokens: CONFIG.maxTokens
  };

  const result = await makeRequest(
    CONFIG.apiEndpoint,
    requestPayload,
    { 'Authorization': `Bearer ${apiKey}` }
  );

  const explanation = result.choices?.[0]?.message?.content?.trim() || '';
  return explanation;
}

// Generate contextual alt text using AI (Advanced Feature!)
async function generateAltText(imageData) {
  if (!apiKey || !apiKey.startsWith('sk-')) {
    throw new Error('Valid API key not configured');
  }

  const systemPrompt = `You are an expert in web accessibility, specializing in creating descriptive alt text for images.
Your goal is to help users with visual impairments understand image content through screen readers.

Rules:
1. If the image is decorative (purely aesthetic, no information), respond with exactly: "DECORATIVE"
2. If the image is meaningful, provide a concise, descriptive alt text (max 125 characters)
3. Focus on what's important in the context of the surrounding content
4. Don't start with "Image of" or "Picture of" - just describe it
5. Be specific but concise

Examples:
- Product photo in e-commerce: "Nike Air Max 270 sneakers in white and blue colorway"
- Logo: "Nike swoosh logo"
- Decorative background: "DECORATIVE"
- Infographic: "Sales growth chart showing 45% increase in Q3 2024"`;

  const userPrompt = `Analyze this image and generate appropriate alt text:

Image Context:
- Image URL: ${imageData.src || 'Unknown'}
- Image filename: ${extractFilename(imageData.src || '')}
- Surrounding text: ${imageData.surroundingText || 'None'}
- Parent element text: ${imageData.parentText || 'None'}
- Nearby heading: ${imageData.nearbyHeading || 'None'}
- Page context: ${imageData.pageTitle || 'Unknown page'}

Current alt text: ${imageData.currentAlt || '(none)'}

Based on this context, is this image decorative or meaningful?
If decorative, respond "DECORATIVE". If meaningful, provide concise alt text (max 125 chars).`;

  const requestPayload = {
    model: CONFIG.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.3,
    max_tokens: 100  // Alt text should be short
  };

  const result = await makeRequest(
    CONFIG.apiEndpoint,
    requestPayload,
    { 'Authorization': `Bearer ${apiKey}` }
  );

  const altText = result.choices?.[0]?.message?.content?.trim() || '';
  
  // If AI says decorative, return empty alt
  if (altText.toUpperCase().includes('DECORATIVE')) {
    return '';
  }
  
  // Ensure alt text isn't too long
  return altText.substring(0, 125);
}

// Helper to extract filename from URL
function extractFilename(url) {
  try {
    const path = url.split('?')[0]; // Remove query params
    const parts = path.split('/');
    const filename = parts[parts.length - 1];
    return filename.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
  } catch {
    return '';
  }
}

// Message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Handle async operations
  (async () => {
    console.log('[Web-for-All] Received message:', message.type);

    try {
      if (message?.type === 'REQUEST_AI_EXPLANATION') {
        const explanation = await generateExplanation(message.issueData || {});
        sendResponse({
          success: true,
          explanation: explanation
        });
      } else if (message?.type === 'GENERATE_ALT_TEXT') {
        console.log('[Web-for-All] Generating contextual alt text...');
        const altText = await generateAltText(message.imageData || {});
        sendResponse({
          success: true,
          altText: altText
        });
      } else {
        sendResponse({
          success: false,
          error: 'Unknown message type'
        });
      }
    } catch (error) {
      console.error('[Web-for-All] AI processing error:', error);
      sendResponse({
        success: false,
        error: `Failed to process request: ${error.message}`
      });
    }
  })();

  // Return true to indicate async response
  return true;
});
