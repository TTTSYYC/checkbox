(function(){
  // Use native borders throughout. Unsupported browsers keep a stable rounded-square fallback.
  const native=CSS.supports('corner-shape','superellipse(1.5)')&&!document.currentScript?.hasAttribute('data-preview-fallback');
  document.documentElement.dataset.smoothCorners=native?'native':'fallback';
})();