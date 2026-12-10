const paths = {
  bolt: '<path d="M14 2 4.5 13.1h6.6L10 22l9.5-12h-6.4z" fill="currentColor" stroke="none"/>',
  book: '<path d="M3 4.5c3.5-1.3 6.4-.9 9 1 2.6-1.9 5.5-2.3 9-1V19c-3.4-1.1-6.3-.7-9 1.2C9.3 18.3 6.4 17.9 3 19zM12 5.5v14"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  cube: '<path d="m12 2.5 9 5v9l-9 5-9-5v-9zM3 7.5l9 5 9-5M12 12.5v9"/>',
  eye: '<path d="M2 12s3.8-6.8 10-6.8S22 12 22 12s-3.8 6.8-10 6.8S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
  focus: '<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="3"/>',
  orbit:
    '<ellipse cx="12" cy="12" rx="10" ry="4.8" transform="rotate(-32 12 12)"/><circle cx="12" cy="12" r="2"/><path d="m16 3 3 .5-1.1 3"/>',
  generator: '<path d="M4 5v7a8 8 0 0 0 16 0V5h-5v7a3 3 0 0 1-6 0V5zM4 8h5m6 0h5"/>',
  thermal:
    '<path d="M12.5 2c1 5-4 5.6-2.5 11 2-1.3 3.2-3.3 3.8-5.3 4 3.7 5.4 6.5 4.1 9.7-1.5 4-7.8 5.5-11.3 1.2C2 13.1 9 7 12.5 2z"/>',
  hydro:
    '<path d="M12 2s-6.3 7.1-6.3 11.4a6.3 6.3 0 0 0 12.6 0C18.3 9.1 12 2 12 2zM9 14c.1 1.8 1.2 3 3.2 3.1"/>',
  nuclear:
    '<ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(32 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-32 12 12)"/><ellipse cx="12" cy="12" rx="3.6" ry="10"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  wind: '<path d="m12 10 .5-8c3.5 2 3.2 5.5.5 8M13 11l7 4c-3.8 2.3-6.3.8-7.5-2.7M11 12l-6.8 3.7c-.2-3.7 2.4-5.7 6.8-5.3M12 13v8m-4 0h8"/><circle cx="12" cy="11" r="1.4"/>',
  solar:
    '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  geothermal: '<path d="M2 19h20M4 15h16M7 11c-3-4 3-4 0-8m5 8c-3-4 3-4 0-8m5 8c-3-4 3-4 0-8"/>',
  tidal: '<path d="M2 9c3-4 5 4 9 0s6 4 11 0M2 14c3-4 5 4 9 0s6 4 11 0M2 19c3-4 5 4 9 0s6 4 11 0"/>',
  biomass: '<path d="M5 17C2 8 10 4 20 3c.3 9-3.3 17-12.6 15M4 21l10-11"/>',
  back: '<path d="m10 5-7 7 7 7M4 12h17"/>',
  flow: '<path d="M2 12h5m10 0h5m-3-3 3 3-3 3"/><path d="m12 7 5 5-5 5-5-5z"/>',
  tune: '<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h2m4 0h12"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
  wave: '<path d="M1 12h3c2 0 2.5-7 5-7 3 0 3.5 14 6 14 2.6 0 3-7 5-7h3"/>',
  reverse: '<path d="m8 5-5 5 5 5M4 10h11a5 5 0 1 1 0 10h-1"/>',
  play: '<path d="m6 3 14 9-14 9z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 4v16m10-16v16" stroke-width="4"/>',
  reset: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] || paths.cube) +
    '</svg>'
  );
}
export function applyIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
}
