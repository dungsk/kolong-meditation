// Entry point: the shared frame (shell.js) around the meditation screen.
import { ST } from './store.js';
import { sync } from './drive.js';
import { SP } from './config.js';
import { render, chipText, isRunning, pref } from './meditate.js';
import { $ } from './ui.js';
import { startShell } from './shell.js';

$('medImg').src = SP.lying;
await startShell({ render: () => { if (!isRunning()) render(); }, chip: chipText });

window.kolong = { ST, pref, sync }; // for debugging in the browser console
