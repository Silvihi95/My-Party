import {button, el} from '../js/ui.js';
import {connectedRoute, toggleNeighbors} from './explore-model.js';

export function tactile(parent, symbol, label, action, style = '') {
  return button(symbol, action, parent, {'aria-label':label,title:label,class:'tactile ' + style});
}

function engraved(parent, text) {
  return el('p', text, parent, {class:'engraving'});
}

export function evidence(pages, parent, draft, play) {
  const volume = el('article','',parent,{class:'folio'});
  const leaf = el('div','',volume,{class:'leaf'});
  const nav = el('div','',volume,{class:'leaf-nav'});
  const previous = tactile(nav,'‹','Vorherige Seite',() => turn(-1));
  const next = tactile(nav,'›','Nächste Seite',() => turn(1));
  const number = el('span','',nav,{'aria-live':'polite'});
  draft.page ??= 0;

  function turn(offset) {
    draft.page += offset;
    play('page');
    render();
  }

  function render() {
    const page = pages[draft.page];
    leaf.replaceChildren();
    leaf.dataset.leaf = String(draft.page % 2);
    el('p',typeof page === 'string' ? page : page.text,leaf);
    if (typeof page !== 'string' && page.diagram === 'board') {
      const drawing = el('div','',leaf,{class:'ink-map',role:'img','aria-label':'Zeichnung. Zeilen: ' +
        [0,3,6].map(index => page.cells.slice(index,index+3).join(' ')).join(' / ')});
      page.cells.forEach(sign => el('span',sign,drawing,{'aria-hidden':'true'}));
    }
    previous.disabled = draft.page === 0;
    next.disabled = draft.page === pages.length - 1;
    number.textContent = (draft.page + 1) + ' / ' + pages.length;
  }
  render();
}

export function compartment(object, parent, draft, claimed, take, play) {
  const casing = el('div','',parent,{class:'compartment','data-furniture':object.furniture || 'drawer'});
  const inside = el('div','',casing,{class:'compartment-inner'});
  const takeButton = tactile(inside,'◈ ' + object.item,object.item + ' aufnehmen',take,'found-item');
  const cover = el('div','',casing,{class:'compartment-cover'});
  const pull = tactile(cover,'','Fach öffnen',() => {
    draft.open = true;
    play('drawer');
    update();
    if (!claimed) takeButton.focus();
  },'pull');
  const caption = engraved(parent, '');
  function update() {
    const open = Boolean(claimed || draft.open);
    casing.toggleAttribute('data-open',open);
    cover.inert = Boolean(open);
    pull.tabIndex = open ? -1 : 0;
    takeButton.hidden = !open || claimed;
    caption.textContent = !open ? 'Das Fach ist geschlossen.' : claimed ? 'Das Fach ist leer.' : object.text;
  }
  update();
}

function slotPicker(parent, held, selected, pick) {
  const row = el('div','',parent,{class:'detail-items'});
  for (const item of held) {
    const token = button(item.name, () => pick(item.id), row, {
      class:'inventory-chip', 'aria-pressed':String(selected === item.id), draggable:'true'});
    token.ondragstart = event => {
      event.dataTransfer.setData('text/plain',item.id);
      event.dataTransfer.effectAllowed = 'copy';
    };
  }
}

export function socket(object, parent, held, selected, choose, use) {
  const current = held.find(item => item.id === selected);
  const position = tactile(parent, current ? '◈' : '＋','Ausgewählten Gegenstand einsetzen',() => {
    if (current) use(current.id);
  },'socket-port');
  position.disabled = !current;
  position.ondragover = event => event.preventDefault();
  position.ondrop = event => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain');
    if (held.some(item => item.id === id)) use(id);
  };
  engraved(parent,current ? current.name : 'Wähle einen Gegenstand für die Fassung.');
  slotPicker(parent,held,selected,choose);
}

export function workbench(parent, selected, draft, held, repaint, mix) {
  const work = el('div','',parent,{class:'workbench'});
  for (let i=0;i<2;i++) {
    const current = held.find(item => item.id === draft.slots[i]);
    const socket = tactile(work,current?.name || '＋','Gegenstand in Ablage ' + (i + 1) + ' platzieren',() => {
      draft.slots[i] = draft.slots[i] === selected ? null : selected;
      repaint();
    },'work-slot');
    socket.ondragover = e => e.preventDefault();
    socket.ondrop = e => {
      e.preventDefault();
      const id=e.dataTransfer.getData('text/plain');
      if (!held.some(item=>item.id===id)) return;
      draft.slots[i]=id;
      repaint();
    };
  }
  slotPicker(parent,held,selected,id=>repaint(id));
  const ready = draft.slots[0] && draft.slots[1] && draft.slots[0] !== draft.slots[1];
  const control = tactile(parent,'◆','Beide Gegenstände zusammensetzen',() => mix(draft.slots),'actuator');
  control.disabled = !ready;
  engraved(parent,'Wähle zwei Funde aus und lege sie in die Ablagen.');
}

export function instrument(object, parent, draft, submit, play) {
  const type = object.type;
  const isGrid = type === 'route' || type === 'panel';
  const face = el('div','',parent,{class:'mechanical-face','data-type':type});
  const working = el('div','',face,{class:'instrument-working'});
  const stack = el('div','',working,{class:isGrid ? 'tile-board' : 'wheel-row'});
  const output = el('output','',working,{class:'instrument-output'});
  const bar = el('div','',face,{class:'instrument-bar'});
  let keys;
  let reset;
  const defaults = () => ['panel','swap'].includes(type) ? [...object.initial] : type === 'wheel' ?
    Array(object.count).fill(object.faces[0]) : [];
  draft.values ??= defaults();
  const values = () => draft.values;

  function touch(index,tile) {
    if (type === 'wheel') {
      const next = object.faces.indexOf(values()[index]) + 1;
      values()[index] = object.faces[next % object.faces.length];
    } else if (type === 'swap') {
      if (draft.selection === index) draft.selection = null;
      else if (Number.isInteger(draft.selection)) {
        const first = draft.selection;
        [values()[first],values()[index]] = [values()[index],values()[first]];
        draft.selection = null;
      } else draft.selection = index;
    } else if (type === 'panel') draft.values = toggleNeighbors(values(), index);
    else if (type === 'sequence' && values().length < object.count) values().push(tile);
    else if (type === 'route') {
      if (values().at(-1) === tile) values().pop();
      else if (values().length < object.length &&
        (values().length || tile === object.start) &&
        !values().includes(tile) && connectedRoute(values(), tile, object.size)) values().push(tile);
      else {
        play('blocked');
        return;
      }
    }
    play('click');
    update();
  }

  if (type === 'wheel') {
    keys = values().map((_, index)=>tactile(stack,'','Walze ' + (index + 1),() => touch(index),'drum'));
  } else if (type === 'swap') {
    keys = values().map((_,index)=>tactile(stack,'','Tafel ' + (index + 1),() => touch(index),'engraved-tile'));
  } else if (isGrid) {
    const tiles = type === 'panel' ? object.initial.length : object.size ** 2;
    keys = Array.from({length:tiles},(_,index) => tactile(stack,'','Feld ' + (index + 1),() => touch(index,index),'tile'));
  } else keys = object.faces.map((tile,index)=>tactile(stack,tile,'Signal ' + tile,() => touch(index,tile),'rocker'));

  reset = tactile(bar,'↺','Mechanismus zurücksetzen',() => {
    draft.values = defaults();
    draft.selection = null;
    play('click');
    update();
  });
  const control = tactile(bar,'◆','Mechanismus auslösen',() => submit([...values()]),'actuator');
  function update() {
    if (type === 'wheel') {
      keys.forEach((key,i) => {
        key.textContent = values()[i];
        key.setAttribute('aria-label','Walze ' + (i + 1) + ', ' + values()[i]);
      });
      output.value = '';
    } else if (type === 'swap') {
      keys.forEach((key,i) => {
        key.textContent = values()[i];
        key.setAttribute('aria-label','Tafel ' + (i + 1) + ', ' + values()[i]);
        key.setAttribute('aria-pressed',String(draft.selection === i));
      });
      output.value = '';
    } else if (type === 'panel') {
      keys.forEach((key,i) => {
        key.textContent = values()[i] ? '●' : '○';
        key.setAttribute('aria-pressed',String(Boolean(values()[i])));
      });
      output.value = '';
    } else if (type === 'route') {
      keys.forEach((key,i) => {
        const order = values().indexOf(i);
        key.textContent = i === object.start ? '◎' : i === object.goal ? '◆' : '·';
        key.setAttribute('aria-pressed',String(order >= 0));
        key.dataset.order = order < 0 ? '' : String(order + 1);
        const adjacent = [values()[order - 1],values()[order + 1]];
        key.dataset.links = order < 0 ? '' : [
          adjacent.includes(i + 1) && i % 3 < 2 ? 'right' : '',
          adjacent.includes(i - 1) && i % 3 > 0 ? 'left' : '',
          adjacent.includes(i - 3) ? 'up' : '',
          adjacent.includes(i + 3) ? 'down' : ''
        ].filter(Boolean).join(' ');
        key.replaceChildren(el('span',key.textContent));
      });
      output.value = values().length + ' / ' + object.length;
    } else {
      keys.forEach(key => { key.disabled = values().length >= object.count; });
      output.value = Array.from({length:object.count},(_,i) => values()[i] || '◦').join('  ');
    }
    control.disabled = type === 'route'
      ? values().length !== object.length || values().at(-1) !== object.goal
      : type === 'sequence' && values().length !== object.count;
    reset.disabled = String(values()) === String(defaults());
  }
  update();
}
