const strokes = {
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2"/>',
 route:'<circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M9 6h5.5a3 3 0 0 1 0 6h-5a3 3 0 0 0 0 6H15"/>',
 bus:'<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 7h16M4 13h16M7 19v2m10-2v2m-9-5h1m6 0h1"/>',
 'chevron-down':'<path d="m7 10 5 5 5-5"/>','chevron-right':'<path d="m9 6 6 6-6 6"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 4.5 4.5"/>',
 layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 cube:'<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v9"/>',
 focus:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
 building:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1m-6 4h1m4 0h1m-6 4h1m4 0h1m-4 5v-2"/>',
 external:'<path d="M14 3h7v7m0-7L10 14m0-9H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 walk:'<circle cx="14" cy="4" r="1.6"/><path d="m8 21 3-6 3 2 2 4m-5-6 2-6 3 3h3m-6-4-4 2-2 4"/>',
 compass:'<path d="m21 3-6.5 18-3.7-7.8L3 9.5z"/>',
 swap:'<path d="M8 4v15m-3-3 3 3 3-3m5 4V5m-3 3 3-3 3 3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',flag:'<path d="M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
 link:'<path d="m10 13 4-4m-6 3-2 2a3 3 0 0 0 4 5l3-3m-2-8 3-3a3 3 0 1 1 5 5l-2 2"/>',
 rail:'<rect x="4" y="3" width="16" height="15" rx="4"/><path d="M4 11h16M12 4v7m-4 7-3 4m11-4 3 4M8 15h1m6 0h1"/>',
 check:'<path d="m4 12 5 5L20 6"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
 ruler:'<path d="m3 16 13-13 5 5L8 21zM9 10l2 2m2-6 2 2"/>',
 door:'<path d="M3 21h18M6 20V4l11-1v18m-5-10h1"/>',
 book:'<path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v13c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v13"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 path:'<path d="M3 18h4l4-12h3l3 12h4"/>'
};
export function icon(name){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(strokes[name]||'')+'</svg>'}
export function fillIcons(root=document){root.querySelectorAll('i[data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon)})}
