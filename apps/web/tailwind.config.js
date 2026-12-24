// The brand colours as classes: text-done, bg-success/20. The values are the CSS
// variables in index.css, so a Partner's colours reach these too.
const brand = name => `color-mix(in srgb, var(--color-${name}) calc(<alpha-value> * 100%), transparent)`;

export default {content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
theme: {
  extend: {
    colors: {
      primary: brand('primary'),
      secondary: brand('secondary'),
      done: brand('done'),
      success: brand('success')
    }
  }
},}