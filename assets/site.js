const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function closeMenu() {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
const search = document.querySelector('#lookup');
if (search) {
  const cards = [...document.querySelectorAll('.people-grid .tile')];
  const filters = [...document.querySelectorAll('.filters button')];
  const count = document.querySelector('.count');
  const empty = document.querySelector('#empty');
  let role = '전체';
  function update() {
    const term = search.value.trim().toLocaleLowerCase();
    let found = 0;
    for (const card of cards) {
      const visible = (role === '전체' || card.dataset.role === role) && card.dataset.search.toLocaleLowerCase().includes(term);
      card.hidden = !visible;
      if (visible) found++;
    }
    count.textContent = '연구원 ' + found + '명';
    empty.hidden = found > 0;
  }
  for (const button of filters) button.addEventListener('click', () => {
    role = button.textContent;
    for (const item of filters) item.setAttribute('aria-pressed', String(item === button));
    update();
  });
  search.addEventListener('input', update);
}
