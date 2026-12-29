import { createRoot } from 'react-dom/client';
import { Game } from './game';
import './globals.css';
import './board.css';
import './dojo.css';

createRoot(document.body.appendChild(document.createElement('div'))).render(<Game />);
