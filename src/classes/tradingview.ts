import WebSocket from 'ws';
import merge from 'lodash.merge';

import type { TradingViewOptions } from '../types/tradingview_options';
import { tradingview_options } from '../defaults/tradingview_options';

const format_message = (message: string | object) => {
  message = typeof message === 'object' ? JSON.stringify(message) : message;

  return `~m~${String(message.length)}~m~${message}`;
};

const parse_messages = (messages: string) =>
  messages
    .replace(/~h~/g, '')
    .split(/~m~[0-9]{1,}~m~/g)
    .map((part) => {
      if (!part) {
        return false;
      }

      try {
        return JSON.parse(part) as object;
      } catch {
        return part;
      }
    })
    .filter((part) => part !== false);

export class TradingView {
  private readonly options: TradingViewOptions;

  public constructor(options: TradingViewOptions) {
    this.options = merge({}, tradingview_options, options);

    void this.init();
  }

  private async init() {
    const ws = new WebSocket('wss://data.tradingview.com/socket.io/websocket?from=chart&type=chart', {
      headers: {
        Origin: 'https://tradingview.com',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:158.0) Gecko/20100101 Firefox/158.0'
      }
    });

    const session_id = `cs_${Math.random().toString(36).substring(2, 12)}`;

    ws.on('open', () => {
      ws.send(format_message({ m: 'set_auth_token', p: ['unauthorized_user_token'] }));

      ws.send(format_message({ m: 'chart_create_session', p: [session_id] }));
    });

    ws.on('message', (message) => {
      const data = message.toString('utf-8');

      if (message.includes('~h~')) {
        if (message.match(/~m~\d+~m~~h~(\d+)/)) {
          ws.send(format_message(`~h~${match[1]}`));
        }
      }
    });
  }
}
