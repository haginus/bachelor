import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'examSession';

/** The pages that show data from an examination session, so they can be opened again for another one */
const SESSION_PAGES = ['papers', 'submissions', 'committees', 'written-exam', 'equivalations', 'reports', 'logs'];

/**
 * Remembers the closed examination session that an administrator or a secretary is looking at.
 * Each tab has its own, so that two sessions can be compared.
 */
@Injectable({
  providedIn: 'root'
})
export class SessionSelectionService {

  private readonly document = inject(DOCUMENT);
  private readonly _selectedId = signal<number | null>(Number(sessionStorage.getItem(STORAGE_KEY)) || null);

  /** Null for the active session */
  readonly selectedId = this._selectedId.asReadonly();
  /** The data of closed sessions cannot be changed. */
  readonly isReadOnly = computed(() => this.selectedId() !== null);

  /** Shows the data of a session. The page is loaded again, so that nothing is left from the previous one. */
  select(id: number | null) {
    if(id === null) {
      this.clear();
    } else {
      sessionStorage.setItem(STORAGE_KEY, String(id));
    }
    const { location, baseURI } = this.document;
    const currentPage = SESSION_PAGES.find(page => location.pathname.endsWith(`/admin/${page}`));
    location.assign(new URL(currentPage ? `admin/${currentPage}` : 'admin', baseURI));
  }

  /** Goes back to the active session, without loading the page again. */
  clear() {
    sessionStorage.removeItem(STORAGE_KEY);
    this._selectedId.set(null);
  }

}
