/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */

import {Directive, Input} from '@angular/core';
import {
  CdkCell,
  CdkCellDef,
  CdkColumnDef,
  CdkFooterCell,
  CdkFooterCellDef,
  CdkHeaderCell,
  CdkHeaderCellDef,
} from '@angular/cdk/table';

/**
 * Cell definition for the app-table.
 * Captures the template of a column's data row cell as well as cell-specific properties.
 */
@Directive({
  selector: '[appCellDef]',
  providers: [{provide: CdkCellDef, useExisting: AppCellDef}],
})
export class AppCellDef extends CdkCellDef {}

/**
 * Header cell definition for the app-table.
 * Captures the template of a column's header cell and as well as cell-specific properties.
 */
@Directive({
  selector: '[appHeaderCellDef]',
  providers: [{provide: CdkHeaderCellDef, useExisting: AppHeaderCellDef}],
})
export class AppHeaderCellDef extends CdkHeaderCellDef {}

/**
 * Footer cell definition for the app-table.
 * Captures the template of a column's footer cell and as well as cell-specific properties.
 */
@Directive({
  selector: '[appFooterCellDef]',
  providers: [{provide: CdkFooterCellDef, useExisting: AppFooterCellDef}],
})
export class AppFooterCellDef extends CdkFooterCellDef {}

/**
 * Column definition for the app-table.
 * Defines a set of cells available for a table column.
 */
@Directive({
  selector: '[appColumnDef]',
  providers: [{provide: CdkColumnDef, useExisting: AppColumnDef}],
})
export class AppColumnDef extends CdkColumnDef {
  /** Unique name for this column. */
  @Input('appColumnDef')
  override get name(): string {
    return this._name;
  }
  override set name(name: string) {
    this._setNameInput(name);
  }

  /**
   * Add "app-column-" prefix in addition to "cdk-column-" prefix.
   * In the future, this will only add "app-column-" and columnCssClassName
   * will change from type string[] to string.
   * @docs-private
   */
  protected override _updateColumnCssClassName() {
    super._updateColumnCssClassName();
    this._columnCssClassName!.push(`app-column-${this.cssClassFriendlyName}`);
  }
}

/** Header cell template container that adds the right classes and role. */
@Directive({
  selector: 'app-header-cell, th[app-header-cell]',
  host: {
    'class': 'app-mdc-header-cell mdc-data-table__header-cell',
    'role': 'columnheader',
  },
})
export class AppHeaderCell extends CdkHeaderCell {}

/** Footer cell template container that adds the right classes and role. */
@Directive({
  selector: 'app-footer-cell, td[app-footer-cell]',
  host: {
    'class': 'app-mdc-footer-cell mdc-data-table__cell',
  },
})
export class AppFooterCell extends CdkFooterCell {}

/** Cell template container that adds the right classes and role. */
@Directive({
  selector: 'app-cell, td[app-cell]',
  host: {
    'class': 'app-mdc-cell mdc-data-table__cell',
  },
})
export class AppCell extends CdkCell {}
