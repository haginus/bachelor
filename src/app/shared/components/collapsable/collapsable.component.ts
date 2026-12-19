import { Component, input } from '@angular/core';

@Component({
  selector: 'app-collapsable',
  imports: [],
  templateUrl: './collapsable.component.html',
  styleUrl: './collapsable.component.scss',
  host: {
    '[class.expanded]': 'expanded()',
  }
})
export class CollapsableComponent {
  expanded = input(false);
}
