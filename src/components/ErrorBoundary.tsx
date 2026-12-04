import { Component } from 'react';
import type { ReactNode } from 'react';
import { db } from '../lib/appdb';
import { exportAll } from '../lib/db';
import { downloadFile } from '../lib/notebook';
import { msg } from '../messages';

/** If a screen breaks, say so plainly and keep the user's chats reachable. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  private save = async () => {
    try {
      const data = await exportAll(db);
      downloadFile('offline-writer-backup.json', 'application/json', JSON.stringify(data, null, 2));
    } catch {
      /* nothing more can be done here */
    }
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="view gut" role="alert">
        <h1>{msg.crash.title}</h1>
        <p className="muted">{msg.crash.body}</p>
        <div className="row">
          <button className="btn primary" type="button" onClick={() => window.location.reload()}>
            {msg.crash.reload}
          </button>
          <button className="btn" type="button" onClick={this.save}>
            {msg.crash.save}
          </button>
        </div>
      </main>
    );
  }
}
