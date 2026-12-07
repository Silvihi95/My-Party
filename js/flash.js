(function () {
  function run(root, names, finish, mode = 0) {
    const variants = [
      {instruction: 'Drückt erst beim Signal „Jetzt!“', signals: ['Wartet …', 'Noch warten …', 'Jetzt!'], target: 2},
      {instruction: 'Drückt beim Kreis.', signals: ['Dreieck ▲', 'Quadrat ■', 'Kreis ●'], target: 2},
      {instruction: 'Drückt beim Wort BLITZ.', signals: ['DONNER', 'WIND', 'BLITZ'], target: 2}
    ];
    const variant = variants[mode % variants.length];
    const make = (tag, text, parent = root) => {
      const element = document.createElement(tag); element.textContent = text; parent.append(element); return element;
    };
    make('p', variant.instruction);
    const signal = make('h2', variant.signals[0]);
    signal.setAttribute('aria-live', 'polite');
    const duel = make('div', '');
    duel.className = 'duel flash-pads';
    let ready = false, ended = false, timeout;
    const pads = [1, 0].map(team => {
      const pad = make('button', names[team], duel);
      pad.type = 'button';
      const hit = () => {
        if (ended) return;
        ended = true;
        clearTimeout(timeout);
        pads.forEach(button => { button.disabled = true; });
        signal.textContent = ready ? names[team] + ' war schneller!' : names[team] + ' war zu früh!';
        PartyFX.sound(ready ? 'right' : 'wrong');
        finish(ready ? team : 1 - team);
      };
      pad.addEventListener('pointerdown', event => { if (event.button === 0) hit(); });
      pad.addEventListener('click', event => { if (event.detail === 0) hit(); });
      return pad;
    });
    function update(step) {
      timeout = setTimeout(() => {
        if (step === variant.target) {
          ready = true;
          signal.textContent = variant.signals[step];
          pads.forEach(pad => pad.classList.add('flash-ready'));
        } else {
          signal.textContent = variant.signals[step];
          update(step + 1);
        }
      }, 550 + Math.random() * (step === variant.target ? 3000 : 1200));
    }
    update(1);
    return () => { ended = true; clearTimeout(timeout); };
  }
  window.PartyFlash = {run};
})();
