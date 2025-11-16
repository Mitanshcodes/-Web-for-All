// Web-for-All Popup Script
// Manages UI interactions and communicates with content script

import { animate } from 'motion';

// DOM element references
const elements = {
  scanButton: document.getElementById('startScanBtn'),
  resultsCard: document.getElementById('resultsCard'),
  violationsSection: document.getElementById('violationsSection'),
  issuesList: document.getElementById('issuesList'),
  issueCount: document.getElementById('issueCount'),
  
  scopeFilterBtn: document.getElementById('scopeFilterBtn'),
  scopeFilterLabel: document.getElementById('scopeFilterLabel'),
  scopeFilterMenu: document.getElementById('scopeFilterMenu'),
  
  categoryFilterBtn: document.getElementById('categoryFilterBtn'),
  categoryFilterPanel: document.getElementById('categoryFilterPanel'),
  categoryList: document.getElementById('categoryList'),
  severityList: document.getElementById('severityList'),
  
  exportReportBtn: document.getElementById('exportReportBtn')
};

// Application state
const state = {
  currentReport: null,
  initialReport: null,  // For before/after comparison
  activeScope: 'all',
  activeCategoryFilter: '',
  activeSeverityFilter: '',
  fixesApplied: 0,
  timeSaved: 0
};

// Initialize event listeners
function initializeEventListeners() {
  // Scan button
  elements.scanButton.addEventListener('click', handleScanRequest);
  
  // Scope filter
  elements.scopeFilterBtn.addEventListener('click', () => toggleDropdown(elements.scopeFilterMenu, elements.scopeFilterBtn));
  elements.scopeFilterMenu.addEventListener('click', handleScopeFilterChange);
  
  // Category/Severity filter
  elements.categoryFilterBtn.addEventListener('click', () => toggleDropdown(elements.categoryFilterPanel, elements.categoryFilterBtn));
  elements.categoryList.addEventListener('click', handleCategoryFilterChange);
  elements.severityList.addEventListener('click', handleSeverityFilterChange);
  
  // Export button
  elements.exportReportBtn.addEventListener('click', handleExportRequest);
  
  // Close dropdowns when clicking outside
  document.addEventListener('click', handleOutsideClick);
  
  // Issue list interactions
  elements.issuesList.addEventListener('click', handleIssueInteraction);
  
  // Auto-fix all button
  const autoFixAllBtn = document.getElementById('autoFixAllBtn');
  if (autoFixAllBtn) {
    autoFixAllBtn.addEventListener('click', handleAutoFixAll);
  }
  
  // User overlay buttons
  const highContrastBtn = document.getElementById('highContrastBtn');
  const simpleTypographyBtn = document.getElementById('simpleTypographyBtn');
  const jumpMenuBtn = document.getElementById('jumpMenuBtn');
  
  if (highContrastBtn) {
    highContrastBtn.addEventListener('click', handleHighContrastToggle);
  }
  if (simpleTypographyBtn) {
    simpleTypographyBtn.addEventListener('click', handleSimpleTypographyToggle);
  }
  if (jumpMenuBtn) {
    jumpMenuBtn.addEventListener('click', handleJumpMenuToggle);
  }
}

// Scan functionality
async function handleScanRequest() {
  elements.scanButton.disabled = true;
  elements.scanButton.textContent = 'Scanning...';
  
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!activeTab?.id) {
      throw new Error('Unable to identify active tab');
    }
    
    if (!/^https?:\/\//i.test(activeTab.url || '')) {
      throw new Error('Please navigate to a web page (http:// or https://)');
    }
    
    let auditResults;
    try {
      auditResults = await chrome.tabs.sendMessage(activeTab.id, { 
        type: 'RUN_ACCESSIBILITY_AUDIT' 
      });
      
      if (!auditResults || auditResults.error) {
        throw new Error(auditResults?.error || 'Scan failed');
      }
    } catch (error) {
      // Content script not loaded, inject it
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ['content.js']
      });
      
      auditResults = await chrome.tabs.sendMessage(activeTab.id, { 
        type: 'RUN_ACCESSIBILITY_AUDIT' 
      });
      
      if (!auditResults || auditResults.error) {
        throw new Error(auditResults?.error || 'Scan failed after script injection');
      }
    }
    
    state.currentReport = assignUniqueIds(auditResults);
    
    // Save initial report if this is the first scan
    if (!state.initialReport) {
      state.initialReport = JSON.parse(JSON.stringify(state.currentReport));
    }
    
    populateCategoryFilter(state.currentReport.violations);
    displayResults(state.currentReport);
    updateViolationsList();
    updateBeforeAfter(); // Update before/after scorecard
    
    // Animate issue count
    animate(0, state.currentReport.violations.length, {
      duration: 1.2,
      onUpdate: (value) => {
        elements.issueCount.textContent = Math.round(value);
      }
    });
    
  } catch (error) {
    displayError(error);
  } finally {
    elements.scanButton.disabled = false;
    elements.scanButton.innerHTML = '<span class="scan-icon">⚡</span> Run Accessibility Scan';
  }
}

// Display results
function displayResults(report) {
  const score = Math.round(report.complianceScore);
  const tier = calculateComplianceTier(score);
  const tierClass = getTierClassName(tier);
  
  elements.resultsCard.classList.remove('hidden');
  elements.resultsCard.innerHTML = `
    <div class="score-display">
      <div class="score-info">
        <div class="score-value-wrapper">
          <span id="scoreValue" class="score-value">${score}</span>
          <span class="score-percent">%</span>
        </div>
        <div class="score-label">Compliance Score</div>
      </div>
      <div class="tier-badge ${tierClass}">${tier}</div>
    </div>
    <div class="check-summary">
      <div class="summary-text">
        <span id="checksPassedValue">${report.passedChecks}</span> 
        <span class="summary-label">of ${report.totalChecks} checks passed</span>
      </div>
      <div class="progress-container">
        <div class="progress-track"></div>
        <div id="progressBar" class="progress-fill"></div>
      </div>
    </div>
  `;
  
  elements.violationsSection.classList.remove('hidden');
  
  // Animate score
  const scoreElement = document.getElementById('scoreValue');
  animate(0, score, {
    duration: 1.5,
    onUpdate: (value) => {
      scoreElement.textContent = Math.round(value);
    }
  });
  
  // Animate checks passed
  const checksElement = document.getElementById('checksPassedValue');
  animate(0, report.passedChecks, {
    duration: 1.5,
    onUpdate: (value) => {
      checksElement.textContent = Math.round(value);
    }
  });
  
  // Animate progress bar
  const progressBar = document.getElementById('progressBar');
  const tierColor = getTierColor(tier);
  
  animate(
    progressBar,
    {
      scaleX: [0, report.complianceScore / 100],
      backgroundColor: ['#1a1d24', tierColor]
    },
    {
      duration: 1.5,
      easing: 'ease-out'
    }
  );
}

// Update before/after scorecard
function updateBeforeAfter() {
  const beforeAfterCard = document.getElementById('beforeAfterCard');
  if (!beforeAfterCard) return;
  
  console.log('[Web-for-All Popup] updateBeforeAfter called');
  console.log('[Web-for-All Popup] Initial report:', state.initialReport?.complianceScore);
  console.log('[Web-for-All Popup] Current report:', state.currentReport?.complianceScore);
  console.log('[Web-for-All Popup] Fixes applied:', state.fixesApplied);
  
  // Show card if we have an initial report
  if (state.initialReport) {
    beforeAfterCard.classList.remove('hidden');
    
    const beforeScore = Math.round(state.initialReport.complianceScore);
    const afterScore = Math.round(state.currentReport.complianceScore);
    const improvement = afterScore - beforeScore;
    const improvementPercent = beforeScore > 0 ? Math.round((improvement / beforeScore) * 100) : 0;
    
    console.log('[Web-for-All Popup] Before:', beforeScore, 'After:', afterScore, 'Improvement:', improvement);
    
    // Update before score
    const beforeScoreEl = document.getElementById('beforeScore');
    if (beforeScoreEl) {
      beforeScoreEl.textContent = beforeScore + '%';
    }
    
    // Update after score with animation
    const afterScoreEl = document.getElementById('afterScore');
    if (afterScoreEl) {
      animate(beforeScore, afterScore, {
        duration: 1.2,
        onUpdate: (value) => {
          afterScoreEl.textContent = Math.round(value) + '%';
        }
      });
    }
    
    // Update improvement indicator
    const improvementEl = document.getElementById('improvement');
    if (improvementEl && improvement > 0) {
      improvementEl.textContent = `+${improvement}% (${improvementPercent > 0 ? '+' : ''}${improvementPercent}%)`;
      improvementEl.style.color = '#10b981';
    } else if (improvementEl) {
      improvementEl.textContent = improvement === 0 ? 'No change' : `${improvement}%`;
      improvementEl.style.color = improvement === 0 ? '#9ca3af' : '#ef4444';
    }
    
    // Update fixes count
    const fixesCountEl = document.getElementById('fixesCount');
    if (fixesCountEl) {
      fixesCountEl.textContent = state.fixesApplied;
    }
    
    // Update time saved
    const timeSavedEl = document.getElementById('timeSaved');
    if (timeSavedEl) {
      const hours = Math.floor(state.timeSaved / 60);
      const minutes = state.timeSaved % 60;
      if (hours > 0) {
        timeSavedEl.textContent = `${hours}h ${minutes}m`;
      } else {
        timeSavedEl.textContent = `${minutes}m`;
      }
    }
  } else {
    beforeAfterCard.classList.add('hidden');
  }
}

function displayError(error) {
  elements.resultsCard.classList.remove('hidden');
  elements.resultsCard.innerHTML = `
    <div class="error-display">
      <div class="error-title">Scan Error</div>
      <div class="error-message">${escapeHtml(error?.message || 'An unexpected error occurred')}</div>
    </div>
  `;
}

// Filter management
function toggleDropdown(menu, button) {
  const isCurrentlyOpen = menu.classList.contains('open');
  
  // Close all dropdowns
  closeAllDropdowns();
  
  if (!isCurrentlyOpen) {
    menu.classList.add('open');
    button.setAttribute('aria-expanded', 'true');
  }
}

function closeAllDropdowns() {
  elements.scopeFilterMenu.classList.remove('open');
  elements.scopeFilterBtn.setAttribute('aria-expanded', 'false');
  elements.categoryFilterPanel.classList.remove('open');
  elements.categoryFilterBtn.setAttribute('aria-expanded', 'false');
}

function handleOutsideClick(event) {
  if (!elements.scopeFilterBtn.contains(event.target) && 
      !elements.scopeFilterMenu.contains(event.target)) {
    elements.scopeFilterMenu.classList.remove('open');
    elements.scopeFilterBtn.setAttribute('aria-expanded', 'false');
  }
  
  if (!elements.categoryFilterBtn.contains(event.target) && 
      !elements.categoryFilterPanel.contains(event.target)) {
    elements.categoryFilterPanel.classList.remove('open');
    elements.categoryFilterBtn.setAttribute('aria-expanded', 'false');
  }
}

function handleScopeFilterChange(event) {
  const option = event.target.closest('li[data-filter]');
  if (!option) return;
  
  state.activeScope = option.getAttribute('data-filter');
  updateSelectedOption(elements.scopeFilterMenu, option);
  elements.scopeFilterLabel.textContent = option.textContent;
  updateViolationsList();
  closeAllDropdowns();
}

function handleCategoryFilterChange(event) {
  const option = event.target.closest('li[data-filter]');
  if (!option) return;
  
  state.activeCategoryFilter = option.getAttribute('data-filter');
  updateSelectedOption(elements.categoryList, option);
  updateViolationsList();
}

function handleSeverityFilterChange(event) {
  const option = event.target.closest('li[data-filter]');
  if (!option) return;
  
  state.activeSeverityFilter = option.getAttribute('data-filter');
  updateSelectedOption(elements.severityList, option);
  updateViolationsList();
}

function updateSelectedOption(container, selectedOption) {
  container.querySelectorAll('li').forEach(li => {
    li.setAttribute('aria-selected', li === selectedOption ? 'true' : 'false');
  });
}

function populateCategoryFilter(violations) {
  const categories = new Set();
  violations.forEach(v => {
    const category = (v.category || '').trim();
    if (category) categories.add(category);
  });
  
  const sortedCategories = Array.from(categories).sort((a, b) => 
    a.localeCompare(b, 'en', { sensitivity: 'base' })
  );
  
  elements.categoryList.innerHTML = 
    `<li role="option" data-filter="" aria-selected="${state.activeCategoryFilter === ''}">
      <span class="option-radio"></span>Any
    </li>` +
    sortedCategories.map(cat => 
      `<li role="option" data-filter="${escapeHtml(cat)}" aria-selected="${state.activeCategoryFilter === cat}">
        <span class="option-radio"></span>${escapeHtml(cat)}
      </li>`
    ).join('');
}

// Update violations list
function updateViolationsList() {
  if (!state.currentReport) return;
  
  const filteredViolations = applyFilters(state.currentReport.violations);
  renderViolations(filteredViolations);
}

function applyFilters(violations) {
  let filtered = violations;
  
  if (state.activeScope === 'fixable') {
    filtered = filtered.filter(v => v.canAutoFix);
  }
  
  if (state.activeCategoryFilter) {
    filtered = filtered.filter(v => 
      (v.category || '').toLowerCase() === state.activeCategoryFilter.toLowerCase()
    );
  }
  
  if (state.activeSeverityFilter) {
    filtered = filtered.filter(v => 
      (v.severityLevel || '').toLowerCase() === state.activeSeverityFilter.toLowerCase()
    );
  }
  
  return filtered;
}

function renderViolations(violations) {
  elements.issuesList.innerHTML = '';
  
  console.log('📋 Rendering violations:', violations.length, violations);
  
  violations.forEach((violation, index) => {
    console.log(`  Card #${index + 1}:`, {
      category: violation.category,
      severity: violation.severityLevel,
      description: violation.description,
      fixSuggestion: violation.fixSuggestion,
      codeSnippet: violation.codeSnippet
    });
    
    const card = document.createElement('div');
    card.className = 'violation-card';
    
    let imagePreview = '';
    if ((violation.category || '').toLowerCase() === 'images') {
      const imageSrc = extractImageSource(violation.codeSnippet) || extractImageSource(violation.fixSuggestion);
      if (imageSrc) {
        imagePreview = `<div class="image-preview"><img src="${escapeHtml(imageSrc)}" alt=""></div>`;
      }
    }
    
    card.innerHTML = `
      <div class="violation-header">
        <div class="violation-category">${escapeHtml(violation.category || 'Issue')}</div>
        <div class="severity-badge severity-${escapeHtml((violation.severityLevel || 'minor').toLowerCase())}">
          ${escapeHtml(violation.severityLevel || 'minor')}
        </div>
      </div>
      <div class="violation-description">${escapeHtml(violation.description || '')}</div>
      ${violation.codeSnippet ? `<pre class="code-snippet">${escapeHtml(violation.codeSnippet)}</pre>` : ''}
      ${violation.fixSuggestion ? `<div class="fix-suggestion">💡 <strong>How to fix:</strong> ${escapeHtml(violation.fixSuggestion)}</div>` : ''}
      ${imagePreview}
      <div class="violation-actions">
        <button class="action-button" data-action="highlight" data-id="${violation.id}">
          👁 Highlight
        </button>
        <button class="action-button secondary" data-action="explain" data-id="${violation.id}">
          💡 Explain
        </button>
        ${violation.category === 'Images' && violation.canAutoFix ? `<button class="action-button ai-magic" data-action="generate-alt" data-id="${violation.id}">🪄 Generate Alt Text</button>` : ''}
        ${violation.canAutoFix ? `<button class="action-button primary" data-action="apply-fix" data-id="${violation.id}">⚡ Apply Fix</button>` : ''}
      </div>
      <div class="ai-explanation-container" data-id="${violation.id}"></div>
      <div class="alt-text-preview-container" data-id="${violation.id}"></div>
      <div class="fix-status-container" data-id="${violation.id}"></div>
    `;
    
    elements.issuesList.appendChild(card);
  });
}

// Handle issue interactions
async function handleIssueInteraction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  
  const action = button.getAttribute('data-action');
  const violationId = button.getAttribute('data-id');
  const violation = state.currentReport?.violations?.find(v => v.id === violationId);
  
  if (!violation) return;
  
  if (action === 'highlight') {
    await highlightViolation(violation, button);
  } else if (action === 'explain') {
    await explainViolation(violation, button);
  } else if (action === 'generate-alt') {
    await generateAltTextPreview(violation, button);
  } else if (action === 'apply-fix') {
    await applySingleFix(violation, button);
  }
}

async function highlightViolation(violation, button) {
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!activeTab?.id) {
      throw new Error('No active tab found');
    }
    
    if (!/^https?:\/\//i.test(activeTab.url || '')) {
      throw new Error('Cannot highlight on this page');
    }
    
    await chrome.tabs.sendMessage(activeTab.id, {
      type: 'HIGHLIGHT_ELEMENT',
      selector: violation.elementSelector || null
    });
    
  } catch (error) {
    displayError(error);
  }
}

async function explainViolation(violation, button) {
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = 'Generating...';
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'REQUEST_AI_EXPLANATION',
      issueData: violation
    });
    
    if (!response?.success) {
      throw new Error(response?.error || 'AI explanation failed');
    }
    
    violation.aiExplanation = response.explanation || '';
    
    const explanationContainer = document.querySelector(`.ai-explanation-container[data-id="${violation.id}"]`);
    if (explanationContainer) {
      explanationContainer.innerHTML = formatAiExplanation(violation.aiExplanation);
    }
    
  } catch (error) {
    displayError(error);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

// Generate AI alt text preview (Advanced Feature!)
async function generateAltTextPreview(violation, button) {
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = '🪄 Generating...';
  
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!activeTab?.id) {
      throw new Error('No active tab found');
    }
    
    // Get image context from the page
    const imageContext = await chrome.tabs.sendMessage(activeTab.id, {
      type: 'GET_IMAGE_CONTEXT',
      selector: violation.elementSelector
    });
    
    if (!imageContext?.success) {
      throw new Error('Could not get image context');
    }
    
    // Request AI-generated alt text
    const response = await chrome.runtime.sendMessage({
      type: 'GENERATE_ALT_TEXT',
      imageData: imageContext.data
    });
    
    if (!response?.success) {
      throw new Error(response?.error || 'AI alt text generation failed');
    }
    
    const altText = response.altText || '';
    violation.suggestedAltText = altText;
    
    // Display the preview
    const previewContainer = document.querySelector(`.alt-text-preview-container[data-id="${violation.id}"]`);
    if (previewContainer) {
      previewContainer.innerHTML = `
        <div class="alt-text-preview">
          <div class="alt-preview-header">
            <span class="ai-badge">🪄 AI Generated</span>
          </div>
          <div class="alt-preview-content">
            ${altText ? `
              <div class="alt-preview-label">Suggested Alt Text:</div>
              <div class="alt-preview-text">"${escapeHtml(altText)}"</div>
              <div class="alt-preview-actions">
                <button class="action-button primary small" data-action="apply-suggested-alt" data-id="${violation.id}">✓ Use This Alt Text</button>
              </div>
            ` : `
              <div class="alt-preview-decorative">
                <span>🎨 This image appears to be <strong>decorative</strong></span>
                <div class="alt-preview-label">Recommended: Use empty alt text (alt="")</div>
                <button class="action-button primary small" data-action="apply-decorative-alt" data-id="${violation.id}">✓ Mark as Decorative</button>
              </div>
            `}
          </div>
        </div>
      `;
      
      // Add click handlers for the new buttons
      previewContainer.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const action = e.target.getAttribute('data-action');
          if (action === 'apply-suggested-alt' || action === 'apply-decorative-alt') {
            await applyGeneratedAltText(violation, altText);
          }
        });
      });
    }
    
    button.textContent = '✓ Generated';
    button.classList.add('success');
    
  } catch (error) {
    console.error('[Web-for-All Popup] Alt text generation error:', error);
    displayError(error);
    button.textContent = originalText;
    button.disabled = false;
  }
}

// Apply the AI-generated alt text
async function applyGeneratedAltText(violation, altText) {
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!activeTab?.id) {
      throw new Error('No active tab found');
    }
    
    // Apply the fix with the generated alt text
    const fixResult = await chrome.tabs.sendMessage(activeTab.id, {
      type: 'APPLY_GENERATED_ALT',
      selector: violation.elementSelector,
      altText: altText
    });
    
    if (!fixResult?.success) {
      throw new Error(fixResult?.error || 'Failed to apply alt text');
    }
    
    // Track the fix
    state.fixesApplied++;
    state.timeSaved += estimateTimeSaved('Images');
    
    // Show success message
    const previewContainer = document.querySelector(`.alt-text-preview-container[data-id="${violation.id}"]`);
    if (previewContainer) {
      previewContainer.innerHTML = `
        <div class="fix-success">
          ✅ Alt text applied successfully!
        </div>
      `;
    }
    
    // Re-scan after a short delay
    setTimeout(() => {
      console.log('[Web-for-All Popup] Re-scanning after alt text application...');
      handleScanRequest();
    }, 1500);
    
  } catch (error) {
    displayError(error);
  }
}

// Apply a single AI fix
async function applySingleFix(violation, button) {
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = '⏳ Applying...';
  
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!activeTab?.id) {
      throw new Error('No active tab found');
    }
    
    // Get AI suggestion first
    const response = await chrome.runtime.sendMessage({
      type: 'REQUEST_AI_EXPLANATION',
      issueData: violation
    });
    
    if (!response?.success) {
      throw new Error('Failed to generate fix');
    }
    
    // Apply the fix
    const fixResult = await chrome.tabs.sendMessage(activeTab.id, {
      type: 'APPLY_AI_FIX',
      violation: violation,
      aiSuggestion: response.explanation
    });
    
    console.log('[Web-for-All Popup] Fix result:', fixResult);
    
    if (!fixResult?.success) {
      throw new Error(fixResult?.error || 'Fix application failed');
    }
    
    // Track the fix
    state.fixesApplied++;
    state.timeSaved += estimateTimeSaved(violation.category);
    
    // Update UI
    button.textContent = '✓ Fixed';
    button.classList.add('success');
    setTimeout(() => {
      button.disabled = true;
    }, 1000);
    
    // Re-scan to update score (wait a bit longer for DOM to settle)
    console.log('[Web-for-All Popup] Scheduling re-scan in 2 seconds...');
    setTimeout(() => {
      console.log('[Web-for-All Popup] Re-scanning now...');
      handleScanRequest();
    }, 2000);
    
  } catch (error) {
    console.error('[Web-for-All Popup] Fix failed:', error);
    displayError(error);
    button.textContent = originalText;
    button.disabled = false;
  }
}

// Auto-fix all handler
async function handleAutoFixAll() {
  const autoFixAllBtn = document.getElementById('autoFixAllBtn');
  if (!autoFixAllBtn || !state.currentReport) return;
  
  autoFixAllBtn.disabled = true;
  const originalText = autoFixAllBtn.textContent;
  
  try {
    // Get top 10 fixable violations
    const fixableViolations = state.currentReport.violations
      .filter(v => v.canAutoFix)
      .slice(0, 10);
    
    if (fixableViolations.length === 0) {
      throw new Error('No auto-fixable issues found');
    }
    
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!activeTab?.id) {
      throw new Error('No active tab found');
    }
    
    // Save initial report if not saved
    if (!state.initialReport) {
      state.initialReport = JSON.parse(JSON.stringify(state.currentReport));
      console.log('[Web-for-All Popup] Saved initial report:', state.initialReport.complianceScore);
    }
    
    let successfulFixes = 0;
    
    // Apply fixes one by one
    for (let i = 0; i < fixableViolations.length; i++) {
      const violation = fixableViolations[i];
      autoFixAllBtn.textContent = `⚡ Fixing ${i + 1}/${fixableViolations.length}...`;
      
      try {
        // Get AI suggestion
        const response = await chrome.runtime.sendMessage({
          type: 'REQUEST_AI_EXPLANATION',
          issueData: violation
        });
        
        if (response?.success) {
          // Apply fix
          const fixResult = await chrome.tabs.sendMessage(activeTab.id, {
            type: 'APPLY_AI_FIX',
            violation: violation,
            aiSuggestion: response.explanation
          });
          
          console.log('[Web-for-All Popup] Fix result:', fixResult);
          
          if (fixResult?.success) {
            state.fixesApplied++;
            state.timeSaved += estimateTimeSaved(violation.category);
            successfulFixes++;
            console.log('[Web-for-All Popup] Successfully fixed:', violation.category);
          }
        }
      } catch (err) {
        console.error('[Web-for-All Popup] Failed to fix:', violation.id, err);
      }
      
      // Small delay between fixes
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    
    autoFixAllBtn.textContent = `✓ Applied ${successfulFixes} Fixes`;
    console.log('[Web-for-All Popup] Total fixes applied:', successfulFixes);
    
    // Re-scan to update score (wait longer for all DOM changes to settle)
    console.log('[Web-for-All Popup] Scheduling re-scan in 2 seconds...');
    setTimeout(() => {
      console.log('[Web-for-All Popup] Re-scanning now...');
      handleScanRequest();
    }, 2000);
    
  } catch (error) {
    displayError(error);
    autoFixAllBtn.textContent = originalText;
  } finally {
    setTimeout(() => {
      autoFixAllBtn.disabled = false;
      autoFixAllBtn.textContent = originalText;
    }, 3000);
  }
}

// User overlay handlers
async function handleHighContrastToggle() {
  const btn = document.getElementById('highContrastBtn');
  if (!btn) return;
  
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) throw new Error('No active tab');
    
    await chrome.tabs.sendMessage(activeTab.id, {
      type: 'TOGGLE_HIGH_CONTRAST'
    });
    
    btn.classList.toggle('active');
  } catch (error) {
    displayError(error);
  }
}

async function handleSimpleTypographyToggle() {
  const btn = document.getElementById('simpleTypographyBtn');
  if (!btn) return;
  
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) throw new Error('No active tab');
    
    await chrome.tabs.sendMessage(activeTab.id, {
      type: 'TOGGLE_SIMPLIFIED_TYPOGRAPHY'
    });
    
    btn.classList.toggle('active');
  } catch (error) {
    displayError(error);
  }
}

async function handleJumpMenuToggle() {
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) throw new Error('No active tab');
    
    await chrome.tabs.sendMessage(activeTab.id, {
      type: 'SHOW_JUMP_MENU'
    });
  } catch (error) {
    displayError(error);
  }
}

// Estimate time saved for a fix (in minutes)
function estimateTimeSaved(category) {
  const timeEstimates = {
    'Images': 3,           // Manual: 5 min, Auto: 2 min → saves 3 min
    'Color Contrast': 8,   // Manual: 10 min, Auto: 2 min → saves 8 min
    'Keyboard Navigation': 5, // Manual: 8 min, Auto: 3 min → saves 5 min
    'Forms': 4,            // Manual: 6 min, Auto: 2 min → saves 4 min
    'Semantic HTML': 2,    // Manual: 4 min, Auto: 2 min → saves 2 min
    'Media': 3,            // Manual: 5 min, Auto: 2 min → saves 3 min
    'Viewport': 2          // Manual: 3 min, Auto: 1 min → saves 2 min
  };
  
  return timeEstimates[category] || 3;
}

function formatAiExplanation(markdown) {
  const escaped = escapeHtml(markdown)
    .replace(/^- /gm, '• ')
    .replace(/\n/g, '<br>');
  return `<div class="ai-explanation">${escaped}</div>`;
}

// Export functionality
function handleExportRequest() {
  if (!state.currentReport) return;
  
  const filteredViolations = applyFilters(state.currentReport.violations);
  const timestamp = new Date().toLocaleString();
  
  const styles = `
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; padding: 32px; color: #0f1419; background: #fff; }
      h1 { margin: 0 0 8px; font-size: 28px; }
      .meta { color: #718096; margin-bottom: 24px; }
      .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; font-weight: 700; margin-left: 12px; border: 2px solid; }
      .tier-a { background: #14b8a6; color: #fff; border-color: #0d9488; }
      .tier-b { background: #0ea5e9; color: #fff; border-color: #0284c7; }
      .tier-c { background: #fbbf24; color: #fff; border-color: #f59e0b; }
      .tier-needs-work { background: #ff6b6b; color: #fff; border-color: #fa5252; }
      .summary { margin: 24px 0; }
      .violation { border: 2px solid #e2e8f0; border-radius: 16px; padding: 18px; margin: 16px 0; background: #f7fafc; }
      .violation-header { display: flex; justify-content: space-between; margin-bottom: 8px; }
      .category { font-weight: 700; color: #0f1419; }
      .severity { text-transform: uppercase; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; }
      .severity-critical { color: #ff6b6b; }
      .severity-moderate { color: #fbbf24; }
      .severity-minor { color: #14b8a6; }
      pre { background: #0f1419; color: #14b8a6; border: 2px solid #2d3748; border-radius: 12px; padding: 14px; overflow: auto; }
      img { max-width: 100%; border-radius: 12px; border: 2px solid #e2e8f0; }
    </style>
      .image-preview { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px; margin-top: 12px; }
      @media print { .no-print { display: none; } }
    </style>
  `;
  
  const score = Math.round(state.currentReport.complianceScore);
  const tier = calculateComplianceTier(score);
  const tierClass = getTierClassName(tier);
  
  const violationsHtml = filteredViolations.map(v => {
    const imageSrc = (v.category || '').toLowerCase() === 'images' 
      ? extractImageSource(v.codeSnippet) || extractImageSource(v.fixSuggestion)
      : '';
    
    return `
      <div class="violation">
        <div class="violation-header">
          <div class="category">${escapeHtml(v.category || 'Issue')}</div>
          <div class="severity severity-${escapeHtml((v.severityLevel || 'minor').toLowerCase())}">
            ${escapeHtml(v.severityLevel || 'minor')}
          </div>
        </div>
        <div>${escapeHtml(v.description || '')}</div>
        ${v.codeSnippet ? `<pre>${escapeHtml(v.codeSnippet)}</pre>` : ''}
        ${v.fixSuggestion ? `<div><strong>Fix:</strong> ${escapeHtml(v.fixSuggestion)}</div>` : ''}
        ${imageSrc ? `<div class="image-preview"><img src="${escapeHtml(imageSrc)}" alt=""></div>` : ''}
        ${v.aiExplanation ? `<div style="margin-top: 12px; color: #6b7280;">${escapeHtml(v.aiExplanation).replace(/^- /gm, '• ').replace(/\n/g, '<br>')}</div>` : ''}
      </div>
    `;
  }).join('');
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      ${styles}
    </head>
    <body>
      <div class="no-print" style="text-align: right;">
        <button onclick="window.print()" style="padding: 8px 16px; cursor: pointer;">Print / Save as PDF</button>
      </div>
      <h1>Web-for-All Accessibility Report <span class="badge ${tierClass}">${tier}</span></h1>
      <div class="meta">Generated: ${escapeHtml(timestamp)}</div>
      <div class="summary">
        <strong>${score}%</strong> compliance score — 
        ${state.currentReport.passedChecks}/${state.currentReport.totalChecks} checks passed — 
        ${filteredViolations.length} violations (filtered view)
      </div>
      ${violationsHtml}
      <script>window.print();</script>
    </body>
    </html>
  `;
  
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  chrome.tabs.create({ url });
}

// Utility functions
function assignUniqueIds(report) {
  let counter = 0;
  report.violations.forEach(v => {
    if (!v.id) v.id = `v${++counter}`;
  });
  return report;
}

function calculateComplianceTier(score) {
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 50) return 'C';
  return 'Needs Work';
}

function getTierClassName(tier) {
  return `tier-${tier.toLowerCase().replace(/\s+/g, '-')}`;
}

function getTierColor(tier) {
  const colors = {
    'A': '#10b981',   // Green
    'B': '#3b82f6',   // Blue
    'C': '#f59e0b',   // Yellow
    'Needs Work': '#ef4444'  // Red
  };
  return colors[tier] || '#a0aec0';
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return String(text).replace(/[&<>"']/g, char => map[char]);
}

function extractImageSource(text) {
  if (!text) return null;
  const match = String(text).match(/src\s*=\s*["']([^"']+)["']/i);
  return match ? match[1] : null;
}

// Initialize on load
initializeEventListeners();
