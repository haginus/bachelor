/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */

import {
  CdkFooterRow,
  CdkFooterRowDef,
  CdkHeaderRow,
  CdkHeaderRowDef,
  CdkRow,
  CdkRowDef,
  CdkNoDataRow,
  CdkCellOutlet,
} from '@angular/cdk/table';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
} from '@angular/core';

// We can't reuse `CDK_ROW_TEMPLATE` because it's incompatible with local compilation mode.
const ROW_TEMPLATE = `<ng-container cdkCellOutlet></ng-container>`;

/**
 * Header row definition for the app-table.
 * Captures the header row's template and other header properties such as the columns to display.
 */
@Directive({
  selector: '[appHeaderRowDef]',
  providers: [{provide: CdkHeaderRowDef, useExisting: AppHeaderRowDef}],
  inputs: [
    {name: 'columns', alias: 'appHeaderRowDef'},
    {name: 'sticky', alias: 'appHeaderRowDefSticky', transform: booleanAttribute},
  ],
})
export class AppHeaderRowDef extends CdkHeaderRowDef {}

/**
 * Footer row definition for the app-table.
 * Captures the footer row's template and other footer properties such as the columns to display.
 */
@Directive({
  selector: '[appFooterRowDef]',
  providers: [{provide: CdkFooterRowDef, useExisting: AppFooterRowDef}],
  inputs: [
    {name: 'columns', alias: 'appFooterRowDef'},
    {name: 'sticky', alias: 'appFooterRowDefSticky', transform: booleanAttribute},
  ],
})
export class AppFooterRowDef extends CdkFooterRowDef {}

/**
 * Data row definition for the app-table.
 * Captures the data row's template and other properties such as the columns to display and
 * a when predicate that describes when this row should be used.
 */
@Directive({
  selector: '[appRowDef]',
  providers: [{provide: CdkRowDef, useExisting: AppRowDef}],
  inputs: [
    {name: 'columns', alias: 'appRowDefColumns'},
    {name: 'when', alias: 'appRowDefWhen'},
  ],
})
export class AppRowDef<T> extends CdkRowDef<T> {}

@Directive({
  selector: '[appDetailRowDef]',
  providers: [{provide: CdkRowDef, useExisting: AppDetailRowDef}],
  inputs: [
    {name: 'when', alias: 'appDetailRowDefWhen'},
  ],
})
export class AppDetailRowDef<T> extends CdkRowDef<T> {

  override columns = ['expandedDetail'];

  constructor() {
    super();
    this.columns = ['expandedDetail'];
    this._columnsDiffer = this._differs.find(this.columns).create();
    this._columnsDiffer.diff(this.columns);
  }

}

/** Header template container that contains the cell outlet. Adds the right class and role. */
@Component({
  selector: 'app-header-row, tr[app-header-row]',
  template: ROW_TEMPLATE,
  host: {
    'class': 'app-mdc-header-row mdc-data-table__header-row',
    'role': 'row',
  },
  // See note on CdkTable for explanation on why this uses the default change detection strategy.
  // tslint:disable-next-line:validate-decorators
  changeDetection: ChangeDetectionStrategy.Default,
  encapsulation: ViewEncapsulation.None,
  exportAs: 'appHeaderRow',
  providers: [{provide: CdkHeaderRow, useExisting: AppHeaderRow}],
  imports: [CdkCellOutlet],
})
export class AppHeaderRow extends CdkHeaderRow {}

/** Footer template container that contains the cell outlet. Adds the right class and role. */
@Component({
  selector: 'app-footer-row, tr[app-footer-row]',
  template: ROW_TEMPLATE,
  host: {
    'class': 'app-mdc-footer-row mdc-data-table__row',
    'role': 'row',
  },
  // See note on CdkTable for explanation on why this uses the default change detection strategy.
  // tslint:disable-next-line:validate-decorators
  changeDetection: ChangeDetectionStrategy.Default,
  encapsulation: ViewEncapsulation.None,
  exportAs: 'appFooterRow',
  providers: [{provide: CdkFooterRow, useExisting: AppFooterRow}],
  imports: [CdkCellOutlet],
})
export class AppFooterRow extends CdkFooterRow {}

/** Data row template container that contains the cell outlet. Adds the right class and role. */
@Component({
  selector: 'app-row, tr[app-row]',
  template: ROW_TEMPLATE,
  host: {
    'class': 'app-mdc-row mdc-data-table__row',
    'role': 'row',
  },
  // See note on CdkTable for explanation on why this uses the default change detection strategy.
  // tslint:disable-next-line:validate-decorators
  changeDetection: ChangeDetectionStrategy.Default,
  encapsulation: ViewEncapsulation.None,
  exportAs: 'appRow',
  providers: [{provide: CdkRow, useExisting: AppRow}],
  imports: [CdkCellOutlet],
})
export class AppRow extends CdkRow {}

/** Detail template container that contains the cell outlet. Adds the right class and role. */
@Component({
  selector: 'app-detail-row, tr[app-detail-row]',
  template: ROW_TEMPLATE,
  host: {
    'class': 'app-mdc-detail-row mdc-data-table__row',
    'role': 'row',
  },
  // See note on CdkTable for explanation on why this uses the default change detection strategy.
  // tslint:disable-next-line:validate-decorators
  changeDetection: ChangeDetectionStrategy.Default,
  encapsulation: ViewEncapsulation.None,
  exportAs: 'appDetailRow',
  providers: [{provide: CdkRow, useExisting: AppDetailRow}],
  imports: [CdkCellOutlet],
})
export class AppDetailRow extends CdkRow {}

/** Row that can be used to display a message when no data is shown in the table. */
@Directive({
  selector: 'ng-template[appNoDataRow]',
  providers: [{provide: CdkNoDataRow, useExisting: AppNoDataRow}],
})
export class AppNoDataRow extends CdkNoDataRow {
  override _cellSelector = 'td, app-cell, [app-cell], .app-cell';

  constructor() {
    super();
    this._contentClassNames.push('app-mdc-no-data-row', 'app-mdc-row', 'mdc-data-table__row');
    this._cellClassNames.push('app-mdc-cell', 'mdc-data-table__cell', 'app-no-data-cell');
  }
}
