/* CloudSchool.ai brand remap for sites that use the Tailwind Play CDN.
   Points Tailwind's sky/blue/cyan scales at the brand blues, slate-950 at Midnight, and the
   sans font at Inter, so existing utility classes render in brand colours. Topic accents
   (violet, emerald, rose...) are left alone. Source: github.com/cloudschoolai/sitemap network/brand. */
(function () {
  if (!window.tailwind) return;
  var BLUE = { 50: '#EAF4FF', 100: '#D3E8FE', 200: '#A8D1FD', 300: '#6DB3FA', 400: '#3A9CF8', 500: '#0787F6',
    600: '#0670D2', 700: '#0558A6', 800: '#06447F', 900: '#08284F', 950: '#051A34' };
  var CYAN = { 50: '#EEFBFF', 100: '#DDF6FE', 200: '#B5EBFD', 300: '#7DD3FC', 400: '#0DBFFA', 500: '#0BA8DE',
    600: '#0A8FBD', 700: '#0E7490', 800: '#0B5E78', 900: '#0C4A5E', 950: '#082F3C' };
  var c = window.tailwind.config || {};
  c.theme = c.theme || {};
  var x = c.theme.extend = c.theme.extend || {};
  x.colors = Object.assign({}, x.colors || {}, {
    sky: BLUE, blue: BLUE, cyan: CYAN,
    navy: { 50: '#EEF3F9', 100: '#D5E0EE', 300: '#7F9BC0', 500: '#3D6AA8', 700: '#154B8C', 800: '#0E3A6E', 900: '#08284F', 950: '#051A34', DEFAULT: '#08284F' },
    slate: { 950: '#070B14' }
  });
  x.fontFamily = Object.assign({}, x.fontFamily || {}, {
    sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
    mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
  });
  window.tailwind.config = c;
})();
