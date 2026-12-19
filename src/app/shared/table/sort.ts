import { booleanAttribute, Component, Directive, EventEmitter, inject, Input, Output, ViewEncapsulation } from "@angular/core";
import { MatSort, MatSortHeader, Sort, SortDirection } from "@angular/material/sort";
import { AppTable } from "./table.component";
import { AppColumnDef } from "./cell";
import { MatColumnDef } from "@angular/material/table";

@Directive({
  selector: '[appSort]',
  exportAs: 'appSort',
  providers: [{ provide: MatSort, useExisting: AppSort }],
  host: {
    'class': 'app-sort',
  },
})
export class AppSort extends MatSort {
  private readonly table = inject(AppTable);

  /** The id of the most recently sorted MatSortable. */
  @Input('appSortActive') override active: string = '';

  /**
   * The direction to set when an MatSortable is initially sorted.
   * May be overridden by the MatSortable's sort start.
   */
  @Input('appSortStart') override start: SortDirection = 'asc';

  @Input('appSortDirection')
  override get direction(): SortDirection {
    return super.direction;
  }
  override set direction(value: SortDirection) {
    super.direction = value;
  }

  @Input({alias: 'appSortDisableClear', transform: booleanAttribute})
  override disableClear: boolean = false;

  /** Whether the sortable is disabled. */
  @Input({alias: 'appSortDisabled', transform: booleanAttribute})
  override disabled: boolean = false;

  /** Event emitted when the user changes either the active sort or sort direction. */
  @Output('appSortChange') override readonly sortChange: EventEmitter<Sort> = new EventEmitter<Sort>();

  override ngOnInit(): void {
    this.table.registerAppSort(this);
    super.ngOnInit();
  }
}

/**
 * Applies sorting behavior (click to change sort) and styles to an element, including an
 * arrow to display the current sort direction.
 *
 * Must be provided with an id and contained within a parent MatSort directive.
 *
 * If used on header cells in a CdkTable, it will automatically default its id from its containing
 * column definition.
 */
@Component({
  selector: '[app-sort-header]',
  exportAs: 'appSortHeader',
  template: `
    <div class="app-sort-header-container mat-focus-indicator"
      [class.app-sort-header-sorted]="_isSorted()"
      [class.app-sort-header-position-before]="arrowPosition === 'before'"
      [class.app-sort-header-descending]="_sort.direction === 'desc'"
      [class.app-sort-header-ascending]="_sort.direction === 'asc'"
      [class.app-sort-header-recently-cleared-ascending]="_recentlyCleared() === 'asc'"
      [class.app-sort-header-recently-cleared-descending]="_recentlyCleared() === 'desc'"
      [class.app-sort-header-animations-disabled]="_animationsDisabled"
      [attr.tabindex]="_isDisabled() ? null : 0"
      [attr.role]="_isDisabled() ? null : 'button'">

      <div class="app-sort-header-content">
        <ng-content></ng-content>
      </div>

      <!-- Disable animations while a current animation is running -->
      @if (_renderArrow()) {
        <div class="app-sort-header-arrow">
          <ng-content select="[appSortHeaderIcon]">
            <svg viewBox="0 -960 960 960" focusable="false" aria-hidden="true">
              <path d="M440-240v-368L296-464l-56-56 240-240 240 240-56 56-144-144v368h-80Z"/>
            </svg>
          </ng-content>
        </div>
      }
    </div>
  `,
  styleUrl: 'sort-header.scss',
  host: {
    'class': 'app-sort-header',
    '[attr.aria-sort]': '_getAriaSortAttribute()',
    '[class.mat-sort-header-disabled]': '_isDisabled()',
  },
  encapsulation: ViewEncapsulation.None,
})
// @ts-ignore
export class AppSortHeader extends MatSortHeader {

  @Input({ alias: 'app-sort-header', required: true }) override id: string = '';
  private override _columnDef = inject(AppColumnDef, { optional: true });
}
