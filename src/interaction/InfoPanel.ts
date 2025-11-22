import type { Person } from '@/types';

/**
 * UI panel for displaying person information on hover.
 */
export class InfoPanel {
  private panel: HTMLElement;
  private nameElement: HTMLElement;
  private datesElement: HTMLElement;
  private biographyElement: HTMLElement;
  private isVisible = false;

  constructor() {
    const panel = document.getElementById('info-panel');
    const name = document.getElementById('person-name');
    const dates = document.getElementById('person-dates');
    const bio = document.getElementById('person-biography');

    if (!panel || !name || !dates || !bio) {
      throw new Error('Info panel elements not found in DOM');
    }

    this.panel = panel;
    this.nameElement = name;
    this.datesElement = dates;
    this.biographyElement = bio;
  }

  /**
   * Show the panel with person information.
   */
  show(person: Person): void {
    this.nameElement.textContent = person.name;

    // Format dates
    let datesText = '';
    if (person.born) {
      datesText = `Born: ${person.born}`;
      if (person.died) {
        datesText += ` — Died: ${person.died}`;
      }
    }
    this.datesElement.textContent = datesText;

    // Biography (truncate if too long)
    const bio = person.biography || 'No biography available.';
    const maxLength = 300;
    this.biographyElement.textContent =
      bio.length > maxLength ? bio.substring(0, maxLength) + '...' : bio;

    this.panel.classList.add('visible');
    this.isVisible = true;
  }

  /**
   * Hide the panel.
   */
  hide(): void {
    this.panel.classList.remove('visible');
    this.isVisible = false;
  }

  /**
   * Check if panel is visible.
   */
  getIsVisible(): boolean {
    return this.isVisible;
  }

  /**
   * Update panel position (optional - for cursor following).
   */
  setPosition(_x: number, _y: number): void {
    // Could implement cursor-following behavior here
    // For now, panel stays fixed in top-right corner
  }
}
