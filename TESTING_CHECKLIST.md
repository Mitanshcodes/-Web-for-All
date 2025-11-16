# Web-for-All Testing Checklist

## 🔄 Reload Extension
- [ ] Go to `chrome://extensions/`
- [ ] Enable Developer mode
- [ ] Click "Reload" on Web-for-All extension

---

## ✅ Core Functionality Tests

### 1. Basic Scan
- [ ] Click extension icon
- [ ] Click "⚡ Run Accessibility Scan"
- [ ] Verify results card appears with score
- [ ] Verify violations list populates
- [ ] Verify tier badge shows (A/B/C/Needs Work)

### 2. Filters
- [ ] Click "All Pages" dropdown - verify options
- [ ] Click "Category/Severity" - verify filters work
- [ ] Test filtering by category (Images, Color Contrast, etc.)
- [ ] Test filtering by severity (Critical, Moderate, Minor)

### 3. Violation Actions
- [ ] Click "👁 Highlight" - verify element highlights on page
- [ ] Click "💡 Explain" - verify AI explanation appears
- [ ] Verify explanation includes "why this matters" statement

---

## 🤖 AI Auto-Fix Features

### 4. Individual Fix Application
- [ ] Find a violation with "⚡ Apply Fix" button
- [ ] Click "⚡ Apply Fix"
- [ ] Verify button changes to "⏳ Applying..."
- [ ] Verify button changes to "✓ Fixed"
- [ ] Verify page re-scans automatically
- [ ] Verify score improves

### 5. Auto-Fix All
- [ ] Click "⚡ Auto-Fix All Issues" button
- [ ] Verify progress shows (e.g., "⚡ Fixing 3/10...")
- [ ] Verify button changes to "✓ All Fixes Applied"
- [ ] Verify automatic re-scan
- [ ] Verify multiple violations fixed

---

## 📊 Before/After Scorecard

### 6. Score Tracking
- [ ] Perform first scan - verify no Before/After card shows
- [ ] Apply at least one fix
- [ ] Verify Before/After card appears
- [ ] Verify "Before Score" shows initial value
- [ ] Verify "After Score" shows improved value
- [ ] Verify "Improvement" shows positive change (e.g., "+15%")
- [ ] Verify improvement is green colored

### 7. Metrics Display
- [ ] Verify "Fixes Applied" count is accurate
- [ ] Verify "Time Saved" displays (e.g., "45m" or "1h 30m")
- [ ] Apply more fixes - verify metrics update

---

## 👥 User Overlay Features

### 8. High Contrast Mode
- [ ] Click "🎨 High Contrast" button
- [ ] Verify button shows active state (blue gradient)
- [ ] Verify page changes to yellow-on-black theme
- [ ] Verify text is larger and more readable
- [ ] Click again to toggle off
- [ ] Verify page returns to normal

### 9. Simplified Typography
- [ ] Click "📝 Simple Typography" button
- [ ] Verify button shows active state
- [ ] Verify page fonts change to readable style
- [ ] Verify increased letter spacing
- [ ] Verify increased line height
- [ ] Click again to toggle off

### 10. Semantic Jump Menu
- [ ] Click "🎯 Jump Menu" button
- [ ] Verify floating menu appears on page
- [ ] Verify menu lists landmarks (nav, main, footer, etc.)
- [ ] Verify menu lists headings (H1-H6)
- [ ] Click a landmark - verify smooth scroll
- [ ] Click a heading - verify jump to section
- [ ] Drag menu - verify repositionable
- [ ] Close menu

---

## 🎨 UI/UX Tests

### 11. Visual Design
- [ ] Verify dark theme (purple/blue accents)
- [ ] Verify tier badges colored correctly:
  - A = Green (#10b981)
  - B = Blue (#3b82f6)
  - C = Orange (#f59e0b)
  - Needs Work = Red (#ef4444)
- [ ] Verify smooth animations on score counter
- [ ] Verify progress bar animation

### 12. Responsive Behavior
- [ ] Verify popup width is consistent (420px)
- [ ] Verify scrolling works smoothly
- [ ] Verify buttons are clickable
- [ ] Verify hover states work
- [ ] Verify disabled states are visible

---

## 🧪 Edge Cases

### 13. Error Handling
- [ ] Try scanning a non-HTTP page (e.g., chrome://)
- [ ] Verify error message displays
- [ ] Try applying fix when OpenAI API fails
- [ ] Verify graceful error handling

### 14. No Violations Scenario
- [ ] Scan a perfectly accessible page
- [ ] Verify "0 issues found" message
- [ ] Verify Auto-Fix button disabled or hidden

### 15. Many Violations
- [ ] Scan nike.com or complex site
- [ ] Verify 10+ violations display
- [ ] Verify Auto-Fix All only fixes top 10
- [ ] Verify performance is acceptable

---

## 📱 Cross-Site Testing

### Test Sites:
1. **nike.com** - Complex e-commerce
   - [ ] Scan completes
   - [ ] Image violations detected
   - [ ] Color contrast issues found
   - [ ] Auto-fix works

2. **wikipedia.org** - Content-heavy
   - [ ] Scan completes
   - [ ] Semantic HTML issues found
   - [ ] Jump menu shows many headings
   - [ ] High contrast mode works

3. **youtube.com** - Media-rich
   - [ ] Scan completes
   - [ ] Media violations detected
   - [ ] Keyboard nav issues found
   - [ ] User overlays work

4. **github.com** - Web app
   - [ ] Scan completes
   - [ ] Form issues detected
   - [ ] ARIA violations found
   - [ ] All features work

---

## 🚀 Demo Readiness

### 16. Demo Flow
- [ ] Open nike.com
- [ ] Run scan - note initial score (e.g., 62%)
- [ ] Show violations list
- [ ] Click "💡 Explain" on a violation
- [ ] Read AI explanation with user impact
- [ ] Click "⚡ Auto-Fix All Issues"
- [ ] Watch progress indicator
- [ ] Show improved score (e.g., 85%)
- [ ] Point out Before/After card
- [ ] Highlight "Saved 1h 30m"
- [ ] Toggle High Contrast mode
- [ ] Toggle Simple Typography
- [ ] Open Jump Menu
- [ ] Navigate using jump menu

---

## 📊 Success Criteria

All features working:
- ✅ AI Auto-Fix (Individual)
- ✅ AI Auto-Fix (Bulk - Top 10)
- ✅ Before/After Scorecard
- ✅ Time Saved Calculation
- ✅ High Contrast Mode
- ✅ Simplified Typography
- ✅ Semantic Jump Menu
- ✅ Enhanced AI Explanations

No critical bugs:
- ✅ No console errors
- ✅ All buttons functional
- ✅ Animations smooth
- ✅ API calls succeed

Performance:
- ✅ Scan completes in <3 seconds
- ✅ Auto-fix completes in <10 seconds for 10 issues
- ✅ UI responsive and smooth

---

## 🐛 Known Issues to Monitor

- OpenAI API rate limits (if scanning many pages quickly)
- Content script injection on some protected pages
- High Contrast mode may conflict with existing dark modes
- Jump menu positioning on sites with fixed headers

---

## 📝 Notes for Testing

- Always test with Developer Console open (`Cmd+Option+J`)
- Check for any error messages in console
- Test on sites you haven't modified before
- Clear cache if seeing stale results
- Reload extension after any code changes

---

**Last Updated:** After implementing all requested features
**Extension Version:** 1.0.0
**Status:** Ready for Testing ✅
