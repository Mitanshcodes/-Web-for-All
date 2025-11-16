// Web-for-All Animations Module
// Handles UI animations and transitions using Motion.js

import { animate, stagger } from 'motion';

// Export animation utilities for use in popup
export { animate, stagger };

// Helper function to animate elements with a fade-in effect
export function fadeIn(element, options = {}) {
  const defaultOptions = {
    opacity: [0, 1],
    transform: ['translateY(10px)', 'translateY(0)'],
    ...options
  };
  
  return animate(element, defaultOptions, {
    duration: 0.4,
    easing: 'ease-out'
  });
}

// Helper function to animate elements with a slide effect
export function slideIn(element, direction = 'up', options = {}) {
  const transforms = {
    up: ['translateY(20px)', 'translateY(0)'],
    down: ['translateY(-20px)', 'translateY(0)'],
    left: ['translateX(-20px)', 'translateX(0)'],
    right: ['translateX(20px)', 'translateX(0)']
  };
  
  const defaultOptions = {
    opacity: [0, 1],
    transform: transforms[direction] || transforms.up,
    ...options
  };
  
  return animate(element, defaultOptions, {
    duration: 0.5,
    easing: [0.4, 0, 0.2, 1]
  });
}

// Helper function for staggered list animations
export function staggerList(selector, options = {}) {
  const elements = document.querySelectorAll(selector);
  
  const defaultOptions = {
    opacity: [0, 1],
    transform: ['translateY(10px)', 'translateY(0)'],
    ...options
  };
  
  return animate(
    elements,
    defaultOptions,
    {
      duration: 0.4,
      delay: stagger(0.05),
      easing: 'ease-out'
    }
  );
}

// Helper function for scale animations
export function scaleIn(element, options = {}) {
  const defaultOptions = {
    opacity: [0, 1],
    scale: [0.9, 1],
    ...options
  };
  
  return animate(element, defaultOptions, {
    duration: 0.3,
    easing: [0.34, 1.56, 0.64, 1]
  });
}

// Helper function for counting animations
export function animateCounter(element, from, to, options = {}) {
  return animate(from, to, {
    duration: options.duration || 1.2,
    easing: options.easing || 'ease-out',
    onUpdate: (latest) => {
      element.textContent = Math.round(latest);
    }
  });
}

// Helper function for progress bar animations
export function animateProgressBar(element, percentage, color, options = {}) {
  return animate(
    element,
    {
      scaleX: [0, percentage / 100],
      backgroundColor: [options.fromColor || '#1a1d24', color]
    },
    {
      duration: options.duration || 1.5,
      easing: options.easing || 'ease-out'
    }
  );
}

console.log('[Web-for-All] Animations module loaded');
