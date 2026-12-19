import { Component, Input } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';

@Component({
  selector: 'app-loading-page-bar',
  imports: [
    MatProgressBarModule,
  ],
  templateUrl: './loading-page-bar.component.html',
  styleUrl: './loading-page-bar.component.scss',
  host: {
    '[style.position]': 'position',
    '[class.overlay]': 'overlay',
  }
})
export class LoadingPageBarComponent {

  @Input() position: 'fixed' | 'absolute' = 'fixed';
  @Input() overlay = false;
}
