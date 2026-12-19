import { NgModule } from '@angular/core';
import { AppTable } from './table.component';
import { NgTemplateOutlet } from '@angular/common';

import {
  AppCell,
  AppCellDef,
  AppColumnDef,
  AppFooterCell,
  AppFooterCellDef,
  AppHeaderCell,
  AppHeaderCellDef,
} from './cell';
import {
  AppFooterRow,
  AppFooterRowDef,
  AppHeaderRow,
  AppHeaderRowDef,
  AppRow,
  AppRowDef,
  AppDetailRow,
  AppDetailRowDef,
  AppNoDataRow,
} from './row';
import { AppDetailCell, AppDetailColumnDef, AppExpandableRow } from './expandable-detail';
import { AppSort, AppSortHeader } from './sort';

const EXPORTED_DECLARATIONS = [
  // Table
  AppTable,

  // Template defs
  AppHeaderCellDef,
  AppHeaderRowDef,
  AppColumnDef,
  AppCellDef,
  AppRowDef,
  AppFooterCellDef,
  AppFooterRowDef,

  // Cell directives
  AppHeaderCell,
  AppCell,
  AppFooterCell,

  // Row directives
  AppHeaderRow,
  AppRow,
  AppFooterRow,
  AppNoDataRow,

  // Expandable detail
  AppDetailRowDef,
  AppDetailColumnDef,
  AppExpandableRow,
  AppDetailRow,
  AppDetailCell,

  // Sort
  AppSort,
  AppSortHeader,
];


@NgModule({
  imports: [
    NgTemplateOutlet,
    ...EXPORTED_DECLARATIONS,
  ],
  exports: [
    ...EXPORTED_DECLARATIONS,
  ],
})
export class TableModule {}
