import './styles/main.css';
import { renderHome } from './home';
import { MODES } from './modes/registry';
import { renderOptions } from './options';
import { startRouter, type Routes } from './router';

const routes: Routes = { '/': renderHome, '/options': renderOptions };
for (const mode of MODES) Object.assign(routes, mode.routes);

startRouter(document.getElementById('app')!, routes);
