/**
 * In-memory, read-mostly file system for a virtual computer.
 * Paths use forward slashes: 'C:/Documents/archiviste/notes.txt'.
 * User edits (notepad) are stored as overrides in GameState so they persist.
 */
export class VirtualFS {
  constructor(tree, overrides = {}) {
    this.tree = tree;
    this.overrides = overrides; // path -> content
  }

  static split(path) {
    return path.replace(/^C:\/?/i, '').split('/').filter(Boolean);
  }

  static join(...parts) {
    const segs = [];
    for (const p of parts) for (const s of VirtualFS.split(p)) {
      if (s === '..') segs.pop(); else if (s !== '.') segs.push(s);
    }
    return 'C:/' + segs.join('/');
  }

  resolve(path) {
    let node = this.tree;
    for (const seg of VirtualFS.split(path)) {
      if (node.type !== 'dir') return null;
      const key = Object.keys(node.children).find((k) => k.toLowerCase() === seg.toLowerCase());
      if (!key) {
        const extra = this._newFile(VirtualFS.join(path));
        return extra;
      }
      node = node.children[key];
    }
    if (node.type === 'file' && this.overrides[VirtualFS.join(path)] != null) {
      return { ...node, content: this.overrides[VirtualFS.join(path)] };
    }
    return node;
  }

  _newFile(full) {
    return this.overrides[full] != null ? { type: 'file', kind: 'text', content: this.overrides[full], modified: '2006-03-14 16:45' } : null;
  }

  list(path, { hidden = false } = {}) {
    const node = this.resolve(path);
    if (!node || node.type !== 'dir') return [];
    const out = Object.entries(node.children)
      .filter(([, n]) => hidden || !n.hidden)
      .map(([name, n]) => ({ name, path: VirtualFS.join(path, name), ...n, content: undefined, size: n.type === 'file' ? sizeOf(n) : null }));
    // user-created files in this folder
    const prefix = VirtualFS.join(path) + '/';
    for (const p of Object.keys(this.overrides)) {
      if (p.startsWith(prefix) && !p.slice(prefix.length).includes('/') && !out.some((o) => o.path === p)) {
        out.push({ name: p.slice(prefix.length), path: p, type: 'file', kind: 'text', modified: '2006-03-14 16:45', size: this.overrides[p].length });
      }
    }
    return out.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  }

  write(path, content) {
    this.overrides[VirtualFS.join(path)] = String(content).slice(0, 20000);
  }
}

function sizeOf(n) {
  if (n.kind === 'image') return 196662;
  return (n.content || '').length;
}

export function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return `${Math.max(1, Math.ceil(bytes / 1024))} Ko`;
  return `${Math.ceil(bytes / 1024)} Ko`;
}
