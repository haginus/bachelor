import { Component, computed, Directive, inject, input } from "@angular/core";
import { AppTable } from "./table.component";
import { CdkColumnDef } from "@angular/cdk/table";
import { CollapsableComponent } from "../components/collapsable/collapsable.component";

@Directive({
  selector: '[appDetailColumnDef]',
  providers: [{provide: CdkColumnDef, useExisting: AppDetailColumnDef}],
})
export class AppDetailColumnDef extends CdkColumnDef {

  override get name(): string {
    return this._name;
  }

  constructor() {
    super();
    this._setNameInput('expandedDetail');
  }
}

@Directive({
  selector: '[appExpandableRow], [app-expandable-row]',
  host: {
    'class': 'app-mdc-expandable-row',
    '[class.app-mdc-expandable-row-expanded]': 'isExpanded()',
    '(click)': 'table.toggleElementExpansion(element())',
  },
})
export class AppExpandableRow<T> {
  protected readonly table = inject(AppTable);
  readonly element = input.required<T>();
  readonly isExpanded = computed(() => this.table.expandedElement() === this.element());
}

@Component({
  selector: 'td[appDetailCell], td[app-detail-cell], app-detail-cell',
  template: `
    <app-collapsable [expanded]="isExpanded()">
      <ng-content></ng-content>
    </app-collapsable>
  `,
  host: {
    'class': 'app-mdc-detail-cell mdc-data-table__cell',
    '[class.app-mdc-detail-cell-expanded]': 'isExpanded()',
    '[attr.inert]': 'isExpanded() ? null : ""',
    '[attr.colspan]': '1000',
  },
  imports: [CollapsableComponent],
})
export class AppDetailCell<T> {
  protected readonly table = inject(AppTable);
  readonly element = input.required<T>();
  readonly isExpanded = computed(() => this.table.expandedElement() === this.element());
}
