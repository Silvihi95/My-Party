import {readFileSync, writeFileSync} from 'node:fs';
import {expeditions} from '../adventure/explore-data.js';
import {knownEvents} from '../adventure/explore-model.js';

const file = new URL('../database.rules.json', import.meta.url);
const document = JSON.parse(readFileSync(file, 'utf8'));
const legacy = document.rules.escapeRooms.$code;
const previous = "root.child('escapeRooms')";
const current = "root.child('escapeExpeditions')";
const member = legacy.state['.read'].replaceAll(previous,current);
const selectors = Object.entries(expeditions).map(([id,episode]) => {
  const conditions = [...knownEvents(episode)].map(([key,event]) => {
    const all = [`$event === '${key}'`, ...(event.needs || []).map(dependency =>
      `data.parent().child('${dependency}').isNumber()`)];
    return all.length === 1 ? all[0] : '(' + all.join(' && ') + ')';
  });
  return `(${current}.child($code).child('room').val() === '${id}' && (${conditions.join(' || ')}))`;
});
document.rules.escapeExpeditions = {$code:{
  '.write':legacy['.write'],
  '.validate':"newData.hasChildren(['host','room','progress'])",
  host:legacy.host,
  room:legacy.room,
  slots:JSON.parse(JSON.stringify(legacy.slots).replaceAll(previous,current)),
  progress:{
    '.read':member,
    '.validate':"newData.hasChild('started')",
    started:{'.validate':'newData.isNumber() && newData.val() === now && !data.exists()'},
    $event:{
      '.write':`(${member}) && !data.exists() && newData.isNumber() && (${selectors.join(' || ')})`,
      '.validate':`data.parent().child('started').isNumber() && newData.isNumber() && newData.val() === now && !data.exists()`
    }
  },
  $other:{'.validate':false}
}};
writeFileSync(file, JSON.stringify(document,null,2) + '\n');
