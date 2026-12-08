(() => {
  const nav = document.querySelector('.landing-menu');

  function closeOutside(event) {
    const open = nav.querySelector('details[open]');
    if (open && !open.contains(event.target)) open.open = false;
  }

  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  nav.addEventListener('keydown', event => {
    const open = nav.querySelector('details[open]');
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    open.open = false;
    open.querySelector('summary').focus();
  });
})();
